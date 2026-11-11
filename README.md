# WeCare Gym CRM

Run a gym from one dashboard: members and memberships, staff, attendance, finance, and role-based access for front-desk staff.

Next.js 16 (App Router) · TypeScript · Prisma 7 + PostgreSQL · Auth.js v5 · shadcn/ui · bun · Docker.

Project rules live in [`CLAUDE.md`](CLAUDE.md), architecture in [`plan.md`](plan.md), progress in [`task.md`](task.md).

## Local development

Requirements: bun 1.3+, Node 24 (20.9+ works), Docker.

```bash
cp .env.example .env          # then fill in the values (see below)
bun install                   # also generates the Prisma client
docker compose up -d db       # Postgres on localhost:5441
bunx prisma migrate deploy    # create the tables
bunx prisma db seed           # admin user, plans, expense categories
bun run db:seed-demo          # optional: demo members, staff, attendance, finance
bun dev                       # http://localhost:3000
```

`.env` values:

| Variable | Notes |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` | Used by Docker Compose |
| `DATABASE_URL` | `postgresql://USER:PASSWORD@localhost:5441/DB?schema=public` for `bun dev` |
| `AUTH_SECRET` | `openssl rand -base64 33` |
| `AUTH_URL` | `http://localhost:3000` locally, your HTTPS URL in production |
| `AUTH_TRUST_HOST` | `true` (the app runs behind a proxy in production) |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | First admin, created by `prisma db seed` |
| `UPLOAD_DIR` | Where member and staff photos are stored (default `./storage/uploads`) |
| `APP_PORT` | Host port for the app container (default `3010`) |

Checks to run before committing: `bun run lint`, `bun run typecheck`, `bun run build`.

## Run the full stack in Docker

```bash
docker compose up --build     # app on http://localhost:3010, Postgres on 5441
```

The image is multi-stage (bun install, `next build` standalone, slim Node runner), runs as a non-root user, applies `prisma migrate deploy` on start, and reports health at `/api/health` (used by the Docker `HEALTHCHECK`). Photos are stored in the `uploads` volume.

## Deployment

Pushes to `main` run **CI** (lint, typecheck, `prisma validate`, build). When CI passes, **Deploy** builds the image, pushes it to `ghcr.io/kunalbrahma/wecare-gym-crm` tagged with the commit SHA and `latest`, then (once enabled) SSHes into the server, runs `docker compose -f docker-compose.prod.yml up -d` with that tag, and fails the job if `/api/health` does not return 200.

### One-time setup

1. **Allow the workflow to push images.** Repository → Settings → Actions → General → Workflow permissions → *Read and write*, or:
   ```bash
   gh api -X PUT repos/kunalBrahma/wecare-gym-crm/actions/permissions/workflow \
     -f default_workflow_permissions=write -F can_approve_pull_request_reviews=false
   ```
2. **Prepare the server** (Docker + Compose installed):
   ```bash
   mkdir -p /var/www/wecaregymcrm && cd /var/www/wecaregymcrm
   # copy docker-compose.prod.yml here, then create .env with real values:
   #   POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB, AUTH_SECRET,
   #   AUTH_URL=https://progyms.co.in, APP_PORT, BACKUP_DIR, BACKUP_KEEP_DAYS
   ```
   Point DNS for `progyms.co.in` (an `A` record, plus `www` if you want it) at the server, then put a reverse proxy in front of `127.0.0.1:$APP_PORT` for HTTPS. The proxy must pass the original `Host` header, or server actions are rejected as cross-origin. Caddy (gets the certificate itself):
   ```
   progyms.co.in {
       reverse_proxy 127.0.0.1:3010
   }
   www.progyms.co.in {
       redir https://progyms.co.in{uri} permanent
   }
   ```
   nginx (certificate from `certbot --nginx -d progyms.co.in -d www.progyms.co.in`):
   ```nginx
   server {
       server_name progyms.co.in;
       client_max_body_size 5m;            # photo uploads
       location / {
           proxy_pass http://127.0.0.1:3010;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       }
   }
   ```
   Use your `APP_PORT` in place of `3010`. The first start creates the tables; then run the seed once to create the admin (or create it from a local machine against the server database).
3. **Add GitHub secrets** (Settings → Secrets and variables → Actions), in a `production` environment:
   `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY` (private key for that user), `DEPLOY_PORT` (optional, default 22), `DEPLOY_PATH` (`/var/www/wecaregymcrm`). The deploy job pulls the image with its own short-lived `GITHUB_TOKEN`, so no registry token is stored.
4. **Turn deploys on:** add the repository variable `DEPLOY_ENABLED=true`. Until then the workflow builds and pushes the image but skips the SSH step.
5. **Protect `main`** if you want CI to gate merges (Settings → Branches → require the `CI / check` status).

### Rollback

Every image is tagged with its commit SHA, and the deploy job appends each deployed SHA to `.deployed-tags` on the server. To roll back:

```bash
cd /var/www/wecaregymcrm
tail -n 5 .deployed-tags                     # pick the previous good SHA
IMAGE_TAG=<sha> docker compose -f docker-compose.prod.yml up -d
curl -fsS http://127.0.0.1:$APP_PORT/api/health
```

Migrations only move forward. If the release you are rolling back from added a migration, check that the older code still works with the newer schema (adding tables and columns usually does), or restore a backup taken before the deploy.

### Backups

The `backup` service in `docker-compose.prod.yml` writes a `pg_dump` and a tarball of the uploads to `BACKUP_DIR` every 24 hours and deletes files older than `BACKUP_KEEP_DAYS`. Copy that folder off the server (rsync, or rclone to object storage); a backup that lives only on the same disk does not protect against losing the server.

Restore:

```bash
docker compose -f docker-compose.prod.yml stop app
docker compose -f docker-compose.prod.yml exec -T db \
  pg_restore --clean --if-exists -U "$POSTGRES_USER" -d "$POSTGRES_DB" < backups/db-YYYYMMDD-HHMMSS.dump
docker compose -f docker-compose.prod.yml run --rm -v "$PWD/backups:/b" --entrypoint sh app \
  -c 'tar -xzf /b/uploads-YYYYMMDD-HHMMSS.tar.gz -C /app/storage/uploads'
docker compose -f docker-compose.prod.yml start app
```
