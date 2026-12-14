# GoBrain OTA web games

`catalog.json` lists every portal game as a downloadable package for the GoBrain
app (iOS + Android). Each entry gives `id, name, version, orientation, url, size,
sha256, thumb, trailer, webUrl`. The zips are assets of a GitHub Release
(`ota-YYYY.MM.DD`), not Pages files, so they don't count toward the Pages size limit.

Each zip holds `manifest.json` (id, version, entry, orientation, and
`files: {path: "sha256-<base64>"}`), plus `index.html` and the wasm/js/data files.
Unzip it, check the hashes, and serve the folder over http(s) or a custom scheme
(WKURLSchemeHandler / WebViewAssetLoader). Axmol wasm does not load from `file://`.

Rebuild after the games change:

    OTA_BASE=https://github.com/trunghieuvn/studio/releases/download/ota-<date>/ \
      python3 tools/pack_ota.py <out-dir>
    gh release create ota-<date> -R trunghieuvn/studio --latest=false <out-dir>/*.zip <out-dir>/catalog.json
    cp <out-dir>/catalog.json ota/catalog.json   # then commit + push

A version is `<date>-<content hash>`, so a game whose files did not change keeps its version.
