#!/bin/sh
set -e

echo "🏫 Campus Trade Backend - Starting..."

# Run database migrations
echo "📦 Running database migrations..."
npx prisma migrate deploy --schema=prisma/schema.prisma

# Optionally seed if SEED_DATABASE is set
if [ "$SEED_DATABASE" = "true" ]; then
  echo "🌱 Seeding database..."
  npx prisma db seed --schema=prisma/schema.prisma
fi

echo "🚀 Starting server..."
exec node dist/index.js
