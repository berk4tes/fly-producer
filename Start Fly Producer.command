#!/bin/zsh
set -euo pipefail

root="${0:A:h}"
cd "$root"

if ! command -v node >/dev/null 2>&1; then
  echo 'Node.js 22.12 or newer is required. Install the Apple Silicon macOS package from https://nodejs.org/' >&2
  exit 1
fi
node -e "const [a,b,c]=process.versions.node.split('.').map(Number);if(a<22||(a===22&&(b<12||(b===12&&c<0)))){console.error('Node.js 22.12 or newer is required; found '+process.version);process.exit(1)}"

node src/server.js &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT INT TERM

url="http://127.0.0.1:${FLY_PORT:-4318}"
for _ in {1..50}; do
  if /usr/bin/curl --fail --silent "$url/api/info" >/dev/null 2>&1; then
    /usr/bin/open "$url"
    wait "$server_pid"
    exit $?
  fi
  if ! kill -0 "$server_pid" 2>/dev/null; then
    wait "$server_pid"
    exit $?
  fi
  sleep .1
done

echo "Fly Producer did not become ready at $url" >&2
exit 1
