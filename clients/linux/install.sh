#!/bin/sh
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
bin="${HOME}/.local/bin"
data="${XDG_DATA_HOME:-$HOME/.local/share}"
mkdir -p "$bin" "$data/applications" "$data/icons/hicolor/192x192/apps"
install -m 755 "$here/grimoire.py" "$bin/grimoire"
install -m 644 "$here/../../icon-192.png" "$data/icons/hicolor/192x192/apps/grimoire.png"
# Desktop file quoting: reject path characters that would require special escaping.
case "$bin" in *\"*|*\\*|*\$*|*\`*|*%*) echo "Unsupported path for desktop entry"; exit 1;; esac
cat > "$data/applications/grimoire.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=Grimoire
Comment=Guia de rotina
Exec="$bin/grimoire"
Icon=grimoire
Terminal=false
Categories=Utility;
StartupNotify=true
DESKTOP
echo "Grimoire instalado. Execute $bin/grimoire https://seu-servidor ou abra pelo menu."
