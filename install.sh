#!/bin/sh
set -eu

check_docker() {
    if command -v timeout >/dev/null 2>&1; then
        timeout 15 docker "$@"
    else
        docker "$@"
    fi
}

install_grimoire() {
    umask 077
    base_url=https://edwardzerov2.github.io/grimoire
    install_dir=${GRIMOIRE_INSTALL_DIR:-"${XDG_DATA_HOME:-$HOME/.local/share}/grimoire-server"}
    if ! command -v curl >/dev/null 2>&1; then
        printf '%s\n' 'Instale curl antes de continuar.' >&2
        return 1
    fi
    printf '%s\n' '[1/4] Verificando Docker e Compose...'
    if ! command -v docker >/dev/null 2>&1 || ! check_docker compose version >/dev/null 2>&1; then
        printf '%s\n' 'O instalador precisa do Docker com o plugin Docker Compose.' >&2
        return 1
    fi
    if ! check_docker info >/dev/null 2>&1; then
        printf '%s\n' 'Inicie o Docker e rode o instalador com um usuário que consiga acessar o daemon.' >&2
        return 1
    fi

    staging=$(mktemp -d)
    trap 'rm -rf -- "$staging"' EXIT
    trap 'exit 1' HUP INT TERM
    mkdir -p "$staging/server"
    printf '%s\n' '[2/4] Baixando arquivos do Grimoire...'
    for file in index.html manifest.webmanifest icon-192.png icon-512.png server/server.mjs Dockerfile compose.yaml; do
        printf '  %s\n' "$file"
        if ! curl -fsSL --proto '=https' --connect-timeout 10 --max-time 30 --retry 1 "$base_url/$file" -o "$staging/$file" ||
           ! test -s "$staging/$file"; then
            printf 'Falha ao baixar %s. Verifique a conexão e tente novamente.\n' "$file" >&2
            return 1
        fi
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
    if ! grep -q '^GRIMOIRE_BIND_ADDRESS=' .env; then
        printf '\nGRIMOIRE_BIND_ADDRESS=0.0.0.0\n' >> .env
    fi
    if ! grep -q '^GRIMOIRE_LAN=' .env; then
        printf '\nGRIMOIRE_LAN=1\n' >> .env
    fi
    printf '.env\n' > .dockerignore
    printf '%s\n' '[3/4] Construindo a imagem Docker. A primeira execução pode baixar o Node.js...'
    docker compose --progress plain --env-file .env build
    printf '%s\n' '[4/4] Iniciando o servidor e aguardando a verificação de saúde (até 120 s)...'
    if ! docker compose --env-file .env up -d --wait --wait-timeout 120; then
        printf '%s\n' 'O servidor não ficou pronto. Estado e logs recentes:' >&2
        check_docker compose --env-file .env ps >&2 || true
        check_docker compose --env-file .env logs --tail 40 grimoire >&2 || true
        return 1
    fi
    printf 'Grimoire instalado em %s\n' "$PWD"
    printf '%s\n' 'Abra http://IP-DO-HOST:10299 pela rede local. A senha está no arquivo .env.'
}
install_grimoire
