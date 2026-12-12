#!/usr/bin/env python3
"""Serve index.html and proxy the ADS-B, history, route, airport, and place data.

Run:  python serve.py
Then: http://127.0.0.1:8000
"""
import csv
import http.server
import io
import json
import math
import os
import re
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

HOST = os.environ.get("RADAR_HOST", "127.0.0.1")
PORT = int(os.environ.get("RADAR_PORT", "8000"))
ROOT = Path(__file__).resolve().parent
UPSTREAM = "https://opendata.adsb.fi/api/v2"
TRACK_URL = "https://opensky-network.org/api/tracks/all?icao24={hex}&time=0"
HEX_RE = re.compile(r"^[0-9a-f]{6}$")

AIRPORTS_CSV = "https://davidmegginson.github.io/ourairports-data/airports.csv"
RUNWAYS_CSV = "https://davidmegginson.github.io/ourairports-data/runways.csv"
AIRPORT_DATA = None
AIRPORT_LOCK = threading.Lock()
AIRPORT_CACHE = Path(tempfile.gettempdir()) / "airplane-radar-airports-v1.json"
AIRPORT_CACHE_TTL = 7 * 86400.0

PLACE_URL = "https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&addressdetails=1&lat={lat}&lon={lon}"
PLACE_CACHE = {}
PLACE_TTL = 86400.0
PLACE_LOCK = threading.Lock()
PLACE_LAST = 0.0

CACHE_TTL = 4.0
CACHE = {}

ROUTE_URL = "https://api.adsbdb.com/v0/callsign/{callsign}"
ROUTE_TTL = 21600.0
ROUTE_NEG_TTL = 600.0
ROUTE_LOCK = threading.Lock()
ROUTE_CACHE = {}
CALLSIGN_RE = re.compile(r"^[A-Z0-9]{2,8}$")


def int_field(value):
    try:
        return int(float(value or 0))
    except (TypeError, ValueError):
        return 0


def read_airport_cache():
    try:
        data = json.loads(AIRPORT_CACHE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not isinstance(data, dict):
        return None
    cached_at = data.get("at")
    if not isinstance(cached_at, (int, float)):
        return None
    if cached_at + AIRPORT_CACHE_TTL <= time.time():
        return None
    records = data.get("records")
    if not isinstance(records, list):
        return None
    if not all(isinstance(record, dict) and isinstance(record.get("runways"), list) for record in records):
        return None
    return records


def write_airport_cache(records):
    try:
        payload = {"at": time.time(), "records": records}
        AIRPORT_CACHE.write_text(
            json.dumps(payload, separators=(",", ":")), encoding="utf-8"
        )
    except OSError:
        pass


def haversine_nm(lat1, lon1, lat2, lon2):
    r = 3440.065
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(min(1, math.sqrt(a)))


def fetch_text(url):
    req = urllib.request.Request(url, headers={"User-Agent": "airplane-radar/1.0"})
    with urllib.request.urlopen(req, timeout=60) as response:
        return response.read().decode("utf-8")


def load_airports():
    """Download OurAirports data once and keep a compact runway list in memory."""
    global AIRPORT_DATA
    with AIRPORT_LOCK:
        if AIRPORT_DATA is not None:
            return AIRPORT_DATA

        cached = read_airport_cache()
        if cached is not None:
            AIRPORT_DATA = cached
            return cached

        airports = list(csv.DictReader(io.StringIO(fetch_text(AIRPORTS_CSV))))
        runways = list(csv.DictReader(io.StringIO(fetch_text(RUNWAYS_CSV))))

        by_ref = {}
        for rw in runways:
            if rw["closed"] == "1":
                continue
            try:
                coords = [
                    float(rw["le_latitude_deg"]), float(rw["le_longitude_deg"]),
                    float(rw["he_latitude_deg"]), float(rw["he_longitude_deg"]),
                ]
            except ValueError:
                continue
            by_ref.setdefault(rw["airport_ref"], []).append({
                "id": f'{rw["le_ident"]}/{rw["he_ident"]}',
                "le": coords[0:2],
                "he": coords[2:4],
                "len": int_field(rw.get("length_ft")),
                "wid": int_field(rw.get("width_ft")),
                "surface": rw.get("surface", ""),
            })

        records = []
        for ap in airports:
            if ap["type"] not in ("large_airport", "medium_airport", "small_airport"):
                continue
            rws = by_ref.get(ap["id"])
            if not rws:
                continue
            try:
                lat = float(ap["latitude_deg"])
                lon = float(ap["longitude_deg"])
            except ValueError:
                continue
            records.append({
                "code": ap["icao_code"] or ap["ident"],
                "name": ap["name"],
                "lat": lat,
                "lon": lon,
                "runways": rws,
            })

        AIRPORT_DATA = records
        write_airport_cache(records)
        return records


def validate_callsign(value):
    callsign = str(value or "").strip().upper()
    return callsign if CALLSIGN_RE.fullmatch(callsign) else ""


def compact_airport(obj):
    if not isinstance(obj, dict):
        return None
    try:
        lat = float(obj.get("latitude"))
    except (TypeError, ValueError):
        lat = None
    try:
        lon = float(obj.get("longitude"))
    except (TypeError, ValueError):
        lon = None
    return {
        "icao": obj.get("icao_code") or "",
        "iata": obj.get("iata_code") or "",
        "name": obj.get("name") or "",
        "city": obj.get("municipality") or "",
        "country": obj.get("country_name") or "",
        "lat": lat,
        "lon": lon,
    }


def parse_route(payload, callsign):
    if not isinstance(payload, dict):
        return None
    response = payload.get("response")
    if not isinstance(response, dict):
        return None
    flightroute = response.get("flightroute")
    if not isinstance(flightroute, dict):
        return None
    airline = flightroute.get("airline")
    if not isinstance(airline, dict):
        airline = {}
    origin = compact_airport(flightroute.get("origin"))
    destination = compact_airport(flightroute.get("destination"))
    if not origin or not destination:
        return None
    return {
        "ok": True,
        "callsign": validate_callsign(flightroute.get("callsign")) or callsign,
        "airline": {
            "name": airline.get("name") or "",
            "icao": airline.get("icao") or "",
            "iata": airline.get("iata") or "",
            "country": airline.get("country") or "",
        },
        "origin": origin,
        "destination": destination,
        "updated": int(time.time()),
    }


def fetch_route(callsign):
    now = time.time()
    hit = ROUTE_CACHE.get(callsign)
    if hit and hit[0] > now:
        return hit[1], hit[2]

    with ROUTE_LOCK:
        hit = ROUTE_CACHE.get(callsign)
        if hit and hit[0] > now:
            return hit[1], hit[2]

        req = urllib.request.Request(
            ROUTE_URL.format(callsign=callsign),
            headers={"User-Agent": "airplane-radar/1.0 (+https://github.com/morekaccino/airplane-radar)"},
        )
        ttl = 0.0
        try:
            with urllib.request.urlopen(req, timeout=10) as upstream:
                raw = upstream.read()
                status = upstream.status
        except urllib.error.HTTPError as err:
            raw = err.read()
            status = err.code
        except Exception:  # noqa: BLE001 - report lookup failure as 502
            raw = b""
            status = 502

        if status == 200:
            try:
                parsed = parse_route(json.loads(raw.decode("utf-8")), callsign)
            except ValueError:
                parsed = None
            if parsed is None:
                status = 404
                body = b'{"ok":false,"error":"route not found"}'
                ttl = ROUTE_NEG_TTL
            else:
                body = json.dumps(parsed, separators=(",", ":")).encode()
                ttl = ROUTE_TTL
        elif status == 404:
            body = b'{"ok":false,"error":"route not found"}'
            ttl = ROUTE_NEG_TTL
        elif status == 429:
            body = b'{"ok":false,"error":"rate limited"}'
            ttl = 60.0
        else:
            status = 502
            body = b'{"ok":false,"error":"route lookup failed"}'

        if ttl > 0:
            if len(ROUTE_CACHE) > 500:
                ROUTE_CACHE.clear()
            ROUTE_CACHE[callsign] = (now + ttl, status, body)
        return status, body


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if self.path == "/health":
            return self.reply(200, b'{"ok":true}')
        if self.path.startswith("/route/"):
            callsign = validate_callsign(
                urllib.parse.unquote(self.path[len("/route/"):].split("?")[0])
            )
            if not callsign:
                return self.reply(400, b'{"ok":false,"error":"bad callsign"}')
            status, body = fetch_route(callsign)
            headers = {"Retry-After": "60"} if status == 429 else None
            cache = "public, max-age=600" if status in (200, 404) else "no-store"
            return self.reply(
                status, body, headers, cache_control=cache
            )
        if self.path.startswith("/api/"):
            target_path = self.path[len("/api"):]
            parsed = urllib.parse.urlsplit(target_path)
            query = urllib.parse.parse_qsl(parsed.query, keep_blank_values=True)
            fresh = any(key == "fresh" for key, _ in query)
            if fresh:
                query = [(key, value) for key, value in query if key != "fresh"]
                target_path = urllib.parse.urlunsplit((
                    parsed.scheme,
                    parsed.netloc,
                    parsed.path,
                    urllib.parse.urlencode(query),
                    parsed.fragment,
                ))
            return self.relay(
                UPSTREAM + target_path,
                None if fresh else self.path,
                0.0 if fresh else CACHE_TTL,
            )
        if self.path.startswith("/track/"):
            hex_id = self.path[len("/track/"):].split("?")[0].strip().lower()
            if not HEX_RE.fullmatch(hex_id):
                self.send_error(400, "bad hex")
                return
            return self.relay(TRACK_URL.format(hex=hex_id), self.path, 120.0)
        if self.path.startswith("/airports"):
            return self.airports()
        if self.path.startswith("/place"):
            return self.place()
        return super().do_GET()

    def airports(self):
        query = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        try:
            lat = float(query["lat"][0])
            lon = float(query["lon"][0])
        except (KeyError, IndexError, ValueError):
            self.send_error(400, "lat and lon required")
            return

        radius = 35.0
        try:
            radius = float(query.get("radius", ["35"])[0])
        except ValueError:
            pass
        radius = max(1.0, min(150.0, radius))

        try:
            records = load_airports()
        except Exception as err:  # noqa: BLE001 - report upstream failure
            self.send_error(502, f"airport data unavailable: {err}")
            return

        out = []
        for ap in records:
            distance = haversine_nm(lat, lon, ap["lat"], ap["lon"])
            if distance <= radius:
                item = dict(ap)
                item["nm"] = round(distance, 1)
                out.append(item)
        out.sort(key=lambda a: a["nm"])
        body = json.dumps(out[:80], separators=(",", ":")).encode()
        self.reply(200, body)

    def place(self):
        global PLACE_LAST
        query = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        try:
            lat = float(query["lat"][0])
            lon = float(query["lon"][0])
        except (KeyError, IndexError, ValueError):
            self.send_error(400, "lat and lon required")
            return

        key = f"{lat:.4f},{lon:.4f}"
        hit = PLACE_CACHE.get(key)
        if hit and hit[0] > time.time():
            return self.reply(200, hit[1])

        with PLACE_LOCK:
            hit = PLACE_CACHE.get(key)
            if hit and hit[0] > time.time():
                return self.reply(200, hit[1])

            wait = 1.0 - (time.time() - PLACE_LAST)
            if wait > 0:
                time.sleep(wait)

            req = urllib.request.Request(
                PLACE_URL.format(lat=lat, lon=lon),
                headers={"User-Agent": "airplane-radar/1.0 (local radar app)"},
            )
            try:
                with urllib.request.urlopen(req, timeout=15) as response:
                    data = json.loads(response.read().decode("utf-8"))
            except Exception as err:  # noqa: BLE001 - report lookup failure
                self.send_error(502, f"place lookup failed: {err}")
                return
            finally:
                PLACE_LAST = time.time()

        address = data.get("address", {})
        name = (
            address.get("suburb")
            or address.get("neighbourhood")
            or address.get("village")
            or address.get("town")
            or address.get("city_district")
            or address.get("city")
            or address.get("municipality")
            or address.get("county")
            or data.get("name")
            or ""
        )
        payload = json.dumps({
            "name": name,
            "city": address.get("city"),
            "region": address.get("state"),
            "display": data.get("display_name"),
        }, separators=(",", ":")).encode()

        if len(PLACE_CACHE) > 200:
            PLACE_CACHE.clear()
        PLACE_CACHE[key] = (time.time() + PLACE_TTL, payload)
        self.reply(200, payload)

    def relay(self, target, cache_key=None, ttl=0.0):
        now = time.time()
        if cache_key:
            hit = CACHE.get(cache_key)
            if hit and hit[0] > now:
                return self.reply(hit[1], hit[2])

        req = urllib.request.Request(target, headers={"User-Agent": "airplane-radar/1.0"})
        retry_after = None
        try:
            with urllib.request.urlopen(req, timeout=15) as upstream:
                body = upstream.read()
                status = upstream.status
        except urllib.error.HTTPError as err:
            body = err.read()
            status = err.code
            retry_after = err.headers.get("Retry-After")
        except Exception as err:  # noqa: BLE001 - surface any upstream failure
            body = str(err).encode()
            status = 502

        if cache_key and status == 200 and ttl > 0:
            if len(CACHE) > 100:
                CACHE.clear()
            CACHE[cache_key] = (now + ttl, status, body)
        headers = {"Retry-After": retry_after} if retry_after else None
        self.reply(status, body, headers)

    def end_headers(self):
        if not getattr(self, "_cache_control_sent", False):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def reply(self, status, body, headers=None, cache_control="no-store"):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", cache_control)
        self._cache_control_sent = True
        for name, value in (headers or {}).items():
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        try:
            status = int(args[1])
        except (IndexError, TypeError, ValueError):
            status = 0
        if status >= 400:
            sys.stderr.write(f"{self.address_string()} - {fmt % args}\n")


if __name__ == "__main__":
    # Windows SO_REUSEADDR lets a second process steal a live port. Keep one server.
    if os.name == "nt":
        http.server.ThreadingHTTPServer.allow_reuse_address = False
    with http.server.ThreadingHTTPServer((HOST, PORT), Handler) as httpd:
        display_host = "127.0.0.1" if HOST in ("0.0.0.0", "") else HOST
        print(f"Radar on http://{display_host}:{PORT}  (Ctrl+C to stop)")
        httpd.serve_forever()
