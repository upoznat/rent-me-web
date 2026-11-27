#!/usr/bin/env bash
# Raspakuje najnoviji AI Studio ZIP u rentirajme-izgled i prebacuje sajt u rentirajme-web.
# src/api.ts se ne prepisuje. Verzija je git commit, ne folder 1.0 / 1.1.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
IZGLED="$ROOT/rentirajme-izgled"
WEB="$ROOT/rentirajme-web"
ULAZ="$IZGLED/ulaz"
OBRADJENO="$ULAZ/obradjeno"

if [[ ! -d "$IZGLED" || ! -d "$WEB" ]]; then
  echo "Očekujem foldere rentirajme-izgled i rentirajme-web u $ROOT" >&2
  exit 1
fi

mkdir -p "$ULAZ" "$OBRADJENO"

newest_zip() {
  local newest="" newest_time=0 path time
  shopt -s nullglob
  for path in "$IZGLED"/*.zip "$ULAZ"/*.zip; do
    [[ -f "$path" ]] || continue
    time=$(stat -f %m "$path")
    if (( time > newest_time )); then
      newest_time=$time
      newest=$path
    fi
  done
  shopt -u nullglob
  printf '%s' "$newest"
}

ensure_design_gitignore() {
  local ignore="$IZGLED/.gitignore"
  touch "$ignore"
  grep -qx 'ulaz/' "$ignore" || printf '\nulaz/\n' >> "$ignore"
  grep -qx '*.zip' "$ignore" || printf '*.zip\n' >> "$ignore"
}

unpack_zip() {
  local zip="$1"
  local tmp src base
  local held
  held="$(mktemp -d)/$(basename "$zip")"
  mv "$zip" "$held"
  zip="$held"
  tmp="$(mktemp -d)"
  unzip -q "$zip" -d "$tmp"
  src="$tmp"
  local entries=()
  shopt -s dotglob nullglob
  entries=("$tmp"/*)
  shopt -u dotglob nullglob
  if [[ ${#entries[@]} -eq 1 && -d "${entries[0]}" ]]; then
    src="${entries[0]}"
  fi
  rsync -a --delete \
    --exclude '.git/' \
    --exclude 'ulaz/' \
    "$src"/ "$IZGLED"/
  rm -rf "$tmp"
  base="$(basename "$zip")"
  mv "$zip" "$OBRADJENO/$(date +%Y%m%d-%H%M%S)-$base"
  echo "Raspakovan $base"
}

write_web_package() {
  python3 - "$IZGLED/package.json" "$WEB/package.json" <<'PY'
import json, sys
src, dest = sys.argv[1], sys.argv[2]
with open(src) as handle:
    pkg = json.load(handle)
drop = {"@google/genai", "dotenv", "express", "@types/express", "tsx", "esbuild"}
for section in ("dependencies", "devDependencies"):
    deps = pkg.get(section) or {}
    pkg[section] = {name: version for name, version in deps.items() if name not in drop}
pkg["name"] = "rentirajme-web"
pkg["scripts"] = {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "tsc --noEmit",
}
with open(dest, "w") as handle:
    json.dump(pkg, handle, indent=2)
    handle.write("\n")
PY
}

copy_site() {
  mkdir -p "$WEB/src"
  rsync -a --delete \
    --exclude '/api.ts' \
    "$IZGLED/src/" "$WEB/src/"
  cp "$IZGLED/index.html" "$WEB/index.html"
  cp "$IZGLED/vite.config.ts" "$WEB/vite.config.ts"
  cp "$IZGLED/tsconfig.json" "$WEB/tsconfig.json"
  write_web_package
  if [[ ! -f "$WEB/src/api.ts" ]]; then
    echo "Nema src/api.ts. Vrati fajl pre sledećeg prenosa." >&2
    exit 1
  fi
  rm -f "$WEB/server.ts" "$WEB/metadata.json" "$WEB/bun.lock" "$WEB/.env.example"
}

commit_repo() {
  local repo="$1" message="$2"
  git -C "$repo" init -q
  git -C "$repo" add -A
  if git -C "$repo" diff --cached --quiet; then
    echo "Nema izmene za commit u $(basename "$repo")"
    return
  fi
  git -C "$repo" commit -q -m "$message"
  echo "Commit u $(basename "$repo"): $message"
}

ZIP="$(newest_zip)"
MESSAGE="Izgled iz AI Studija"
if [[ -n "$ZIP" ]]; then
  MESSAGE="Izgled iz $(basename "$ZIP")"
  unpack_zip "$ZIP"
fi
ensure_design_gitignore
copy_site
commit_repo "$IZGLED" "$MESSAGE"
commit_repo "$WEB" "Sajt usklađen: $MESSAGE"
echo "Gotovo. U rentirajme-web pokreni: npm install && npm run dev"
