"""Offline tests for the hardened static file server.

Run:  python -m unittest tests.test_static -v
"""
import gzip
import http.client
import sys
import threading
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import serve  # noqa: E402


class StaticServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = serve.http.server.ThreadingHTTPServer(("127.0.0.1", 0), serve.Handler)
        cls.port = cls.httpd.server_address[1]
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def request(self, path, method="GET", headers=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        try:
            conn.request(method, path, headers=headers or {})
            response = conn.getresponse()
            body = response.read()
            return response.status, {k.lower(): v for k, v in response.getheaders()}, body
        finally:
            conn.close()

    def test_root_is_served_with_security_headers_and_gzip(self):
        status, headers, body = self.request("/", headers={"Accept-Encoding": "gzip"})
        self.assertEqual(status, 200)
        self.assertEqual(headers.get("content-encoding"), "gzip")
        self.assertIn("text/html", headers.get("content-type", ""))
        raw = gzip.decompress(body)
        self.assertIn(b"<!doctype html>", raw)
        self.assertEqual(headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(headers.get("x-frame-options"), "DENY")
        self.assertIn("default-src 'self'", headers.get("content-security-policy", ""))
        self.assertEqual(headers.get("cache-control"), "no-cache")
        self.assertIn("Accept-Encoding", headers.get("vary", ""))

        plain_status, plain_headers, plain_body = self.request("/")
        self.assertEqual(plain_status, 200)
        self.assertNotIn("content-encoding", plain_headers)
        self.assertEqual(plain_body, raw)

    def test_private_paths_and_directories_are_blocked(self):
        for path in (
            "/serve.py",
            "/.git/config",
            "/.env",
            "/AGENTS.md",
            "/README.md",
            "/docs/DESIGN.md",
            "/tests/test_route.py",
            "/tools/check-icons.cjs",
            "/.github/workflows/ci.yml",
            "/models/",
            "/icons/",
            "/models/../serve.py",
            "/%2e%2e/serve.py",
            "/models/%2e%2e/serve.py",
            "/models/CREDITS.md/",
        ):
            with self.subTest(path=path):
                status, _, _ = self.request(path)
                self.assertEqual(status, 404)

    def test_whitelisted_assets_have_types_and_compression(self):
        status, headers, body = self.request("/operator-logos.js", headers={"Accept-Encoding": "gzip"})
        self.assertEqual(status, 200)
        self.assertEqual(headers.get("content-encoding"), "gzip")
        self.assertIn("javascript", headers.get("content-type", ""))
        self.assertIn(b"RADAR_OPERATOR_LOGOS", gzip.decompress(body))

        status, headers, body = self.request("/icons/index.html")
        self.assertEqual(status, 200)
        self.assertIn(b"<html", body.lower())

        status, headers, body = self.request("/models/fr24/crj900.glb")
        self.assertEqual(status, 200)
        self.assertEqual(headers.get("content-type"), "model/gltf-binary")
        self.assertNotIn("content-encoding", headers)
        self.assertGreater(len(body), 1000)

        status, headers, _ = self.request("/health")
        self.assertEqual(status, 200)
        self.assertIn("application/json", headers.get("content-type", ""))

        status, headers, body = self.request("/logo.png")
        self.assertEqual(status, 200)
        self.assertEqual(headers.get("content-type"), "image/png")
        self.assertTrue(body.startswith(b"\x89PNG"))

    def test_etag_revalidation_returns_304(self):
        status, headers, _ = self.request("/favicon.svg")
        self.assertEqual(status, 200)
        etag = headers.get("etag")
        self.assertTrue(etag)

        status, headers, body = self.request("/favicon.svg", headers={"If-None-Match": etag})
        self.assertEqual(status, 304)
        self.assertEqual(body, b"")
        self.assertEqual(headers.get("etag"), etag)

        status, _, _ = self.request("/favicon.svg", headers={"If-None-Match": 'W/"stale"'})
        self.assertEqual(status, 200)

    def test_relative_path_whitelist(self):
        self.assertEqual(serve.static_relative_path("/"), "index.html")
        self.assertEqual(serve.static_relative_path("/?lat=1"), "index.html")
        self.assertEqual(serve.static_relative_path("/icons/a.svg?x=1"), "icons/a.svg")
        for path in ("/serve.py", "/docs/DESIGN.md", "/models/", "/icons/./a.svg", "/vendor/..%2fserve.py"):
            with self.subTest(path=path):
                self.assertIsNone(serve.static_relative_path(path))


if __name__ == "__main__":
    unittest.main()
