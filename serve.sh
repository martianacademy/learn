#!/bin/sh
# Build the static site into dist/ and serve it locally: http://127.0.0.1:8795/  (no-cache headers, so a rebuild
# shows up on reload). Re-run this script after editing content or code — pages are pre-rendered by tools/build.mjs.
# PORT=8796 ./serve.sh serves on another port.
set -e
cd "$(dirname "$0")"
PORT="${PORT:-8795}"
node tools/build.mjs --base / --site "http://127.0.0.1:$PORT/" --out dist
# Serve by absolute path (not cwd), so rebuilding dist/ while the server runs keeps working.
DIST="$PWD/dist" PORT="$PORT" exec python3 -c '
import http.server, os, functools
class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()
    def log_message(self, *a):
        pass
handler = functools.partial(NoCache, directory=os.environ["DIST"])
http.server.ThreadingHTTPServer(("127.0.0.1", int(os.environ["PORT"])), handler).serve_forever()
'
