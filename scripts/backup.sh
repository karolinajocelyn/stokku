#!/usr/bin/env bash
# Backup kedua database. Jalankan: bash scripts/backup.sh
set -e
cd "$(dirname "$0")/.."
mkdir -p backups
STAMP=$(date +%F_%H%M)
for DB in auth_db inventory_db; do
  docker compose exec -T db pg_dump -U postgres "$DB" > "backups/${DB}_${STAMP}.sql"
done
find backups -name '*.sql' -mtime +7 -delete   # simpan 7 hari terakhir saja
echo "Backup selesai: backups/*_${STAMP}.sql"
