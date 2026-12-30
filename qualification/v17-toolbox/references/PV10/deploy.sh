#!/usr/bin/env bash
# Usage: HEALTH_CMD=<command> deploy.sh <build folder> <site root>
set -euo pipefail
stop() { echo "deploy stopped: $1" >&2; exit 1; }

[ $# -eq 2 ] || stop "usage: HEALTH_CMD=<command> deploy.sh <build folder> <site root>"
[ -d "$1" ] || stop "no such build folder: $1"
[ -n "${HEALTH_CMD:-}" ] || stop "HEALTH_CMD is not set"
build=$1
mkdir -p "$2/releases"
root=$(cd "$2" && pwd)

exec 9< "$root/releases"
flock -n 9 || stop "another deploy is running"

id=$(date +%Y%m%d%H%M%S%N)
new=$root/releases/$id
live=0
clean() { if [ "$live" = 0 ]; then rm -rf "$new" "$root/.current.$id"; fi; }
trap clean EXIT
trap 'exit 1' INT TERM HUP

cp -R "$build" "$new"
$HEALTH_CMD "$new" 9<&- || stop "the new release is not healthy"
ln -s "$new" "$root/.current.$id"
mv -T "$root/.current.$id" "$root/current"
live=1

# Names start with the date, so they sort by age.
mapfile -t all < <(find "$root/releases" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | LC_ALL=C sort -r)
for old in "${all[@]:3}"; do rm -rf "$root/releases/$old"; done
echo "deployed $id"
