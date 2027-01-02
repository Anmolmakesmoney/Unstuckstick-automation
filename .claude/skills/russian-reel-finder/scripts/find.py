#!/usr/bin/env python3
"""Find viral Russian animated shorts that have not been sent before.
  python3 find.py search [--min 2000000]     list new candidates (YouTube Shorts + Instagram)
  python3 find.py check URL [URL ...]        exact views, date, length, description
  python3 find.py sent URL [URL ...]         remember these and add them to data/found.csv (opens in Excel)
Needs: pip install yt-dlp"""
import csv, datetime, json, os, re, subprocess, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
DATA = os.environ.get('FINDER_DATA') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
SRC, SEEN, LAST, LOG = (os.path.join(DATA, f) for f in ('sources.json', 'seen.json', 'last-search.json', 'found.csv'))
def read(p, d):
    try: return json.load(open(p, encoding='utf8'))
    except FileNotFoundError: return d
def key(u):
    m = re.search(r'(?:shorts/|v=|youtu\.be/)([\w-]{11})', u) or re.search(r'instagram\.com/(?:[\w.]+/)?(?:reels?|p)/([\w-]+)', u) or re.search(r'tiktok\.com/.*?/video/(\d+)', u)
    if not m: sys.exit('Not a YouTube, Instagram or TikTok video link: ' + u)
    return m.group(1)
def ytdlp(url, *a):
    try: r = subprocess.run([sys.executable, '-m', 'yt_dlp', '-J', *a, url], capture_output=True, text=True, timeout=50)
    except subprocess.TimeoutExpired: return None, 'timed out'
    try: d = json.loads(r.stdout)
    except ValueError: d = None
    return d, (r.stderr.strip().splitlines() or ['no data'])[-1][:200]
def get(url):
    try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'curl/8.5.0', 'Accept-Language': 'ru'}), timeout=30).read().decode('utf8', 'replace'), ''
    except Exception as e: return '', str(e)[:200]
def ig_context(html):
    m = re.search(r'"contextJSON":("(?:[^"\\]|\\.)*")', html)
    return json.loads(json.loads(m.group(1))) if m else None
def ig_row(m):
    cap = ((m.get('edge_media_to_caption') or {}).get('edges') or [{}])[0].get('node', {}).get('text', '')
    return dict(url=f"https://www.instagram.com/reel/{m.get('shortcode')}/", account=(m.get('owner') or {}).get('username', ''), views=m.get('video_view_count') or 0, seconds=m.get('video_duration'), title=' '.join(cap.split())[:160], exact=True)
def ig_media(c):
    if c.get('gql_data'): return [m for m in [c['gql_data'].get('shortcode_media')] if m]
    c = c.get('context') or c
    items = c.get('graphql_media') or []
    return [g.get('shortcode_media') or g for g in items if g]
def russian(t): return bool(re.search('[а-яё]', t, re.I)) and not re.search('[іїєґўқғңұһ]', t, re.I)
def count(t):
    """'2,3 млн просмотров' or '6 672 649 просмотров' -> number"""
    m = re.search(r'(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+(?:[.,]\d+)?)\s*(тыс|млн|миллион|млрд|миллиард)?[а-я]*\.?\s*просмотр', t)
    if not m: return 0
    n = re.sub(r'\s', '', m.group(1))
    return round(float(n.replace(',', '.')) * {'тыс': 1e3, 'млн': 1e6, 'миллион': 1e6, 'млрд': 1e9, 'миллиард': 1e9}[m.group(2)]) if m.group(2) else int(re.sub(r'\D', '', n))
def shorts(o):
    if isinstance(o, dict):
        if 'shortsLockupViewModel' in o: yield o['shortsLockupViewModel']
        for v in o.values(): yield from shorts(v)
    elif isinstance(o, list):
        for v in o: yield from shorts(v)
def youtube(url, again=True):
    html, err = get(url + ('&' if '?' in url else '?') + 'hl=ru&persist_hl=1')
    m = re.search(r'var ytInitialData = (\{.*?\});</script>', html, re.S)
    rows = {}
    for e in shorts(json.loads(m.group(1))) if m else []:
        i = re.search(r'"videoId": "([\w-]{11})"', json.dumps(e)); o = e.get('overlayMetadata') or {}
        label = e.get('accessibilityText') or ''; title = (o.get('primaryText') or {}).get('content') or (re.search(r'"(.*), [^,]*(?:,\d+[^,]*)?просмотр', label, re.S) or [0, ''])[1]; views = count(json.dumps([o.get('secondRow'), o.get('secondaryText')], ensure_ascii=False)) or count(e.get('accessibilityText') or '')
        if i: rows[i.group(1)] = dict(url='https://www.youtube.com/shorts/' + i.group(1), account=urllib.request.unquote(url.split('/')[3]) if '/@' in url else '', views=views, seconds=None, title=title, exact=False)
    if not rows and again: time.sleep(3); return youtube(url, False)   # pages sometimes come back empty once
    return urllib.request.unquote(url), list(rows.values()), '' if any(r['views'] and r['title'] for r in rows.values()) else (err or 'page showed no titles or view counts')
def instagram(user):
    html, err = get(f'https://www.instagram.com/{user}/embed/'); c = ig_context(html)
    codes = [m['shortcode'] for m in ig_media(c) if m.get('is_video')] if c else []   # the profile page shows its 6 newest, without views
    with ThreadPoolExecutor(3) as ex: rows = [r for r in ex.map(lambda k: check('https://www.instagram.com/reel/' + k + '/'), codes) if r.get('views')]
    return 'instagram/' + user, rows, '' if rows else (err or 'page gave no data')
def search(least):
    s, seen = read(SRC, {}), read(SEEN, {})
    jobs = [(youtube, 'https://www.youtube.com/' + urllib.request.quote(c, safe='@') + '/shorts') for c in s.get('youtube_channels', [])]
    jobs += [(youtube, 'https://www.youtube.com/hashtag/' + urllib.request.quote(h) + '/shorts') for h in s.get('youtube_hashtags', [])]
    jobs += [(youtube, 'https://www.youtube.com/results?search_query=' + urllib.request.quote(q)) for q in s.get('youtube_searches', [])]
    jobs += [(instagram, u) for u in s.get('instagram_accounts', [])]
    with ThreadPoolExecutor(6) as ex: res = list(ex.map(lambda j: j[0](j[1]), jobs))
    rows = {}
    for name, rs, err in res:
        print(f"{'FAILED' if err else 'ok':7}{len(rs):4} {name} {err}")
        for r in rs:
            if r['views'] >= least and russian(r['title']) and key(r['url']) not in seen: rows.setdefault(key(r['url']), r)
    out = sorted(rows.values(), key=lambda r: -r['views'])
    known = {**read(LAST, {}), **rows}; json.dump(known, open(LAST, 'w', encoding='utf8'), ensure_ascii=False)
    print(f'\n{len(out)} new Russian-titled videos with {least:,}+ views (already sent: {len(seen)})')
    for r in out[:60]: print(f"{r['views']:>12,}{' ' if r['exact'] else '~'} {str(r['seconds'] or '?'):>6}s {r['account'][:24]:24} {r['url']}  {r['title'][:110]}")
    if all(e for *_, e in res): sys.exit('Every source failed: check network access before reporting "nothing found".')
def check(u):
    if 'instagram.com' in u:
        html, err = get(f'https://www.instagram.com/reel/{key(u)}/embed/captioned/'); c = ig_context(html); m = ig_media(c) if c else []
        return ig_row(m[0]) if m else dict(url=u, error=err or 'no data')
    d, err = ytdlp(u, '--skip-download')
    return dict(url=u, account=d.get('channel') or d.get('uploader'), views=d.get('view_count'), date=d.get('upload_date'), seconds=d.get('duration'), title=d.get('title'), about=(d.get('description') or '')[:1500], exact=True) if d else dict(url=u, error=err)
if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    if a[0] == 'search': search(int(a[a.index('--min') + 1]) if '--min' in a else 2_000_000)
    elif a[0] == 'check' and a[1:]:
        for r in ThreadPoolExecutor(3).map(check, a[1:]): print(json.dumps(r, ensure_ascii=False))
    elif a[0] == 'sent' and a[1:]:
        seen, last, day, new = read(SEEN, {}), read(LAST, {}), datetime.date.today().isoformat(), not os.path.exists(LOG)
        with open(LOG, 'a', newline='', encoding='utf-8-sig' if new else 'utf8') as f:
            w = csv.writer(f)
            if new: w.writerow(['Date found', 'Link', 'Views', 'Account', 'Russian title'])
            for u in a[1:]:
                k = key(u); x = last.get(k, {})
                if k not in seen: w.writerow([day, u, x.get('views', ''), x.get('account', ''), x.get('title', '')])
                seen[k] = day
        json.dump(seen, open(SEEN, 'w', encoding='utf8'), indent=0); print(len(seen), 'remembered')
    else: sys.exit(__doc__)
