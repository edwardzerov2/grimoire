FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node index.html manifest.webmanifest icon-192.png icon-512.png ./
COPY --chown=node:node server/server.mjs server/server.mjs
RUN mkdir -p /data && chown node:node /data
USER node
ENV HOST=0.0.0.0 PORT=8080 GRIMOIRE_DB=/data/grimoire.sqlite
EXPOSE 8080
CMD ["node","server/server.mjs"]
