# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
ARG PAYLOAD_SECRET=build-only-secret-nao-usar-em-runtime
ARG PUBLIC_URL=http://127.0.0.1:3000
ARG PORTAL_URL=http://127.0.0.1:8080
ENV PAYLOAD_SECRET=$PAYLOAD_SECRET
ENV PUBLIC_URL=$PUBLIC_URL
ENV PORTAL_URL=$PORTAL_URL
ENV PAYLOAD_PUSH=false
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PAYLOAD_PUSH=false

COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.mjs ./next.config.mjs
COPY --from=builder /app/payload.config.ts ./payload.config.ts
COPY --from=builder /app/payload-types.ts ./payload-types.ts
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/collections ./collections
COPY --from=builder /app/lib ./lib
COPY --from=builder /app/components ./components
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/migrations ./migrations

RUN mkdir -p /app/midia

EXPOSE 3000

# Migrações -> seed idempotente -> servidor.
# `next start` é obrigatório: `next dev` não deve rodar em homologação.
CMD ["sh", "-c", "npm run migrar && npm run semear && npm run start -- -H 0.0.0.0 -p 3000"]
