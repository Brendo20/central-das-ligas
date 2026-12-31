# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN chmod +x deploy/portal-entrypoint.sh && npm run build

EXPOSE 4321

# Portal em SSR (adapter Node standalone): renderiza as páginas consultando o
# CMS a cada requisição. As variáveis de ambiente são lidas em runtime.
ENV HOST=0.0.0.0
ENV PORT=4321
ENTRYPOINT ["sh", "deploy/portal-entrypoint.sh"]
