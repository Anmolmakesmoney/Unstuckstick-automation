"""Posts scheduled Reels to Instagram (Instagram API with Unified login).
Runs from GitHub Actions. Reads schedule.json, posts every item whose time has passed."""
import json, os, sys, time, datetime as dt, urllib.request, urllib.parse

API = "https://graph.facebook.com/v24.0"
TOKEN = os.environ["IG_ACCESS_TOKEN"].strip()
IG_ID = os.environ.get("IG_USER_ID", "").strip()
BASE_URL = os.environ["MEDIA_BASE_URL"].rstrip("/")   # GitHub Pages URL of this repo
SCHED = "schedule.json"
MAX_PER_RUN = 1          # never post more than one reel per run
LATE_LIMIT_H = 6         # skip posts that are more than 6 h overdue (e.g. after an outage)

def call(method, path, params=None):
    params = dict(params or {}); params["access_token"] = TOKEN
    data = urllib.parse.urlencode(params).encode()
    url = f"{API}/{path}"
    if method == "GET":
        req = urllib.request.Request(url + "?" + data.decode())
    else:
        req = urllib.request.Request(url, data=data, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")
        raise RuntimeError(f"{method} {path} -> {e.code}: {body.replace(TOKEN, '***')}")

def find_ig_id():
    for path, key in (("me/assigned_instagram_accounts", "data"), ("me/instagram_accounts", "data")):
        try:
            d = call("GET", path, {"fields": "id,username"})
            if d.get(key):
                print("Found Instagram account:", d[key][0].get("username"), d[key][0]["id"])
                return d[key][0]["id"]
        except RuntimeError as e:
            print("lookup failed:", e)
    sys.exit("Could not find the Instagram account ID. Add the IG_USER_ID secret.")

def save(items):
    json.dump(items, open(SCHED, "w"), indent=2, ensure_ascii=False); open(SCHED, "a").write("\n")

def main():
    global IG_ID
    items = json.load(open(SCHED))
    now = dt.datetime.now(dt.timezone.utc)
    due = [it for it in items if (it.get("status", "pending") == "pending"
           and dt.datetime.fromisoformat(it["time"]) <= now) or it.get("status") == "publish_now"]
    if not due:
        print("Nothing due."); return
    if not IG_ID: IG_ID = find_ig_id()
    for it in due[:MAX_PER_RUN]:
        if it.get("status") == "publish_now":                 # publish a prepared draft
            try:
                pub = call("POST", f"{IG_ID}/media_publish", {"creation_id": it["container_id"]})
                it["status"] = "posted"; it["media_id"] = pub["id"]; print("  POSTED draft", pub["id"])
            except Exception as e:
                it["status"] = "failed"; it["error"] = str(e)[:500]; print("  FAILED", e)
            save(items); continue
        when = dt.datetime.fromisoformat(it["time"])
        if (now - when).total_seconds() > LATE_LIMIT_H * 3600:
            it["status"] = "skipped_too_late"; save(items); print("Skipped (too late):", it["id"]); continue
        it["status"] = "publishing"; save(items)          # committed by the workflow even if we crash
        url = f"{BASE_URL}/{it['video']}"
        print("Posting", it["id"], url)
        for _ in range(40):                                   # wait for GitHub Pages to serve the file
            try:
                with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=30) as r:
                    if r.status == 200: break
            except Exception: pass
            time.sleep(15)
        try:
            c = call("POST", f"{IG_ID}/media", {"media_type": "REELS", "video_url": url,
                                                "caption": it["caption"], "share_to_feed": "true"})
            cid = c["id"]
            for _ in range(40):                               # up to ~10 minutes
                time.sleep(15)
                st = call("GET", cid, {"fields": "status_code,status"})
                print("  status:", st.get("status_code"))
                if st.get("status_code") == "FINISHED": break
                if st.get("status_code") in ("ERROR", "EXPIRED"):
                    raise RuntimeError(f"container failed: {st}")
            else:
                raise RuntimeError("container never finished")
            if it.get("mode") == "prepare":                   # draft only: uploaded + processed, not published
                it["status"] = "ready"; it["container_id"] = cid
                it["note"] = "Uploaded and processed, NOT published. Set status to publish_now within 24 h to post."
                print("  READY (not published)", cid); save(items); continue
            pub = call("POST", f"{IG_ID}/media_publish", {"creation_id": cid})
            it["status"] = "posted"; it["media_id"] = pub["id"]
            it["posted_at"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
            print("  POSTED", pub["id"])
            try: os.remove(it["video"]); it["video_deleted"] = True   # free hosting space once posted
            except OSError: pass
        except Exception as e:
            it["status"] = "failed"; it["error"] = str(e)[:500]; print("  FAILED", e)
        save(items)
    print("Publishing quota:", call("GET", f"{IG_ID}/content_publishing_limit", {"fields": "quota_usage,config"}))

if __name__ == "__main__":
    main()
