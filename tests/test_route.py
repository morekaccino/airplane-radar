"""Offline tests for the callsign route proxy in serve.py.

Run:  python -m unittest tests.test_route -v
"""
import email.message
import io
import json
import sys
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import serve  # noqa: E402

FLIGHTROUTE = {
    "response": {
        "flightroute": {
            "callsign": "DAL1480",
            "airline": {
                "name": "Delta Air Lines",
                "icao": "DAL",
                "iata": "DL",
                "country": "United States",
                "country_iso": "US",
            },
            "origin": {
                "country_iso_name": "US",
                "country_name": "United States",
                "elevation": 1026,
                "iata_code": "ATL",
                "icao_code": "KATL",
                "latitude": 33.6367,
                "longitude": -84.4281,
                "municipality": "Atlanta",
                "name": "Hartsfield Jackson Atlanta International Airport",
            },
            "destination": {
                "country_iso_name": "US",
                "country_name": "United States",
                "elevation": 20,
                "iata_code": "BOS",
                "icao_code": "KBOS",
                "latitude": 42.3643,
                "longitude": -71.0052,
                "municipality": "Boston",
                "name": "Logan International Airport",
            },
        }
    }
}


class FakeResponse:
    def __init__(self, body, status=200):
        self.body = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.status = status

    def read(self):
        return self.body

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


def http_error(code, body=b""):
    return urllib.error.HTTPError(
        "https://api.adsbdb.com/v0/callsign/DAL1480",
        code,
        "error",
        email.message.Message(),
        io.BytesIO(body),
    )


class CallsignTest(unittest.TestCase):
    def test_uppercases_and_strips(self):
        self.assertEqual(serve.validate_callsign("dal1480"), "DAL1480")
        self.assertEqual(serve.validate_callsign("  dal1480 "), "DAL1480")
        self.assertEqual(serve.validate_callsign("N12345"), "N12345")

    def test_rejects_bad_values(self):
        for value in ("", None, "D", "DAL148012", "DAL-1480", "DAL 1480", "../../etc"):
            self.assertEqual(serve.validate_callsign(value), "", value)


class ParseRouteTest(unittest.TestCase):
    def test_full_route(self):
        route = serve.parse_route(FLIGHTROUTE, "DAL1480")
        self.assertTrue(route["ok"])
        self.assertEqual(route["callsign"], "DAL1480")
        self.assertEqual(route["airline"], {
            "name": "Delta Air Lines",
            "icao": "DAL",
            "iata": "DL",
            "country": "United States",
        })
        self.assertEqual(route["origin"], {
            "icao": "KATL",
            "iata": "ATL",
            "name": "Hartsfield Jackson Atlanta International Airport",
            "city": "Atlanta",
            "country": "United States",
            "lat": 33.6367,
            "lon": -84.4281,
        })
        self.assertEqual(route["destination"]["icao"], "KBOS")
        self.assertEqual(route["destination"]["city"], "Boston")
        self.assertIsInstance(route["updated"], int)

    def test_missing_route(self):
        self.assertIsNone(serve.parse_route({"response": "unknown callsign"}, "DAL1480"))
        self.assertIsNone(serve.parse_route({}, "DAL1480"))
        self.assertIsNone(serve.parse_route({"response": {"flightroute": None}}, "DAL1480"))
        self.assertIsNone(serve.parse_route(None, "DAL1480"))

    def test_missing_airline_and_route_callsign(self):
        self.assertIsNone(serve.parse_route(
            {"response": {"flightroute": {"origin": {"iata_code": "ATL"}}}},
            "DAL1480",
        ))
        route = serve.parse_route(
            {"response": {"flightroute": {
                "origin": {"iata_code": "ATL"},
                "destination": {"iata_code": "BOS"},
            }}},
            "DAL1480",
        )
        self.assertEqual(route["callsign"], "DAL1480")
        self.assertEqual(route["airline"], {"name": "", "icao": "", "iata": "", "country": ""})
        self.assertEqual(route["origin"]["icao"], "")
        self.assertEqual(route["destination"]["icao"], "")

    def test_airport_coercion(self):
        airport = serve.compact_airport({
            "icao_code": "KATL",
            "iata_code": "ATL",
            "name": "Hartsfield Jackson Atlanta International Airport",
            "municipality": "Atlanta",
            "country_name": "United States",
            "latitude": "33.6367",
            "longitude": "-84.4281",
        })
        self.assertEqual(airport["lat"], 33.6367)
        self.assertEqual(airport["lon"], -84.4281)

        partial = serve.compact_airport({"latitude": "n/a"})
        self.assertEqual(partial, {
            "icao": "",
            "iata": "",
            "name": "",
            "city": "",
            "country": "",
            "lat": None,
            "lon": None,
        })
        self.assertIsNone(serve.compact_airport(None))


class FetchRouteTest(unittest.TestCase):
    def setUp(self):
        serve.ROUTE_CACHE.clear()
        self.addCleanup(serve.ROUTE_CACHE.clear)

    def test_200_is_cached_for_six_hours(self):
        opener = mock.Mock(return_value=FakeResponse(FLIGHTROUTE))
        with mock.patch("serve.urllib.request.urlopen", opener), \
                mock.patch("time.time", return_value=1000.0):
            status, body = serve.fetch_route("DAL1480")
            self.assertEqual(status, 200)
            self.assertTrue(json.loads(body)["ok"])
            self.assertEqual(serve.ROUTE_CACHE["DAL1480"], (1000.0 + 21600.0, 200, body))

            again = serve.fetch_route("DAL1480")
            self.assertEqual(again, (200, body))
        self.assertEqual(opener.call_count, 1)
        request = opener.call_args.args[0]
        self.assertIn("airplane-radar/1.0 (+https://github.com/morekaccino/airplane-radar)",
                      request.get_header("User-agent"))
        self.assertEqual(opener.call_args.kwargs["timeout"], 10)

    def test_404_is_cached_for_ten_minutes(self):
        err = http_error(404, b'{"response":"unknown callsign"}')
        self.addCleanup(err.close)
        opener = mock.Mock(side_effect=err)
        with mock.patch("serve.urllib.request.urlopen", opener), \
                mock.patch("time.time", return_value=2000.0):
            status, body = serve.fetch_route("DAL1480")
            self.assertEqual(status, 404)
            self.assertEqual(json.loads(body), {"ok": False, "error": "route not found"})
            self.assertEqual(serve.ROUTE_CACHE["DAL1480"][0], 2000.0 + 600.0)
            self.assertEqual(serve.fetch_route("DAL1480"), (404, body))
        self.assertEqual(opener.call_count, 1)

    def test_429_is_cached_for_one_minute(self):
        err = http_error(429)
        self.addCleanup(err.close)
        opener = mock.Mock(side_effect=err)
        with mock.patch("serve.urllib.request.urlopen", opener), \
                mock.patch("time.time", return_value=3000.0):
            status, body = serve.fetch_route("DAL1480")
            self.assertEqual(status, 429)
            self.assertEqual(json.loads(body), {"ok": False, "error": "rate limited"})
            self.assertEqual(serve.ROUTE_CACHE["DAL1480"][0], 3000.0 + 60.0)
            self.assertEqual(serve.fetch_route("DAL1480"), (429, body))
        self.assertEqual(opener.call_count, 1)

    def test_500_becomes_502_and_is_not_cached(self):
        err = http_error(500)
        self.addCleanup(err.close)
        opener = mock.Mock(side_effect=err)
        with mock.patch("serve.urllib.request.urlopen", opener), \
                mock.patch("time.time", return_value=4000.0):
            status, body = serve.fetch_route("DAL1480")
            self.assertEqual(status, 502)
            self.assertEqual(json.loads(body), {"ok": False, "error": "route lookup failed"})
            self.assertEqual(serve.ROUTE_CACHE, {})

    def test_network_error_becomes_502(self):
        opener = mock.Mock(side_effect=urllib.error.URLError("offline"))
        with mock.patch("serve.urllib.request.urlopen", opener):
            status, body = serve.fetch_route("DAL1480")
        self.assertEqual(status, 502)
        self.assertFalse(json.loads(body)["ok"])

    def test_unparseable_200_is_a_cached_404(self):
        opener = mock.Mock(return_value=FakeResponse(b"not json"))
        with mock.patch("serve.urllib.request.urlopen", opener), \
                mock.patch("time.time", return_value=5000.0):
            status, body = serve.fetch_route("DAL1480")
            self.assertEqual(status, 404)
            self.assertEqual(serve.ROUTE_CACHE["DAL1480"][0], 5000.0 + 600.0)
            self.assertEqual(serve.fetch_route("DAL1480"), (404, body))
        self.assertEqual(opener.call_count, 1)


if __name__ == "__main__":
    unittest.main()
