#!/usr/bin/env bash
# Usage: PGHOST=... PGUSER=postgres ./supabase/tests/run.sh   (creates and drops a throwaway database)
set -euo pipefail
cd "$(dirname "$0")/.."
DB=lumi_test_$$
createdb "$DB"; trap 'dropdb "$DB"' EXIT
for f in tests/stubs.sql migrations/*.sql seed.sql tests/security.sql; do
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f" -o /dev/null
done
echo "All database tests passed."
