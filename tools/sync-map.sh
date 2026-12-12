#!/bin/sh
# Copy the latest map JSON from the project files into the repo (map edits happen in the project folder).
set -e
SRC=${1:-/mnt/project-files/assets/overworld-map.json}
cp "$SRC" "$(dirname "$0")/../src/map/overworld-map.json" && echo "copied $SRC"
