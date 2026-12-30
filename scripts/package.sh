#!/bin/sh
# Builds download/scenes-<host>.zip for Wallpaper Engine and Lively from the live site files.
# Excludes staged assets/3d/ packs so desktop wallpaper downloads stay fast and lightweight.
set -e
cd "$(dirname "$0")/.."
rm -rf build && mkdir -p download
for host in wallpaper-engine lively; do
  d="build/$host"; mkdir -p "$d/assets"
  for item in assets/*; do
    [ "$(basename "$item")" = "3d" ] && continue
    cp -R "$item" "$d/assets/"
  done
  rm -f "$d/assets/icons/icon-512.png" "$d/assets/icons/icon-192.png" "$d/assets/icons/apple-touch-icon.png"
  cp LICENSE ART-LICENSE "$d/"
  sed 's/<html lang="en">/<html lang="en" data-wallpaper>/' index.html > "$d/index.html"
  cp wallpaper/$host/* "$d/"
  [ -f wallpaper/preview.jpg ] && cp wallpaper/preview.jpg "$d/"
  rm -f "download/scenes-$host.zip"; (cd "$d" && zip -qr "../../download/scenes-$host.zip" .)
done
rm -rf build
ls -la download
