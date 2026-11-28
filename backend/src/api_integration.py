"""api_integration.py - NASA/JPL SBDB (orbits) + CAD (close approaches)."""
import re, time
import datetime as dt
from collections import Counter
import requests
import database

SBDB_URL = "https://ssd-api.jpl.nasa.gov/sbdb.api"
CAD_URL = "https://ssd-api.jpl.nasa.gov/cad.api"
AU_KM = 149_597_870.7
HEADERS = {"User-Agent": "ASTRION-student-project (academic; contact: nirjalasharmabkbce@gmail.com)"}

def _to_float(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return None

def _normalize_spkid(spkid):
    s = re.sub(r"\D", "", str(spkid))
    s = s.lstrip("0")
    if not s:
        return ""
    if len(s) == 8 and s.startswith("20"):
        return "2" + s[-6:]
    return s

def _ids_match(csv_id, sbdb_spkid):
    a, b = _normalize_spkid(csv_id), _normalize_spkid(sbdb_spkid)
    return bool(a) and a == b

def _clean_name(s):
    return re.sub(r"\s+", " ", re.sub(r"[()]", " ", str(s or ""))).strip().upper()

def _contains_token(haystack, needle):
    if not needle:
        return False
    return re.search(rf"(?<![A-Z0-9]){re.escape(needle)}(?![A-Z0-9])", haystack) is not None

def _names_match(dataset_name, sbdb_object):
    ds = _clean_name(dataset_name)
    cands = {_clean_name(sbdb_object.get("fullname")), _clean_name(sbdb_object.get("des"))} - {""}
    if not ds or not cands:
        return False
    paren = [_clean_name(p) for p in re.findall(r"\(([^()]+)\)", str(dataset_name))]
    for c in cands:
        if c == ds or _contains_token(ds, c) or _contains_token(c, ds):
            return True
        if any(p and (p == c or _contains_token(c, p) or _contains_token(p, c)) for p in paren):
            return True
    return False

def _get(url, params, retries=3, timeout=15):
    last = None
    for attempt in range(retries):
        try:
            r = requests.get(url, params=params, timeout=timeout, headers=HEADERS)
            if r.status_code in (429, 500, 502, 503, 504):
                last = f"HTTP {r.status_code}"
                time.sleep(2 ** attempt)
                continue
            return r, None
        except requests.RequestException as e:
            last = str(e)
            time.sleep(2 ** attempt)
    return None, last

def fetch_sbdb(asteroid_id, expected_name=None):
    out = {"asteroid_id": int(asteroid_id), "status": "error", "params": {},
           "source": "NASA/JPL SBDB", "retrieved_at": database.utc_now()}
    try:
        r, err = _get(SBDB_URL, {"sstr": str(int(asteroid_id))})
        if r is None:
            out["message"] = err; return out
        if r.status_code == 403:
            out["status"] = "blocked"; out["message"] = "HTTP 403 (blocked by WAF)"; return out
        if r.status_code == 404:
            out["status"] = "not_found"; return out
        if r.status_code == 300:
            out["status"] = "mismatch"; out["message"] = "ambiguous match"; return out
        if r.status_code != 200:
            out["message"] = f"HTTP {r.status_code}"; return out
        js = r.json()
        obj, orbit = js.get("object", {}), js.get("orbit") or {}
        id_ok = _ids_match(asteroid_id, obj.get("spkid"))
        name_ok = (not id_ok) and expected_name is not None and _names_match(expected_name, obj)
        if not (id_ok or name_ok):
            out["status"] = "mismatch"; out["message"] = f"returned spkid {obj.get('spkid')} / {obj.get('fullname')}"; return out
        out["validated_by"] = "spkid" if id_ok else "name"
        el = {e.get("name"): _to_float(e.get("value")) for e in orbit.get("elements", [])}
        out["params"] = {"moid": _to_float(orbit.get("moid")), "eccentricity": el.get("e"),
                         "inclination": el.get("i"), "semi_major_axis": el.get("a"),
                         "perihelion_distance": el.get("q"), "orbital_period": el.get("per"),
                         "orbit_epoch": orbit.get("epoch")}
        have = [v for k, v in out["params"].items() if k != "orbit_epoch" and v is not None]
        out["status"] = "ok" if have else "no_orbit"
        out["fullname"] = obj.get("fullname")
    except Exception as e:
        out["message"] = str(e)
    return out

def polite_batch(ids, conn, names=None, minutes=45, delay=0.35):
    done = database.get_logged_ids(conn, "SBDB")
    todo = [int(i) for i in ids if int(i) not in done]
    t0, counts, blocked = time.time(), Counter(), 0
    for n, i in enumerate(todo, 1):
        res = fetch_sbdb(i, (names or {}).get(i))
        counts[res["status"]] += 1
        if res["status"] == "ok":
            database.insert_orbital(conn, i, res["params"], res["source"])
        if res["status"] in ("ok", "no_orbit", "not_found", "mismatch"):
            database.log_api(conn, "SBDB", i, res["status"]); blocked = 0
        elif res["status"] == "blocked":
            blocked += 1
            if blocked >= 3:
                print("BLOCKED again - stopping."); break
        if n % 100 == 0:
            conn.commit(); print(n, "/", len(todo), dict(counts), f"{(time.time()-t0)/60:.1f} min")
        if time.time() - t0 > minutes * 60:
            break
        time.sleep(delay)
    conn.commit()
    return counts

def _parse_cd(s):
    for fmt in ("%Y-%b-%d %H:%M", "%Y-%b-%d"):
        try:
            return dt.datetime.strptime(s, fmt).isoformat()
        except ValueError:
            pass
    return s

def fetch_cad(asteroid_id, date_min="1900-01-01", date_max="2100-12-31", dist_max="0.2", expected_name=None):
    out = {"asteroid_id": int(asteroid_id), "status": "error", "records": [],
           "source": "NASA/JPL CAD", "retrieved_at": database.utc_now()}
    try:
        r, err = _get(CAD_URL, {"spk": str(int(asteroid_id)), "date-min": date_min,
                                "date-max": date_max, "dist-max": dist_max})
        if r is None:
            out["message"] = err; return out
        if r.status_code == 403:
            out["status"] = "blocked"; out["message"] = "HTTP 403"; return out
        if r.status_code != 200:
            out["message"] = f"HTTP {r.status_code}"; return out
        js = r.json()
        idx = {f: i for i, f in enumerate(js.get("fields", []))}
        data = js.get("data", [])
        if not data:
            out["status"] = "not_found"; return out
        exp = _clean_name(expected_name) if expected_name else None
        for row in data:
            des = _clean_name(row[idx["des"]])
            if exp and not _contains_token(exp, des):
                out["status"] = "mismatch"; out["message"] = f"designation {des} not in {exp}"; out["records"] = []; return out
            out["records"].append({"approach_date": _parse_cd(row[idx["cd"]]),
                                   "miss_distance": float(row[idx["dist"]]) * AU_KM,
                                   "relative_velocity": float(row[idx["v_rel"]]) * 3600.0,
                                   "reference_body": "Earth"})
        out["status"] = "ok"
    except Exception as e:
        out["message"] = str(e)
    return out

def fetch_and_store_cad(conn, asteroid_id, name=None):
    res = fetch_cad(asteroid_id, expected_name=name)
    if res["status"] == "ok":
        database.insert_close_approaches(conn, asteroid_id, res["records"], res["source"])
    if res["status"] in ("ok", "not_found", "mismatch"):
        database.log_api(conn, "CAD", asteroid_id, res["status"])
    conn.commit()
    return res
