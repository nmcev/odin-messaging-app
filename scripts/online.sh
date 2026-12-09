#!/usr/bin/env bash
# Put TalkMate online from this laptop through a free Cloudflare quick tunnel.
# Anyone with the printed https:// link can use it (mobile data, any Wi-Fi, iPhone or Android).
#
#   npm run online
#
# Needs: cloudflared installed, MongoDB running, odin-messaging-api/.env filled in, and internet.
# Optional: PORT=3002 (local port the backend listens on)
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
API_DIR="${API_DIR:-$APP_DIR/../odin-messaging-api}"
PORT="${PORT:-3002}"
LOG_DIR="$(mktemp -d)"

if ! command -v cloudflared >/dev/null 2>&1; then
  cat <<'EOF'
cloudflared isn't installed. Install it once with:

  curl -L -o /tmp/cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
  sudo dpkg -i /tmp/cloudflared.deb

then run  npm run online  again.
EOF
  exit 1
fi

if ss -ltn "sport = :$PORT" 2>/dev/null | grep -q LISTEN; then
  echo "Port $PORT is already in use. Stop what's running there, or run: PORT=3005 npm run online"
  exit 1
fi

echo "==> Building the app (it will talk to the same address it's served from)"
# empty VITE_API_URL = requests go to the page's own address
(cd "$APP_DIR" && VITE_API_URL= npm run build)

echo "==> Starting the backend on port $PORT (serving the app too)"
(
  cd "$API_DIR"
  FRONTEND_DIST="$APP_DIR/dist" PORT="$PORT" exec node app.js
) > "$LOG_DIR/backend.log" 2>&1 &
API_PID=$!

TUNNEL_PID=""
cleanup() {
  echo
  echo "Stopping..."
  [ -n "$TUNNEL_PID" ] && kill "$TUNNEL_PID" 2>/dev/null || true
  kill "$API_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

sleep 3
if ! kill -0 "$API_PID" 2>/dev/null; then
  echo "The backend stopped. Is MongoDB running?  sudo systemctl start mongod"
  echo "--- backend log ---"; cat "$LOG_DIR/backend.log"
  exit 1
fi

echo "==> Opening the Cloudflare tunnel"
cloudflared tunnel --no-autoupdate --url "http://localhost:$PORT" > "$LOG_DIR/tunnel.log" 2>&1 &
TUNNEL_PID=$!

URL=""
for _ in $(seq 1 60); do
  URL="$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$LOG_DIR/tunnel.log" | head -n1 || true)"
  [ -n "$URL" ] && break
  if ! kill -0 "$TUNNEL_PID" 2>/dev/null; then break; fi
  sleep 1
done
if [ -z "$URL" ]; then
  echo "Couldn't open the tunnel. Is this laptop connected to the internet?"
  echo "--- tunnel log ---"; tail -20 "$LOG_DIR/tunnel.log"
  exit 1
fi

# a brand-new address can take a few seconds to start working
printf "==> Waiting for %s to come online" "$URL"
for _ in $(seq 1 30); do
  if [ "$(curl -s -o /dev/null -w '%{http_code}' "$URL/login" || true)" = "200" ]; then break; fi
  printf "."; sleep 2
done
echo

cat <<EOF

  ┌──────────────────────────────────────────────────────────┐
     TalkMate is online

     Share this link:   $URL
  └──────────────────────────────────────────────────────────┘

  Works on any internet connection. Keep this window open and the
  laptop awake; press Ctrl+C to stop. The link changes every time.
EOF

if command -v qrencode >/dev/null 2>&1; then
  qrencode -t ansiutf8 "$URL"
else
  echo "  (Tip: sudo apt install qrencode  to show a QR code here for phones)"
fi
echo

# show the backend's log live until Ctrl+C
tail -n 0 -f "$LOG_DIR/backend.log" &
TAIL_PID=$!
trap 'kill $TAIL_PID 2>/dev/null; cleanup' EXIT INT TERM
wait "$TUNNEL_PID"
echo "The tunnel stopped (internet connection lost?). Run  npm run online  again."
