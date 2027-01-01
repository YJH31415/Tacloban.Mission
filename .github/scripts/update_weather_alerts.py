#!/usr/bin/env python3
"""Fetch official country weather alerts from WMO-listed CAP feeds and NOAA NWS."""
import datetime as dt
import html
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

OUT = Path("public/data/weather-alerts.json")
HEADERS = {"User-Agent": "TaclobanMissionWeather/1.0 (official weather alert aggregation)", "Accept": "application/geo+json, application/atom+xml, application/xml, text/xml"}
SOURCES = {
    "PH": {"agency": "PAGASA", "url": "https://publicalert.pagasa.dost.gov.ph/feeds/", "kind": "cap"},
    "KR": {"agency": "Korea Meteorological Administration (KMA)", "url": "https://www.weather.go.kr/w/rss/cap/warning.do", "kind": "cap"},
    "US": {"agency": "National Weather Service (NOAA)", "url": "https://api.weather.gov/alerts/active", "kind": "nws"},
    "PA": {"agency": "IMHPA - Instituto de Meteorología e Hidrología de Panamá", "url": "https://cap-sources.s3.amazonaws.com/pa-imhpa-es/rss.xml", "kind": "cap"},
    "PY": {"agency": "Dirección de Meteorología e Hidrología (DMH)", "url": "https://cap-sources.s3.amazonaws.com/py-dmh-es/rss.xml", "kind": "cap"},
    "QA": {"agency": "Qatar Civil Aviation Authority", "url": "https://cap-sources.s3.amazonaws.com/qa-caa-en/rss.xml", "kind": "cap"},
}

def local(tag):
    return tag.rsplit("}", 1)[-1].lower()

def child_text(node, name):
    for child in node.iter():
        if local(child.tag) == name.lower() and child.text and child.text.strip():
            return child.text.strip()
    return ""

def parse_cap(raw):
    result = []
    try:
        root = ET.fromstring(raw)
    except ET.ParseError:
        root = None
    if root is not None:
        nodes = [n for n in root.iter() if local(n.tag) == "alert"]
        if local(root.tag) == "alert":
            nodes.insert(0, root)
        for alert in nodes:
            infos = [n for n in list(alert) if local(n.tag) == "info"]
            for info in infos[:5]:
                expires = child_text(info, "expires")
                if expires:
                    try:
                        if dt.datetime.fromisoformat(expires.replace("Z", "+00:00")) <= dt.datetime.now(dt.timezone.utc):
                            continue
                    except ValueError:
                        pass
                item = {
                    "identifier": child_text(alert, "identifier"),
                    "sender": child_text(alert, "senderName") or child_text(alert, "sender"),
                    "sent": child_text(alert, "sent"),
                    "status": child_text(alert, "status"),
                    "event": child_text(info, "event"),
                    "headline": child_text(info, "headline"),
                    "description": child_text(info, "description"),
                    "instruction": child_text(info, "instruction"),
                    "severity": child_text(info, "severity"),
                    "urgency": child_text(info, "urgency"),
                    "certainty": child_text(info, "certainty"),
                    "effective": child_text(info, "effective") or child_text(info, "onset"),
                    "expires": expires,
                    "areas": [x.strip() for x in child_text(info, "areaDesc").split(";") if x.strip()],
                    "web": child_text(info, "web"),
                }
                if item["status"] and item["status"].lower() != "actual":
                    continue
                if item["headline"] or item["event"] or item["description"]:
                    result.append(item)
    if result:
        return result
    # Some feeds wrap CAP XML as escaped text inside RSS/Atom entries.
    text = html.unescape(raw.decode("utf-8", "replace"))
    fragments = re.findall(r"<(?:[A-Za-z0-9_-]+:)?alert\b[\s\S]*?</(?:[A-Za-z0-9_-]+:)?alert>", text, re.I)
    for fragment in fragments:
        try:
            result.extend(parse_cap(fragment.encode("utf-8")))
        except (ET.ParseError, RecursionError):
            continue
    return result

def parse_nws(raw):
    payload = json.loads(raw.decode("utf-8"))
    result = []
    for feature in payload.get("features", []):
        p = feature.get("properties") or {}
        result.append({
            "identifier": p.get("id") or feature.get("id"),
            "sender": p.get("senderName") or "National Weather Service",
            "sent": p.get("sent"),
            "event": p.get("event"),
            "headline": p.get("headline"),
            "description": p.get("description"),
            "instruction": p.get("instruction"),
            "severity": p.get("severity"),
            "urgency": p.get("urgency"),
            "certainty": p.get("certainty"),
            "effective": p.get("effective") or p.get("onset"),
            "expires": p.get("expires"),
            "areas": [x.strip() for x in (p.get("areaDesc") or "").split(";") if x.strip()],
            "web": p.get("uri") or p.get("@id"),
            "geometry": feature.get("geometry"),
        })
    return result

def fetch(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=35) as response:
        return response.read()

def main():
    countries = {}
    now = dt.datetime.now(dt.timezone.utc).isoformat()
    for code, source in SOURCES.items():
        try:
            raw = fetch(source["url"])
            alerts = parse_nws(raw) if source["kind"] == "nws" else parse_cap(raw)
            alerts.sort(key=lambda x: x.get("sent") or "", reverse=True)
            countries[code] = {
                "countryCode": code,
                "agency": source["agency"],
                "sourceUrl": source["url"],
                "fetchedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
                "status": "ok",
                "alerts": alerts,
            }
            print(f"{code}: {len(alerts)} active alert(s)")
        except Exception as exc:
            print(f"{code}: feed error: {exc}")
            countries[code] = {
                "countryCode": code,
                "agency": source["agency"],
                "sourceUrl": source["url"],
                "fetchedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
                "status": "error",
                "alerts": [],
                "error": str(exc)[:240],
            }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"sourceDirectory": "https://severeweather.wmo.int/sources.html", "fetchedAt": now, "countries": countries}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
