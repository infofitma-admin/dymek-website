#!/usr/bin/env python3
"""Keep the Events page up to date.

Runs every day from GitHub Actions (.github/workflows/events.yml):
  1. Checks each organiser page for changed dates or the next year's dates.
  2. Rebuilds the hero, the show cards, the form options and the event
     schema in events.html from data/events.json.
Files are only written when something really changed, so the site is only
published when there is news.

Usage:  python3 scripts/update_events.py [--check] [--today YYYY-MM-DD]
"""
import datetime as dt
import html
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "events.json")
ICONS = os.path.join(ROOT, "data", "event-icons.json")
PAGE = os.path.join(ROOT, "events.html")
SITE = "https://www.dymek.com"
FALLBACK_HERO = "assets/events/ev-tokyo.webp"

MONTHS = {m.lower(): i for i, m in enumerate(
    ["January", "February", "March", "April", "May", "June", "July",
     "August", "September", "October", "November", "December"], 1)}
for k, v in list(MONTHS.items()):
    MONTHS[k[:3]] = v
MONTHS["sept"] = 9
MON = r"(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?"
DASH = r"\s*(?:-|–|—|to|~)\s*"


def today_hk():
    return dt.datetime.now(dt.timezone(dt.timedelta(hours=8))).date()


def d(s):
    return dt.date.fromisoformat(s)


def mk(y, m, day):
    try:
        return dt.date(int(y), int(m), int(day))
    except ValueError:
        return None


def find_ranges(text):
    """Return (start, end) date pairs written on a page."""
    out = []
    pats = [
        # December 9 - 11, 2026 | Dec 9-11 2026
        (rf"{MON}\s+(\d{{1,2}}){DASH}(\d{{1,2}}),?\s*(20\d\d)", lambda m: (m[1], m[2], m[1], m[3], m[4])),
        # March 24 – March 26, 2027
        (rf"{MON}\s+(\d{{1,2}}){DASH}{MON}\s+(\d{{1,2}}),?\s*(20\d\d)", lambda m: (m[1], m[2], m[3], m[4], m[5])),
        # 9–11 December 2026
        (rf"(\d{{1,2}}){DASH}(\d{{1,2}})\s+{MON},?\s+(20\d\d)", lambda m: (m[3], m[1], m[3], m[2], m[4])),
        # 30 November – 2 December 2026
        (rf"(\d{{1,2}})\s+{MON}{DASH}(\d{{1,2}})\s+{MON},?\s+(20\d\d)", lambda m: (m[2], m[1], m[4], m[3], m[5])),
    ]
    def mon(x):
        x = x.lower().rstrip(".")
        return MONTHS["sept" if x.startswith("sept") else x[:3]]

    for pat, get in pats:
        for m in re.finditer(pat, text, re.I):
            ms, ds, me, de, y = get(m)
            a = mk(y, mon(ms), ds)
            b = mk(y, mon(me), de)
            if a and b and b < a:
                b = mk(int(y) + 1, b.month, b.day)
            if a and b:
                out.append((a, b))
    # 2027.03.24-03.26 | 2027-03-24 ~ 2027-03-26
    for m in re.finditer(r"(20\d\d)[./-](\d{1,2})[./-](\d{1,2})\s*(?:-|–|~|to)\s*(?:(20\d\d)[./-])?(\d{1,2})[./-](\d{1,2})", text):
        a = mk(m[1], m[2], m[3])
        b = mk(m[4] or m[1], m[5], m[6])
        if a and b:
            out.append((a, b))
    good = []
    for a, b in out:
        if 0 <= (b - a).days <= 6 and (a, b) not in good:
            good.append((a, b))
    return good


def fetch_text(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; DymekEventsCheck/1.0)"})
    with urllib.request.urlopen(req, timeout=25) as r:
        raw = r.read().decode("utf-8", "ignore")
    raw = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", raw, flags=re.S | re.I)
    return html.unescape(re.sub(r"<[^>]+>", " ", raw))


def check(ev, today):
    """Update one event from its organiser page. Returns a note or ''."""
    url = ev.get("check_url")
    if not url:
        return ""
    try:
        ranges = find_ranges(fetch_text(url))
    except Exception as e:  # network trouble: keep what we have
        return f"{ev['name']}: could not read page ({e.__class__.__name__})"
    start, end = d(ev["start"]), d(ev["end"])
    if end >= today:
        if (start, end) in ranges:
            return ""
        same_year = [r for r in ranges if r[0].year == start.year and abs((r[0] - start).days) <= 120 and r[0] >= today]
        if len(set(same_year)) == 1:
            a, b = same_year[0]
            ev["start"], ev["end"] = a.isoformat(), b.isoformat()
            return f"{ev['name']}: dates changed to {a} – {b}"
        return ""
    # the show is over: look for next year's edition
    nxt = sorted({r for r in ranges if 150 <= (r[0] - end).days <= 500})
    if nxt:
        a, b = nxt[0]
        old_year = str(start.year)
        ev["name"] = ev["name"].replace(old_year, str(a.year)) if old_year in ev["name"] else f"{ev['name']} {a.year}"
        ev["url"] = ev["url"].replace(old_year, str(a.year))
        ev["start"], ev["end"] = a.isoformat(), b.isoformat()
        ev.pop("hours", None)
        return f"{ev['name']}: next edition found, {a} – {b}"
    return ""


def has_img(ev):
    if ev.get("img_src"):
        return True
    return bool(ev.get("img")) and os.path.exists(os.path.join(ROOT, ev["img"]))


def img_url(ev, w):
    """Local photo, or an Unsplash photo sized for where it is shown."""
    if ev.get("img_src"):
        return f'{ev["img_src"]}?w={w}&h={w // 2}&fit=crop&auto=format&q=60'
    return ev["img"]


def when(a, b):
    a, b = d(a), d(b)
    if a.month == b.month:
        return f"{a.day}–{b.day} {b:%B %Y}"
    if a.year == b.year:
        return f"{a.day} {a:%B} – {b.day} {b:%B %Y}"
    return f"{a.day} {a:%B %Y} – {b.day} {b:%B %Y}"


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def cal_attr(ev):
    data = {"t": ev["name"], "s": ev["start"].replace("-", ""),
            "e": (d(ev["end"]) + dt.timedelta(days=1)).isoformat().replace("-", ""),
            "l": ev["venue"], "u": ev["url"], "d": "More information: " + ev["url"]}
    return html.escape(json.dumps(data, ensure_ascii=False), quote=True)


def e(s):
    return html.escape(s, quote=True)


def build_hero(ev, ic):
    img = img_url(ev, 1600) if has_img(ev) else FALLBACK_HERO
    alt = ev["img_alt"] if has_img(ev) else "Trade show city skyline"
    hours = f'<li>{ic["clock"]}<span><b>Opening hours</b>{e(ev["hours"])}</span></li>' if ev.get("hours") else ""
    return (
        f'<section class="ev-hero"><img class="ev-hero-img" src="{e(img)}" alt="{e(alt)}" width="1200" height="600" fetchpriority="high"/>'
        f'<div class="ev-hero-shade"></div><div class="wrap ev-hero-grid"><div class="ev-hero-in"><span class="ev-next">Next show</span>'
        f'<h1>{e(ev["name"])}</h1><p class="lead">{e(ev["desc"])}</p><div class="btn-row">'
        f'<a class="btn" href="{e(ev["url"])}" target="_blank" rel="noopener">Event website {ic["ext"]}</a>'
        f'<button type="button" class="btn btn-2" data-cal="{cal_attr(ev)}" data-f="{slug(ev["name"])}">{ic["cal"]}Add to calendar</button></div></div>'
        f'<aside class="ev-card" aria-label="Show details"><span class="ev-card-h">Plan your visit</span>'
        f'<div class="ev-count" data-count="{ev["start"]}" aria-live="polite"></div><ul class="ev-dl">'
        f'<li>{ic["date"]}<span><b>Dates</b>{when(ev["start"], ev["end"])}</span></li>{hours}'
        f'<li>{ic["pin"]}<span><b>Venue</b>{e(ev["venue"])}</span></li></ul>'
        f'<a class="btn ev-card-btn" href="#meet" data-meet="{e(ev["name"])}">Meet our team there</a></aside></div></section>'
    )


def build_card(ev, ic):
    a = d(ev["start"])
    if has_img(ev):
        img = f'<img src="{e(img_url(ev, 800))}" alt="{e(ev["img_alt"])}" loading="lazy" width="1200" height="600"/>'
    else:
        img = ""
    return (
        f'<article class="evc" data-end="{ev["end"]}"><div class="evc-img{"" if img else " evc-noimg"}">{img}'
        f'<span class="evc-tag">{e(ev["tag"])}</span><span class="evc-date">{a:%b}<b>{a.day}</b></span></div>'
        f'<div class="evc-body"><h3>{e(ev["name"])}</h3><p class="evc-where">{e(ev["venue"])}</p>'
        f'<p class="evc-when">{when(ev["start"], ev["end"])}</p><p>{e(ev["desc"])}</p><div class="evc-acts">'
        f'<a class="btn btn-sm" href="{e(ev["url"])}" target="_blank" rel="noopener">Event website {ic["ext"]}</a>'
        f'<button type="button" class="btn btn-2 btn-sm" data-cal="{cal_attr(ev)}" data-f="{slug(ev["name"])}">Add to calendar</button>'
        f'<a class="btn btn-2 btn-sm" href="#meet" data-meet="{e(ev["name"])}">Meet us there</a></div></div></article>'
    )


def build_schema(evs):
    items = []
    for ev in evs:
        items.append({
            "@type": "Event", "name": ev["name"], "startDate": ev["start"], "endDate": ev["end"],
            "eventStatus": "https://schema.org/EventScheduled",
            "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
            "location": {"@type": "Place", "name": ev["venue"].split(",")[0], "address": ev["venue"]},
            "description": ev["desc"], "url": ev["url"],
            **({"image": img_url(ev, 1200) if ev.get("img_src") else SITE + "/" + ev["img"]} if has_img(ev) else {}),
            "organizer": {"@type": "Organization", "name": ev["name"].rsplit(" ", 1)[0], "url": ev["url"]},
        })
    data = {"@context": "https://schema.org", "@type": "ItemList", "name": "Upcoming trade shows in Asia",
            "itemListElement": [{"@type": "ListItem", "position": i + 1, "item": it} for i, it in enumerate(items)]}
    return '<script type="application/ld+json" id="ev-schema">' + json.dumps(data, ensure_ascii=False) + "</script>"


def swap(page, tag, new):
    pat = re.compile(r"<!--" + tag + r"-->.*?<!--/" + tag + r"-->", re.S)
    if not pat.search(page):
        raise SystemExit(f"marker {tag} missing in events.html")
    return pat.sub(lambda m: f"<!--{tag}-->{new}<!--/{tag}-->", page, count=1)


def main():
    args = sys.argv[1:]
    today = d(args[args.index("--today") + 1]) if "--today" in args else today_hk()
    data = json.load(open(DATA, encoding="utf-8"))
    ic = json.load(open(ICONS, encoding="utf-8"))
    notes = []
    for ev in data["events"]:
        if "--check" in args:
            n = check(ev, today)
            if n:
                notes.append(n)
    data["events"].sort(key=lambda x: x["start"])
    upcoming = [ev for ev in data["events"] if d(ev["end"]) >= today]
    if not upcoming:
        raise SystemExit("no upcoming events, page left unchanged")
    hero, rest = upcoming[0], upcoming[1:]
    page = open(PAGE, encoding="utf-8").read()
    old = page
    page = swap(page, "EV-HERO", build_hero(hero, ic))
    page = swap(page, "EV-GRID", '<div class="evc-grid rv">' + "".join(build_card(x, ic) for x in rest) + "</div>")
    opts = '<option value="" selected disabled>Choose a show</option>' + "".join(f"<option>{e(x['name'])}</option>" for x in upcoming)
    page = swap(page, "EV-OPTS", opts)
    if "<!--EV-SCHEMA-->" in page:
        page = swap(page, "EV-SCHEMA", build_schema(upcoming))
    if page != old:
        open(PAGE, "w", encoding="utf-8").write(page)
        notes.append("events.html updated")
    new_json = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if new_json != open(DATA, encoding="utf-8").read():
        open(DATA, "w", encoding="utf-8").write(new_json)
    print("\n".join(notes) if notes else "No changes")


if __name__ == "__main__":
    main()
