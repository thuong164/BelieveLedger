#!/usr/bin/env bash
# =============================================================================
# BelieveLedger — Database Restore from Encrypted Backup Script
#
# Decrypts AES-256-CBC backup and restores into PostgreSQL.
# Usage: ./restore_db.sh /backups/believeledger_db_YYYYMMDD_HHMMSS.sql.gz.enc
# =============================================================================
set -euo pipefail

if [ -z "${1:-}" ]; then
  echo "Usage: $0 <path_to_encrypted_backup_file>" >&2
  exit 1
fi

BACKUP_FILE="$1"
# -k trên command line lộ khóa qua `ps`; luôn truyền qua env cho openssl
ENCRYPTION_KEY="${BACKUP_ENCRYPTION_KEY:-${POSTGRES_PASSWORD:?Đặt BACKUP_ENCRYPTION_KEY hoặc POSTGRES_PASSWORD}}"
export ENCRYPTION_KEY

if [ ! -f "${BACKUP_FILE}" ]; then
  echo "Error: Backup file '${BACKUP_FILE}' not found!" >&2
  exit 1
fi

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Starting database restore from ${BACKUP_FILE}..."

openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 -pass env:ENCRYPTION_KEY -in "${BACKUP_FILE}" \
  | gunzip \
  | psql -h "${PGHOST:-db}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB:-believeledger_prod}"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Database successfully restored!"
