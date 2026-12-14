#!/usr/bin/env bash
# =============================================================================
# BelieveLedger — Automated Encrypted Database Backup Script
#
# Dumps PostgreSQL database, compresses with gzip, and encrypts with AES-256-CBC.
# Rotates backups older than RETENTION_DAYS.
# =============================================================================
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_NAME="believeledger_db_${TIMESTAMP}.sql.gz.enc"
# -k trên command line lộ khóa qua `ps`; luôn truyền qua env cho openssl
ENCRYPTION_KEY="${BACKUP_ENCRYPTION_KEY:-${POSTGRES_PASSWORD:?Đặt BACKUP_ENCRYPTION_KEY hoặc POSTGRES_PASSWORD}}"
export ENCRYPTION_KEY

mkdir -p "${BACKUP_DIR}"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Starting encrypted database backup..."

# Dump, gzip, encrypt with openssl AES-256
pg_dump -h "${PGHOST:-db}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB:-believeledger_prod}" \
  | gzip -9 \
  | openssl enc -aes-256-cbc -salt -pbkdf2 -iter 100000 -pass env:ENCRYPTION_KEY \
  > "${BACKUP_DIR}/${BACKUP_NAME}"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Backup successfully created: ${BACKUP_DIR}/${BACKUP_NAME}"

# Cleanup backups older than RETENTION_DAYS
find "${BACKUP_DIR}" -type f -name "believeledger_db_*.sql.gz.enc" -mtime +"${RETENTION_DAYS}" -exec rm -f {} \;
echo "[$(date '+%Y-%m-%d %H:%M:%S')] Cleaned up backups older than ${RETENTION_DAYS} days."
