"""
Ma TiVi — Local Development Server (Zero external dependencies, Python 3 stdlib)
Serves the PWA static files and provides a safe /api/rss?url=... endpoint
that extracts ONLY headline, original link, and publish date from public RSS feeds.
"""

import html
import http.server
import ipaddress
import json
import re
import socket
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

PORT = 8080
ROOT_DIR = Path(__file__).resolve().parent


def is_safe_public_url(raw_url: str) -> bool:
    try:
        parsed = urllib.parse.urlparse(raw_url)
        if parsed.scheme not in ("http", "https") or not parsed.hostname:
            return False
        host = parsed.hostname.lower()
        if host in ("localhost", "127.0.0.1", "::1"):
            return False
        infos = socket.getaddrinfo(host, None)
        for info in infos:
            ip = ipaddress.ip_address(info[4][0])
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
                return False
        return True
    except Exception:
        return False


def clean_summary(raw_desc: str) -> str:
    if not raw_desc:
        return ""
    unescaped = html.unescape(raw_desc)
    stripped = re.sub(r"<[^>]+>", " ", unescaped)
    compact = re.sub(r"\s+", " ", stripped).strip()
    if len(compact) <= 260:
        return compact
    return compact[:260].rsplit(" ", 1)[0] + "…"


def parse_rss_headlines(xml_bytes: bytes):
    root = ET.fromstring(xml_bytes)
    items = []
    # RSS 2.0 <item>
    for item in root.findall(".//item")[:20]:
        title = html.unescape(item.findtext("title") or "").strip()
        link = (item.findtext("link") or "").strip()
        pub_date = (item.findtext("pubDate") or "").strip()
        summary = clean_summary(item.findtext("description") or "")
        if title and link:
            items.append({"title": title, "summary": summary, "link": link, "pubDate": pub_date})
    # Atom <entry> fallback
    if not items:
        ns = {"atom": "http://www.w3.org/2005/Atom"}
        for entry in root.findall(".//atom:entry", ns)[:20]:
            title = (entry.findtext("atom:title", default="", namespaces=ns) or "").strip()
            link_el = entry.find("atom:link", ns)
            link = (link_el.attrib.get("href", "") if link_el is not None else "").strip()
            pub_date = (
                entry.findtext("atom:updated", default="", namespaces=ns)
                or entry.findtext("atom:published", default="", namespaces=ns)
                or ""
            ).strip()
            if title and link:
                items.append({"title": title, "link": link, "pubDate": pub_date})
    return items


class MaTiViHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/data":
            self.send_json({"kvEnabled": False, "data": None}, status=200)
            return
        if parsed.path == "/api/rss":
            self.handle_rss(parsed.query)
            return
        if parsed.path == "/api/youtube":
            self.handle_youtube(parsed.query)
            return
        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw_body = self.rfile.read(min(length, 1024 * 1024)) if length > 0 else b"{}"
        if parsed.path == "/api/admin/verify":
            try:
                body = json.loads(raw_body.decode("utf-8", "ignore"))
            except Exception:
                body = {}
            pin = str(body.get("pin", "")).strip()
            if pin == "1234":
                self.send_json({"ok": True, "kvEnabled": False}, status=200)
            else:
                self.send_json({"ok": False, "error": "Invalid PIN"}, status=401)
            return
        if parsed.path in ("/api/report", "/api/community/submit"):
            self.send_json({"ok": True, "kvEnabled": False}, status=200)
            return
        self.send_json({"error": "Not found"}, status=404)

    def handle_youtube(self, query_string: str):
        params = urllib.parse.parse_qs(query_string)
        cid = params.get("channelId", [""])[0].strip()
        q = params.get("q", [""])[0].strip()
        if not re.match(r"^UC[0-9A-Za-z_-]{20,28}$", cid):
            self.send_json({"error": "Invalid channelId"}, status=400)
            return
        if q and len(q) <= 100:
            try:
                su = "https://www.youtube.com/results?search_query=" + urllib.parse.quote(q)
                req = urllib.request.Request(su, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
                with urllib.request.urlopen(req, timeout=8) as resp:
                    page = resp.read(1500000).decode("utf-8", "ignore")
                matches = re.findall(r'"videoRenderer":\{"videoId":"([0-9A-Za-z_-]{11})".*?"title":\{"runs":\[\{"text":"([^"]+)"\}\]', page)
                videos, seen = [], set()
                for vid, title in matches:
                    if vid not in seen:
                        seen.add(vid)
                        videos.append({"videoId": vid, "title": html.unescape(title), "published": "", "watchUrl": f"https://www.youtube.com/watch?v={vid}"})
                    if len(videos) >= 10:
                        break
                if videos:
                    self.send_json({"channelId": cid, "videos": videos}, status=200)
                    return
            except Exception:
                pass
        try:
            url = f"https://www.youtube.com/feeds/videos.xml?channel_id={cid}"
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = resp.read(1024 * 1024)
            root = ET.fromstring(data)
            ns = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
            videos = []
            for entry in root.findall("atom:entry", ns)[:10]:
                vid = (entry.findtext("yt:videoId", default="", namespaces=ns) or "").strip()
                title = html.unescape(entry.findtext("atom:title", default="", namespaces=ns) or "").strip()
                published = (entry.findtext("atom:published", default="", namespaces=ns) or "").strip()
                if vid and title:
                    videos.append({"videoId": vid, "title": title, "published": published, "watchUrl": f"https://www.youtube.com/watch?v={vid}"})
            self.send_json({"channelId": cid, "videos": videos}, status=200)
        except Exception as exc:
            self.send_json({"error": str(exc)}, status=502)

    def handle_rss(self, query_string: str):
        params = urllib.parse.parse_qs(query_string)
        target_url = params.get("url", [""])[0].strip()
        if not is_safe_public_url(target_url):
            self.send_json({"error": "Invalid or disallowed RSS URL"}, status=400)
            return
        try:
            req = urllib.request.Request(
                target_url,
                headers={"User-Agent": "MaTiVi-RSS-Reader/1.0 (+headlines-only)"},
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = resp.read(1024 * 1024)  # max 1MB
            items = parse_rss_headlines(data)
            self.send_json({"items": items}, status=200)
        except Exception as exc:
            self.send_json({"error": f"Failed to fetch RSS: {exc}"}, status=502)

    def send_json(self, payload, status=200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


class DualStackHTTPServer(http.server.ThreadingHTTPServer):
    address_family = socket.AF_INET6

    def server_bind(self):
        self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        return super().server_bind()


if __name__ == "__main__":
    try:
        httpd = DualStackHTTPServer(("::", PORT), MaTiViHandler)
    except Exception:
        httpd = http.server.ThreadingHTTPServer(("0.0.0.0", PORT), MaTiViHandler)
    with httpd:
        print(f"Ma TiVi đang chạy tại: http://localhost:{PORT}")
        print("(Lưu ý: Hãy mở bằng 'localhost', không dùng '127.0.0.1' để trình phát YouTube không bị chặn nhúng)")
        print("Nhấn Ctrl+C để dừng máy chủ.")
        httpd.serve_forever()

