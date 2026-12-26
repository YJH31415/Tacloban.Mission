#!/usr/bin/env python3
"""Fetch and normalize public CAP alerts from PAGASA."""
import datetime as dt
import html
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

URL = "https://publicalert.pagasa.dost.gov.ph/feeds/"
OUT = Path("public/data/pagasa-alerts.json")
HEADERS = {"User-Agent": "TaclobanMissionWeather/1.0 (public weather alert aggregation)"}

def local(tag):
    return tag.rsplit("}", 1)[-1].lower()

def child_text(node, name):
    for child in node.iter():
        if local(child.tag) == name.lower() and child.text and child.text.strip():
            return child.text.strip()
    return ""

def parse_alert(root):
    result = []
    nodes = [n for n in root.iter() if local(n.tag) == "alert"]
    if local(root.tag) == "alert":
        nodes.insert(0, root)
    seen = set()
    now = dt.datetime.now(dt.timezone.utc)
    for alert in nodes:
        infos = [n for n in list(alert) if local(n.tag) == "info"]
        if not infos and local(alert.tag) == "info":
            infos = [alert]
        for info in infos[:5]:
            expires = child_text(info, "expires")
            if expires:
                try:
                    exp = dt.datetime.fromisoformat(expires.replace("Z", "+00:00"))
                    if exp <= now:
                        continue
                except ValueError:
                    pass
            item = {
                "identifier": child_text(alert, "identifier"),
                "sender": child_text(alert, "senderName") or child_text(alert, "sender"),
                "sent": child_text(alert, "sent"),
                "status": child_text(alert, "status"),
                "messageType": child_text(alert, "msgType"),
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
            if item["status"] and item["status"].lower() not in ("actual", "exercise"):
                continue
            if not (item["headline"] or item["event"] or item["description"]):
                continue
            key = item["identifier"] or (item["event"] + item["headline"] + item["sent"])
            if key in seen:
                continue
            seen.add(key)
            result.append(item)
    return result

def main():
    req = urllib.request.Request(URL, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25) as response:
        raw = response.read()
    root = ET.fromstring(raw)
    alerts = parse_alert(root)
    # Some CAP feeds wrap the CAP XML inside RSS/Atom content fields.
    if not alerts:
        text = html.unescape(raw.decode("utf-8", "replace"))
        fragments = re.findall(r"<(?:[A-Za-z0-9_-]+:)?alert\b[\s\S]*?</(?:[A-Za-z0-9_-]+:)?alert>", text, re.I)
        for fragment in fragments:
            try:
                alerts.extend(parse_alert(ET.fromstring(fragment)))
            except ET.ParseError:
                continue
    alerts.sort(key=lambda x: x.get("sent", ""), reverse=True)
    payload = {
        "source": "PAGASA CAP Feed",
        "sourceUrl": URL,
        "fetchedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
        "alerts": alerts,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {len(alerts)} current public alert item(s).")

if __name__ == "__main__":
    main()
