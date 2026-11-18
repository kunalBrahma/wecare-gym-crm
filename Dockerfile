# syntax=docker/dockerfile:1.7
#
# Production image: Next.js standalone output on node:24-slim, running as a
# non-root user. The entrypoint applies Prisma migrations, then starts the server.
#
# Bun does the installing; Node runs `next build` and the Prisma CLI (their
# bins use `#!/usr/bin/env node`, and the oven/bun image has no Node).

ARG NODE_VERSION=24
ARG BUN_VERSION=1.3.4

FROM oven/bun:${BUN_VERSION}-slim AS bun

# ---- deps: install packages and generate the Prisma client -----------------
FROM node:${NODE_VERSION}-slim AS deps
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app
COPY package.json bun.lock prisma.config.ts ./
COPY prisma ./prisma
# prisma.config.ts reads DATABASE_URL; generate does not connect, so a placeholder is enough.
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --frozen-lockfile

# ---- builder: next build (standalone) --------------------------------------
FROM node:${NODE_VERSION}-slim AS builder
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
COPY --from=deps /app/src/generated ./src/generated
ENV NEXT_TELEMETRY_DISABLED=1 \
    DATABASE_URL=postgresql://build:build@localhost:5432/build
RUN bun run build

# ---- migrate: just the Prisma CLI, pinned to the app's versions ------------
FROM node:${NODE_VERSION}-slim AS migrate
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /opt/migrate
COPY package.json /tmp/app-package.json
RUN node -e 'const p=require("/tmp/app-package.json");const v=(n)=>p.dependencies?.[n]??p.devDependencies?.[n];require("fs").writeFileSync("package.json",JSON.stringify({private:true,dependencies:{prisma:v("prisma"),dotenv:v("dotenv")}}))' \
 && bun install --production \
 && rm /tmp/app-package.json
COPY prisma.config.ts ./
COPY prisma/schema.prisma ./prisma/schema.prisma
COPY prisma/migrations ./prisma/migrations

# ---- runner -----------------------------------------------------------------
FROM node:${NODE_VERSION}-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    UPLOAD_DIR=/app/storage/uploads

# openssl: the Prisma migration engine links against libssl.
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs --no-create-home nextjs \
 && mkdir -p /app/storage/uploads \
 && chown -R nextjs:nodejs /app/storage

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=migrate --chown=nextjs:nodejs /opt/migrate /opt/migrate
COPY --chmod=755 docker/entrypoint.sh /entrypoint.sh

USER nextjs
EXPOSE 3000
VOLUME ["/app/storage/uploads"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/entrypoint.sh"]
