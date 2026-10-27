#!/bin/sh
# Apply pending migrations (never `migrate dev` in a container), then start Next.js.
set -e

echo "Applying database migrations..."
cd /opt/migrate
node node_modules/prisma/build/index.js migrate deploy

cd /app
echo "Starting server on port ${PORT:-3000}"
exec node server.js
