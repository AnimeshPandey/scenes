#!/bin/sh
# Builds download/scenes-<host>.zip for Wallpaper Engine and Lively from the site files.
set -e
cd "$(dirname "$0")/.."
rm -rf build && mkdir -p download
for host in wallpaper-engine lively; do
  d="build/$host"; mkdir -p "$d"
  cp -R assets LICENSE ART-LICENSE "$d/"
  sed 's/<html lang="en">/<html lang="en" data-wallpaper>/' index.html > "$d/index.html"
  cp wallpaper/$host/* "$d/"
  [ -f wallpaper/preview.jpg ] && cp wallpaper/preview.jpg "$d/"
  rm -f "download/scenes-$host.zip"; (cd "$d" && zip -qr "../../download/scenes-$host.zip" .)
done
rm -rf build
ls -la download
