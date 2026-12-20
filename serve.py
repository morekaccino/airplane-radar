#!/usr/bin/env python3
"""Serve index.html and proxy the ADS-B, history, route, airport, and place data.

Run:  python serve.py
Then: http://127.0.0.1:8000
"""
import csv
import gzip
import http.server
import io
import ipaddress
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
AIRPORT_CACHE = Path(tempfile.gettempdir()) / "airplane-radar-airports-v2.json"
AIRPORT_CACHE_TTL = 7 * 86400.0

LOCATE_TTL = 86400.0
LOCATE_FAIL_TTL = 120.0
LOCATE_LOCK = threading.Lock()
LOCATE_CACHE = {}
LOCATE_UA = "airplane-radar/1.0 (+https://github.com/morekaccino/airplane-radar)"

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

STATIC_FILES = frozenset({
    "index.html", "data.js", "flags.js", "operator-logos.js",
    "aircraft-icons.js", "card-metrics.js", "card-icons.js",
    "engine-icons.js", "airframe-models.js", "airframe-3d.js",
    "tz.js", "favicon.svg", "logo.png",
})
STATIC_DIRS = frozenset({"icons", "vendor", "models"})
STATIC_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
    ".glb": "model/gltf-binary",
    ".gltf": "model/gltf+json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
}
COMPRESSIBLE_SUFFIXES = frozenset({".html", ".js", ".json", ".svg", ".txt", ".md"})
CONTENT_SECURITY_POLICY = (
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data: blob:; connect-src 'self' blob: data:; worker-src 'self' blob:; "
    "font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
)


def static_relative_path(raw_path):
    """Return a whitelisted relative path, or None for anything private or unexpected."""
    path_only = urllib.parse.urlsplit(raw_path).path
    try:
        decoded = urllib.parse.unquote(path_only)
    except (UnicodeDecodeError, ValueError):
        return None
    if "\x00" in decoded or "\\" in decoded:
        return None
    rel = decoded.lstrip("/")
    if rel in ("", "index.html"):
        return "index.html"
    if not rel or rel.endswith("/"):
        return None
    parts = rel.split("/")
    if any(not part or part in (".", "..") or part.startswith(".") for part in parts):
        return None
    if len(parts) == 1:
        return rel if rel in STATIC_FILES else None
    return rel if parts[0] in STATIC_DIRS else None


def static_file(raw_path):
    rel = static_relative_path(raw_path)
    if rel is None:
        return None
    target = (ROOT / rel).resolve()
    if target == ROOT or ROOT not in target.parents or not target.is_file():
        return None
    return target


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
                "city": ap.get("municipality") or "",
                "type": ap["type"],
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


def public_ip(value):
    try:
        addr = ipaddress.ip_address(str(value or "").strip())
    except ValueError:
        return ""
    if (addr.is_private or addr.is_loopback or addr.is_reserved or
            addr.is_link_local or addr.is_unspecified or addr.is_multicast):
        return ""
    return str(addr)


def request_client_ip(handler):
    peer = handler.client_address[0] if handler.client_address else ""
    ip = public_ip(peer)
    if ip:
        return ip
    for header in ("X-Forwarded-For", "X-Real-IP"):
        for part in handler.headers.get(header, "").split(","):
            ip = public_ip(part)
            if ip:
                return ip
    return ""


def normalize_ip_location(lat, lon, city="", region="", country="", country_code=""):
    try:
        lat, lon = float(lat), float(lon)
    except (TypeError, ValueError):
        return None
    if not (math.isfinite(lat) and math.isfinite(lon)):
        return None
    if lat < -90 or lat > 90 or lon < -180 or lon > 180:
        return None
    return {
        "lat": lat,
        "lon": lon,
        "city": str(city or "").strip(),
        "region": str(region or "").strip(),
        "country": str(country or "").strip(),
        "countryCode": str(country_code or "").strip(),
    }


def parse_ipwhois(payload):
    if not isinstance(payload, dict) or payload.get("success") is not True:
        return None
    return normalize_ip_location(
        payload.get("latitude"), payload.get("longitude"),
        payload.get("city"), payload.get("region"),
        payload.get("country"), payload.get("country_code"),
    )


def parse_ipapi(payload):
    if not isinstance(payload, dict) or payload.get("error"):
        return None
    return normalize_ip_location(
        payload.get("latitude"), payload.get("longitude"),
        payload.get("city"), payload.get("region"),
        payload.get("country_name"), payload.get("country_code"),
    )


def fetch_ip_location(ip):
    providers = (
        (f"https://ipwho.is/{ip}" if ip else "https://ipwho.is/", parse_ipwhois),
        (f"https://ipapi.co/{ip}/json/" if ip else "https://ipapi.co/json/", parse_ipapi),
    )
    for url, parser in providers:
        req = urllib.request.Request(url, headers={"User-Agent": LOCATE_UA})
        try:
            with urllib.request.urlopen(req, timeout=8) as upstream:
                payload = json.loads(upstream.read().decode("utf-8"))
        except Exception:  # noqa: BLE001 - try the next keyless provider
            continue
        geo = parser(payload)
        if geo:
            return geo
    return None


def locate_ip_location(ip):
    key = ip or "self"
    now = time.time()
    hit = LOCATE_CACHE.get(key)
    if hit and hit[0] > now:
        return hit[1]
    with LOCATE_LOCK:
        hit = LOCATE_CACHE.get(key)
        if hit and hit[0] > now:
            return hit[1]
        geo = fetch_ip_location(ip)
        ttl = LOCATE_TTL if geo else LOCATE_FAIL_TTL
        if len(LOCATE_CACHE) > 500:
            LOCATE_CACHE.clear()
        LOCATE_CACHE[key] = (now + ttl, geo)
        return geo


def nearest_airport(records, lat, lon, types, max_nm):
    best = None
    for ap in records:
        if ap.get("type") not in types:
            continue
        distance = haversine_nm(lat, lon, ap["lat"], ap["lon"])
        if distance <= max_nm and (best is None or distance < best[0]):
            best = (distance, ap)
    return best


def locate_airport(records, lat, lon):
    hit = nearest_airport(records, lat, lon, ("large_airport",), 120.0)
    if hit is None:
        hit = nearest_airport(records, lat, lon, ("medium_airport",), 40.0)
    if hit is None:
        return None, None
    distance, ap = hit
    airport = {
        "code": ap["code"],
        "name": ap["name"],
        "city": ap.get("city") or "",
        "type": ap.get("type") or "",
        "lat": ap["lat"],
        "lon": ap["lon"],
        "nm": round(distance, 1),
    }
    return airport, {"lat": ap["lat"], "lon": ap["lon"]}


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
        if self.path == "/locate" or self.path.startswith("/locate?"):
            return self.locate()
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
        return self.serve_static(False)

    def do_HEAD(self):
        if self.path == "/health":
            return self.reply(200, b"", cache_control="no-store", head_only=True)
        return self.serve_static(True)

    def serve_static(self, head_only=False):
        target = static_file(self.path)
        if target is None:
            return self.reply(404, b'{"ok":false,"error":"not found"}')
        stat = target.stat()
        suffix = target.suffix.lower()
        etag = f'W/"{stat.st_mtime_ns:x}-{stat.st_size:x}"'
        inm = self.headers.get("If-None-Match", "")
        if inm and any(tag.strip() in (etag, "*") for tag in inm.split(",")):
            self.send_response(304)
            self.send_header("Cache-Control", "no-cache")
            self.send_header("ETag", etag)
            self._cache_control_sent = True
            self.end_headers()
            return
        data = target.read_bytes()
        compressible = suffix in COMPRESSIBLE_SUFFIXES and len(data) > 1024
        accept = (self.headers.get("Accept-Encoding") or "").lower()
        use_gzip = compressible and "gzip" in accept
        body = gzip.compress(data, compresslevel=6) if use_gzip else data
        self.send_response(200)
        self.send_header("Content-Type", STATIC_TYPES.get(suffix, "application/octet-stream"))
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Last-Modified", self.date_time_string(int(stat.st_mtime)))
        self.send_header("ETag", etag)
        self.send_header("Cache-Control", "no-cache")
        if compressible:
            self.send_header("Vary", "Accept-Encoding")
        if use_gzip:
            self.send_header("Content-Encoding", "gzip")
        self._cache_control_sent = True
        self.end_headers()
        if not head_only:
            self.wfile.write(body)

    def locate(self):
        geo = locate_ip_location(request_client_ip(self))
        if not geo:
            return self.reply(502, b'{"ok":false,"error":"location lookup failed"}')
        station = {"lat": geo["lat"], "lon": geo["lon"]}
        airport = None
        try:
            records = load_airports()
        except Exception:  # noqa: BLE001 - keep the IP coordinates when airports fail
            records = []
        if records:
            airport, snap = locate_airport(records, geo["lat"], geo["lon"])
            if snap:
                station = snap
        body = json.dumps({
            "ok": True,
            "source": "ip",
            "lat": geo["lat"],
            "lon": geo["lon"],
            "city": geo["city"],
            "region": geo["region"],
            "country": geo["country"],
            "countryCode": geo["countryCode"],
            "station": station,
            "airport": airport,
        }, separators=(",", ":")).encode()
        self.reply(200, body)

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
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Permissions-Policy", "geolocation=(self), camera=(), microphone=(), payment=(), usb=()")
        self.send_header("Content-Security-Policy", CONTENT_SECURITY_POLICY)
        super().end_headers()

    def reply(self, status, body, headers=None, cache_control="no-store", content_type="application/json", head_only=False):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", cache_control)
        self._cache_control_sent = True
        for name, value in (headers or {}).items():
            self.send_header(name, value)
        if not head_only:
            self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if not head_only:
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
