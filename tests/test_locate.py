"""Offline tests for the network location fallback in serve.py.

Run:  python -m unittest tests.test_locate -v
"""
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import serve  # noqa: E402


AIRPORTS = [
    {"code": "KJFK", "name": "John F. Kennedy International Airport", "city": "New York",
     "type": "large_airport", "lat": 40.6413, "lon": -73.7781, "runways": []},
    {"code": "KLGA", "name": "LaGuardia Airport", "city": "New York",
     "type": "large_airport", "lat": 40.7772, "lon": -73.8726, "runways": []},
    {"code": "KCDW", "name": "Essex County Airport", "city": "Caldwell",
     "type": "medium_airport", "lat": 40.8752, "lon": -74.2814, "runways": []},
]


class ParseIPLocationTest(unittest.TestCase):
    def test_ipwhois_payload(self):
        geo = serve.parse_ipwhois({
            "success": True,
            "latitude": 43.87,
            "longitude": -79.43,
            "city": "Richmond Hill",
            "region": "Ontario",
            "country": "Canada",
            "country_code": "CA",
        })
        self.assertEqual(geo, {
            "lat": 43.87,
            "lon": -79.43,
            "city": "Richmond Hill",
            "region": "Ontario",
            "country": "Canada",
            "countryCode": "CA",
        })

    def test_ipapi_payload(self):
        geo = serve.parse_ipapi({
            "latitude": 51.47,
            "longitude": -0.45,
            "city": "London",
            "region": "England",
            "country_name": "United Kingdom",
            "country_code": "GB",
        })
        self.assertEqual(geo["lat"], 51.47)
        self.assertEqual(geo["country"], "United Kingdom")
        self.assertEqual(geo["countryCode"], "GB")

    def test_rejects_bad_payloads(self):
        self.assertIsNone(serve.parse_ipwhois({"success": False}))
        self.assertIsNone(serve.parse_ipapi({"error": True}))
        self.assertIsNone(serve.parse_ipwhois({"success": True, "latitude": 200, "longitude": 0}))
        self.assertIsNone(serve.parse_ipapi({"latitude": "x", "longitude": 0}))

    def test_public_ip(self):
        self.assertEqual(serve.public_ip("8.8.8.8"), "8.8.8.8")
        self.assertEqual(serve.public_ip("2606:4700:4700::1111"), "2606:4700:4700::1111")
        for value in ("127.0.0.1", "192.168.1.20", "10.0.0.4", "", "not-an-ip", None):
            self.assertEqual(serve.public_ip(value), "", value)


class LocateAirportTest(unittest.TestCase):
    def test_prefers_nearest_large_airport(self):
        airport, snap = serve.locate_airport(AIRPORTS, 40.65, -73.80)
        self.assertEqual(airport["code"], "KJFK")
        self.assertEqual(airport["type"], "large_airport")
        self.assertEqual(snap, {"lat": 40.6413, "lon": -73.7781})
        self.assertLess(airport["nm"], 5)

    def test_uses_medium_airport_when_no_large_is_close(self):
        records = [
            AIRPORTS[0],
            {"code": "MED1", "name": "Medium Field", "city": "", "type": "medium_airport",
             "lat": 48.0, "lon": 10.0, "runways": []},
        ]
        airport, snap = serve.locate_airport(records, 48.01, 10.01)
        self.assertEqual(airport["code"], "MED1")
        self.assertEqual(snap, {"lat": 48.0, "lon": 10.0})

    def test_returns_none_when_no_airport_is_near(self):
        airport, snap = serve.locate_airport(AIRPORTS, 0, 0)
        self.assertIsNone(airport)
        self.assertIsNone(snap)


class LocateCacheTest(unittest.TestCase):
    def setUp(self):
        serve.LOCATE_CACHE.clear()

    def test_caches_success_and_failure_per_ip(self):
        geo = {"lat": 1.0, "lon": 2.0, "city": "", "region": "", "country": "", "countryCode": ""}
        with mock.patch.object(serve, "fetch_ip_location", return_value=geo) as fetch:
            self.assertEqual(serve.locate_ip_location("8.8.8.8"), geo)
            self.assertEqual(serve.locate_ip_location("8.8.8.8"), geo)
            fetch.assert_called_once_with("8.8.8.8")
        with mock.patch.object(serve, "fetch_ip_location", return_value=None) as fetch:
            self.assertIsNone(serve.locate_ip_location("1.1.1.1"))
            self.assertIsNone(serve.locate_ip_location("1.1.1.1"))
            fetch.assert_called_once_with("1.1.1.1")


if __name__ == "__main__":
    unittest.main()
