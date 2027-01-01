#!/bin/sh
set -eu

install_grimoire() {
    umask 077
    base_url=https://edwardzerov2.github.io/grimoire
    install_dir=${GRIMOIRE_INSTALL_DIR:-"${XDG_DATA_HOME:-$HOME/.local/share}/grimoire-server"}
    if ! command -v curl >/dev/null 2>&1; then
        printf '%s\n' 'Instale curl antes de continuar.' >&2
        return 1
    fi
    if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
        printf '%s\n' 'O instalador precisa do Docker com o plugin Docker Compose.' >&2
        return 1
    fi
    if ! docker info >/dev/null 2>&1; then
        printf '%s\n' 'Inicie o Docker e rode o instalador com um usuário que consiga acessar o daemon.' >&2
        return 1
    fi

    staging=$(mktemp -d)
    trap 'rm -rf -- "$staging"' EXIT
    trap 'exit 1' HUP INT TERM
    mkdir -p "$staging/server"
    for file in index.html manifest.webmanifest icon-192.png icon-512.png server/server.mjs Dockerfile compose.yaml; do
        curl -fsSL --proto '=https' --retry 2 "$base_url/$file" -o "$staging/$file"
        test -s "$staging/$file"
    done

    mkdir -p "$install_dir/server"
    for file in index.html manifest.webmanifest icon-192.png icon-512.png server/server.mjs Dockerfile compose.yaml; do
        install -m 600 "$staging/$file" "$install_dir/$file"
    done
    cd "$install_dir"
    if [ ! -e .env ]; then
        password=$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')
        test "${#password}" -eq 48
        (
            set -C
            printf 'GRIMOIRE_PASSWORD=%s\nGRIMOIRE_ORIGIN=http://127.0.0.1:10299\nGRIMOIRE_PORT=10299\n' "$password" > .env
        )
    fi
    printf '.env\n' > .dockerignore
    docker compose --env-file .env up -d --build --wait --wait-timeout 120
    printf 'Grimoire instalado em %s\n' "$PWD"
    printf '%s\n' 'A instalação nova usa http://127.0.0.1:10299. A senha está no arquivo .env.'
}
install_grimoire
