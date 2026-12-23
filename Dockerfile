# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN chmod +x deploy/portal-entrypoint.sh

EXPOSE 4321

# O build do portal acontece no start, depois que o CMS responde.
# Assim a imagem não depende de um CMS acessível durante o `docker build`.
ENTRYPOINT ["sh", "deploy/portal-entrypoint.sh"]
