# Grimoire self-hosted — v0.3 (experimental)

The exact same mobile-first web interface runs on GitHub Pages (local demo mode) and on the personal server (synchronized mode). The server uses built-in Node.js 24 HTTP and SQLite, without npm production dependencies. The Android and Linux projects are thin clients of the same HTTPS endpoint, not independent implementations.

## ARM64 homelab (Debian/Android Droidspaces)

Copy or clone the repository on the host, with Docker Compose available. The image uses the standard Node.js 24 Debian slim base; on an ARM64 host Docker selects ARM64 automatically. No privileged container or Docker socket is required.

```sh
cp .env.example .env
# Edit .env: choose a unique 16+ character password (openssl rand -hex 24).
# For a real remote connection use the exact HTTPS origin, no trailing slash.
docker compose up -d --build
docker compose logs -f grimoire
```

Default port mapping: `127.0.0.1:10201 → container:8080`. For local tests, use `GRIMOIRE_ORIGIN=http://127.0.0.1:10201`. For access from Android/Linux, configure the tunnel/reverse proxy to the loopback origin and set `GRIMOIRE_ORIGIN=https://grimoire.example.com` to the actual external HTTPS origin. The server intentionally refuses plain HTTP origins except loopback. Do not expose the container port directly to the public internet. If Cloudflare Access is used in addition to the application login, confirm its compatibility with the Android WebView login flow.

Data is kept in a named Docker volume `grimoire-data`. Preserve it when recreating containers. Back up SQLite using a consistent snapshot or stop the service first before copying the database and its sidecars. Never commit the volume, exports or .env. Restarting the process invalidates login sessions but keeps the database. It is a single-user prototype; not a hardened multi-tenant service.

## Instalação via curl no celular

No Debian do Droidspaces, com Docker Compose disponível:

```sh
curl -fsSL https://edwardzerov2.github.io/grimoire/install.sh | sh
```

A instalação usa `~/.local/share/grimoire-server` por padrão, cria uma senha em `.env` e publica em `0.0.0.0:10299`. No navegador do celular, use `http://IP-DO-HOST:10299` em uma rede local confiável. O modo LAN aceita origens HTTP em endereços IPv4 privados que correspondem ao host solicitado. Para limitar ao próprio host, configure `GRIMOIRE_BIND_ADDRESS=127.0.0.1` e `GRIMOIRE_LAN=0` no `.env`. Para o Cloudflare Tunnel, aponte o serviço para `http://127.0.0.1:10299` no ambiente em que o Docker roda. Coloque a URL HTTPS pública exata em `GRIMOIRE_ORIGIN` no `.env` e rode novamente o instalador para aplicar. Reinstalar preserva o `.env` e o volume SQLite.

## Without Docker (local development)

```sh
GRIMOIRE_PASSWORD='a-unique-long-test-password' \
GRIMOIRE_ORIGIN=http://127.0.0.1:8080 node server/server.mjs
```

Open http://127.0.0.1:8080. The default database is `data/grimoire.sqlite`. Node 24 is required.

## Android

**Fastest test:** install the static Pages PWA from Chrome/Helium-compatible mobile browser where supported; the demo stores data locally. For the self-hosted version, open the HTTPS origin and sign in. The hosted client keeps a local state cache, but cannot be opened offline from a fresh session.

**APK prototype:** `clients/android` is a Java Android WebView app, requiring JDK 17, Android SDK 35 and Gradle 8.9. It asks for the server HTTPS URL, restricts top-level navigation to that server, and uses its login. No Android file access, native JavaScript bridge or cleartext traffic is enabled. The native shell does not yet implement file-export downloads; export from the web browser instead.

```sh
gradle -p clients/android assembleDebug
# clients/android/app/build/outputs/apk/debug/app-debug.apk
```

The CI workflow builds a debug APK artifact when available. It is a development APK, not a signed production release.

## Linux

The prototype is a Chromium app-mode desktop client with its own browser profile. It works with a compatible installed browser (Chromium, Helium, Chrome or Brave) and Python 3. No bundled browser or Electron dependency.

```sh
sh clients/linux/install.sh
~/.local/bin/grimoire https://grimoire.example.com
```

Choose a different compatible browser using `GRIMOIRE_BROWSER` (executable path/name). The entry appears as Grimoire in the desktop application menu. The URL preference is saved under XDG config; the dedicated browser profile is under XDG data. Pass another URL to change the server. This is a desktop wrapper, not a native GTK UI or packaged AppImage.

## Sync behavior

* GitHub Pages: localStorage, installable offline shell, no network backend.
* Hosted: password login with HTTP-only session cookie, same-origin API and SQLite.
* Each write is conditional on the last observed revision. Concurrent writes never silently overwrite one another. On conflict, export local data and choose "Usar servidor" to load the latest version; automatic merge is not implemented.
* A local cache retains pending edits during a connection interruption; refresh/sync on reconnect. Theme remains device-local. To transfer an existing Pages demo to the server, export its JSON, sign in through a browser, and choose **Histórico → Importar**. Restore replaces missions, completion records and theme after confirmation. The server syncs the restored missions and records, and the theme remains device-local.
* Existing prototype scoring is illustrative; official rules in DESIGN.md/ARCHITECTURE.md remain the source of truth. The server validates the shape of the state, but does not independently calculate quest rewards, rank promotions, or prevent a trusted single user from modifying values. This is not final game logic.
* The server does not store or transmit any data to GitHub. GitHub Pages is for fictional/demo data only: projects on the same github.io origin share the browser storage boundary. Do not use sensitive records on a shared device: local cached data can remain after logout.

## Testing

```sh
node --test tests/rules.test.mjs tests/server.test.mjs
node tests/web-prototype-smoke.cjs
# With Playwright and its Chromium installed:
node --test tests/browser.test.mjs
```

Server tests cover authentication, rejected writes, SQLite persistence, concurrent writes, logout and restart. Browser tests exercise 320, 360, 390, 768 and 1280 CSS-pixel viewports, bottom navigation, mission persistence, rank radar, achievements and themes. The workflow also builds the Android debug APK and a Linux ARM64 container image (not pushed to any registry).
