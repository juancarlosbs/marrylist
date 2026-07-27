#!/bin/sh
set -e
if [ -n "$SUPABASE_DB_URL" ]; then
  npx supabase db push --db-url "$SUPABASE_DB_URL" --yes --debug
fi
npx next build
