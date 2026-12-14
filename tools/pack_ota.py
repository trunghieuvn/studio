#!/usr/bin/env python3
"""Package the portal's web games as OTA mini-game packages for the GoBrain app.

Usage: python3 tools/pack_ota.py OUT_DIR [game_id ...]
Env OTA_BASE (optional): absolute URL prefix for the zips in catalog.json,
e.g. https://github.com/trunghieuvn/studio/releases/download/ota-2026.12.14/

Each game's `games/<id>/play/` folder becomes `OUT_DIR/<id>-<version>.zip`:
  manifest.json   id, name, version, entry, orientation, files {path: "sha256-<b64>"}
  index.html      the game page (runs standalone, no portal chrome)
  ...             wasm / js / data files, plus thumb.jpg
OUT_DIR/catalog.json lists every package with its size and sha256;
thumb/trailer URLs point at the portal's Pages copies.

Version = YYYY.MM.DD-<first 8 hex of the content hash>, so a rebuild
with unchanged files keeps the same version and zip bytes.
"""
import base64, datetime, hashlib, json, os, re, shutil, sys, zipfile

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE_URL = "https://trunghieuvn.github.io/studio/"
FIXED_TIME = (2020, 1, 1, 0, 0, 0)  # deterministic zip entries


def games_list():
    src = open(os.path.join(SITE, "index.html"), encoding="utf-8").read()
    out = []
    for m in re.finditer(r'^\s*\{id:"([a-z0-9]+)",\s*name:"([^"]+)",\s*tag:"([^"]*)",\s*orient:"(\w+)"', src, re.M):
        gid, name, tag, orient = m.groups()
        if os.path.isdir(os.path.join(SITE, "games", gid, "play")):
            out.append(dict(id=gid, name=name, tag=tag, orientation=orient))
    return out


def sri(data):
    return "sha256-" + base64.b64encode(hashlib.sha256(data).digest()).decode()


def page_html(gid, html):
    # The play page must not reach back into the portal (../../../thumbs/...).
    return re.sub(r'(\.\./)+thumbs/[a-z0-9]+\.jpg', "thumb.jpg", html)


def pack(g, out):
    gid = g["id"]
    play = os.path.join(SITE, "games", gid, "play")
    files = {}
    for f in sorted(os.listdir(play)):
        p = os.path.join(play, f)
        if os.path.isfile(p):
            data = open(p, "rb").read()
            if f == "index.html":
                data = page_html(gid, data.decode("utf-8")).encode("utf-8")
            files[f] = data
    thumb = os.path.join(SITE, "thumbs", gid + ".jpg")
    if os.path.exists(thumb):
        files["thumb.jpg"] = open(thumb, "rb").read()

    content = hashlib.sha256()
    for k in sorted(files):
        content.update(k.encode() + b"\0" + hashlib.sha256(files[k]).digest())
    version = datetime.date.today().strftime("%Y.%m.%d") + "-" + content.hexdigest()[:8]
    # Reuse the earlier version string if the content is unchanged.
    for old in os.listdir(out):
        if old.startswith(gid + "-") and old.endswith("-" + content.hexdigest()[:8] + ".zip"):
            version = old[len(gid) + 1:-4]

    manifest = {
        "id": gid, "name": g["name"], "tag": g["tag"], "version": version,
        "entry": "index.html", "orientation": g["orientation"],
        "engine": "axmol-wasm", "icon": "thumb.jpg" if "thumb.jpg" in files else None,
        "permissions": [],
        "files": {k: sri(v) for k, v in sorted(files.items())},
    }
    zpath = os.path.join(out, f"{gid}-{version}.zip")
    with zipfile.ZipFile(zpath, "w") as z:
        def put(name, data):
            info = zipfile.ZipInfo(name, FIXED_TIME)
            info.external_attr = 0o644 << 16
            # .data/.wasm compress well; images and video are already compressed.
            info.compress_type = zipfile.ZIP_STORED if name.endswith((".jpg", ".png", ".mp4")) else zipfile.ZIP_DEFLATED
            z.writestr(info, data, compresslevel=9)
        put("manifest.json", json.dumps(manifest, indent=2).encode())
        for k in sorted(files):
            put(k, files[k])
    zdata = open(zpath, "rb").read()
    return {
        "id": gid, "name": g["name"], "tag": g["tag"], "orientation": g["orientation"],
        "version": version, "url": os.environ.get("OTA_BASE", "") + os.path.basename(zpath),
        "size": len(zdata), "unpackedSize": sum(len(v) for v in files.values()),
        "sha256": hashlib.sha256(zdata).hexdigest(),
        "thumb": f"{SITE_URL}thumbs/{gid}.jpg" if os.path.exists(thumb) else None,
        "trailer": f"{SITE_URL}videos/{gid}.mp4" if os.path.exists(os.path.join(SITE, "videos", gid + ".mp4")) else None,
        "webUrl": f"{SITE_URL}games/{gid}/",
    }


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    out = os.path.abspath(sys.argv[1]); only = set(sys.argv[2:])
    os.makedirs(out, exist_ok=True)
    cat_path = os.path.join(out, "catalog.json")
    prev = {e["id"]: e for e in json.load(open(cat_path))["games"]} if os.path.exists(cat_path) else {}
    entries = []
    for g in games_list():
        if only and g["id"] not in only:
            if g["id"] in prev: entries.append(prev[g["id"]])
            continue
        e = pack(g, out)
        # Drop older zips of this game.
        for old in os.listdir(out):
            if old.startswith(g["id"] + "-") and old.endswith(".zip") and old != os.path.basename(e["url"]):
                os.remove(os.path.join(out, old))
        entries.append(e)
        print(f'{e["id"]:16} {e["version"]:22} {e["size"]/1e6:6.1f} MB zip  ({e["unpackedSize"]/1e6:.1f} MB unpacked)')
    json.dump({"schema": 1, "generated": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
               "games": entries}, open(cat_path, "w"), indent=2)
    print(f"{len(entries)} games, {sum(e['size'] for e in entries)/1e6:.0f} MB of zips -> {cat_path}")


if __name__ == "__main__":
    main()
