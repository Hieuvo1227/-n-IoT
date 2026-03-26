#!/bin/bash
# ==============================================================================
# SAMS Database Disaster Recovery Script
# Automates pg_dump and mongodump, compresses them, and cleans up old backups.
# ==============================================================================

BACKUP_DIR="/var/backups/sams"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")

# PostgreSQL Config
PG_USER="postgres"
PG_DB="sams_db"
export PGPASSWORD=${PGPASSWORD:-"your_pg_password_here"}

# MongoDB Config
MONGO_DB="sams_logs"
MONGO_URI=${MONGO_URI:-"mongodb://localhost:27017"}

# Retention Policy
RETENTION_DAYS=7

mkdir -p "$BACKUP_DIR"
cd "$BACKUP_DIR" || exit 1

echo "[$(date)] Bắt đầu sao lưu hệ thống SAMS..."

# 1. PostgreSQL Backup
echo "[$(date)] Đang sao lưu PostgreSQL..."
pg_dump -h localhost -U $PG_USER -d $PG_DB -F c -f "pg_backup_$TIMESTAMP.dump"

# 2. MongoDB Backup
echo "[$(date)] Đang sao lưu MongoDB..."
mongodump --uri "$MONGO_URI" --db $MONGO_DB --out "mongo_backup_$TIMESTAMP"

# 3. Nén toàn bộ
echo "[$(date)] Đang nén thành file tar.gz..."
tar -czvf "sams_backup_$TIMESTAMP.tar.gz" "pg_backup_$TIMESTAMP.dump" "mongo_backup_$TIMESTAMP"

# 4. Xóa file tạm
echo "[$(date)] Dọn dẹp tệp tin tạm..."
rm -f "pg_backup_$TIMESTAMP.dump"
rm -rf "mongo_backup_$TIMESTAMP"

# 5. Dọn dẹp backup cũ
echo "[$(date)] Dọn dẹp các bản sao lưu cũ hơn $RETENTION_DAYS ngày..."
find "$BACKUP_DIR" -type f -name "sams_backup_*.tar.gz" -mtime +$RETENTION_DAYS -exec rm -f {} \;

echo "[$(date)] Hoàn tất quá trình sao lưu."
