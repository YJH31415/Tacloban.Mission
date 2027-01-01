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
    "AU": {"agency": "Bureau of Meteorology (BoM)", "url": "https://severeweather.wmo.int/v2/cap-alerts/au-bom-en/rss.xml", "kind": "cap"},
    "CN": {"agency": "China Meteorological Administration (CMA)", "url": "https://severeweather.wmo.int/v2/cap-alerts/cn-cma-xx/rss.xml", "kind": "cap"},
    "CA": {"agency": "Meteorological Service of Canada", "url": "https://rss.naad-adna.pelmorex.com/", "kind": "cap"},
    "IN": {"agency": "India Meteorological Department (IMD)", "url": "https://cap-sources.s3.amazonaws.com/in-imd-en/rss.xml", "kind": "cap"},
    "ID": {"agency": "BMKG Indonesia", "url": "https://www.bmkg.go.id/alerts/nowcast/en", "kind": "cap"},
    "TH": {"agency": "Thai Meteorological Department (TMD)", "url": "https://www.tmd.go.th/en/api/xml/CAP", "kind": "cap"},
    "SG": {"agency": "Meteorological Service Singapore", "url": "https://www.weather.gov.sg/files/rss/rsscapalert/rsscapalert.xml", "kind": "cap"},
    "HK": {"agency": "Hong Kong Observatory", "url": "https://alerts.weather.gov.hk/V1/cap_atom.xml", "kind": "cap"},
    "NZ": {"agency": "MetService New Zealand", "url": "https://alerts.metservice.com/cap/rss", "kind": "cap"},
    "GB": {"agency": "UK Met Office", "url": "https://feeds.meteoalarm.org/feeds/meteoalarm-legacy-atom-united-kingdom", "kind": "cap"},
    "DE": {"agency": "German Meteorological Office (DWD)", "url": "https://www.dwd.de/DWD/warnungen/cap-feed/en/rss.xml", "kind": "cap"},
    "FR": {"agency": "Météo-France", "url": "https://feeds.meteoalarm.org/feeds/meteoalarm-legacy-atom-france", "kind": "cap"},
    "ES": {"agency": "Agencia Estatal de Meteorología (AEMET)", "url": "https://www.aemet.es/documentos_d/eltiempo/prediccion/avisos/rss/CAP_AFAE_wah_RSS.xml", "kind": "cap"},
    "IE": {"agency": "Met Éireann", "url": "https://www.met.ie/warningsxml/rss.xml", "kind": "cap"},
    "FI": {"agency": "Finnish Meteorological Institute", "url": "https://alerts.fmi.fi/cap/feed/rss_en-GB.rss", "kind": "cap"},
    "IT": {"agency": "Italian National Meteorological Service", "url": "https://feeds.meteoalarm.org/feeds/meteoalarm-legacy-atom-italy", "kind": "cap"},
    "NO": {"agency": "Norwegian Meteorological Institute", "url": "https://alert.met.no/feed?lang=en", "kind": "cap"},
    "BR": {"agency": "Instituto Nacional de Meteorologia (INMET)", "url": "https://apiprevmet3.inmet.gov.br/avisos/rss", "kind": "cap"},
    "MX": {"agency": "Servicio Meteorológico Nacional de México", "url": "https://smn.conagua.gob.mx/tools/PHP/feedsmn/cap.php", "kind": "cap"},
    "CL": {"agency": "Dirección Meteorológica de Chile", "url": "https://archivos.meteochile.gob.cl/portaldmc/rss/rss.php", "kind": "cap"},
    "CO": {"agency": "Instituto de Hidrología, Meteorología y Estudios Ambientales (IDEAM)", "url": "https://alertascap.ideam.gov.co/ospa/xml", "kind": "cap"},
    "LK": {"agency": "Department of Meteorology Sri Lanka", "url": "https://was.meteo.gov.lk/cap/en/rss.xml", "kind": "cap"},
    "VN": {"agency": "National Center for Hydro-Meteorological Forecasting", "url": "https://smartalert.nchmf.gov.vn/smartalert/capfeed.php", "kind": "cap"},
    "SA": {"agency": "National Center for Meteorology Saudi Arabia", "url": "https://ncm.gov.sa/en/cap-alerts", "kind": "cap"},
    "KW": {"agency": "Kuwait Meteorological Department", "url": "https://www.met.gov.kw/rss_eng/kuwait_cap.xml", "kind": "cap"},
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
