#!/bin/zsh
set -euo pipefail

commit='0ca68214bd62c9b5cb641ca34006cfd70ba94430'
expected_hash='3061a2dca3baba24aaf1ac459ca5c4787c1c96a24302cbd3cf6170996c82ad88'
user_library="${1:-$HOME/Music/Ableton/User Library}"
target="$user_library/Remote Scripts/AbletonOSC"

if [[ ! -d "$user_library" ]]; then
  echo "Ableton User Library not found: $user_library" >&2
  echo "Open Live once, or pass the actual User Library path as the first argument." >&2
  exit 1
fi
if [[ -e "$target" ]]; then
  echo "An AbletonOSC folder already exists; nothing was changed: $target" >&2
  exit 1
fi

stage="$(mktemp -d "${TMPDIR:-/tmp}/fly-producer-osc.XXXXXX")"
trap 'rm -rf "$stage"' EXIT
archive="$stage/AbletonOSC.zip"

/usr/bin/curl --fail --location --silent --show-error \
  "https://codeload.github.com/ideoforms/AbletonOSC/zip/$commit" \
  --output "$archive"
actual_hash="$(/usr/bin/shasum -a 256 "$archive" | /usr/bin/awk '{print $1}')"
if [[ "$actual_hash" != "$expected_hash" ]]; then
  echo "Download hash mismatch; nothing was installed." >&2
  exit 1
fi

/usr/bin/ditto -x -k "$archive" "$stage"
source_folder="$stage/AbletonOSC-$commit"
server_file="$source_folder/abletonosc/osc_server.py"
if [[ ! -f "$server_file" ]] || ! /usr/bin/grep -q '0\.0\.0\.0' "$server_file"; then
  echo "Expected AbletonOSC bind address was not found; review the pinned source." >&2
  exit 1
fi
/usr/bin/sed -i '' 's/0\.0\.0\.0/127.0.0.1/g' "$server_file"
/bin/mkdir -p "$(/usr/bin/dirname "$target")"
/usr/bin/ditto "$source_folder" "$target"

echo "Installed pinned AbletonOSC $commit at: $target"
echo "Fully restart Live, then select AbletonOSC under Settings > Link, Tempo & MIDI. Leave Input and Output at None."
