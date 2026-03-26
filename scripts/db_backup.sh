#!/bin/bash

# Thêm quyền thực thi: chmod +x scripts/db_backup.sh
# Cài đặt Cron: 0 3 * * * /path/to/SAMS/scripts/db_backup.sh

BACKUP_DIR="./backups"
DATE=$(date +"%Y%m%d_%H%M%S")
ARCHIVE_NAME="sams_backup_$DATE.tar.gz"

mkdir -p $BACKUP_DIR/tmp

echo "[1/4] Dumping PostgreSQL..."
# Thay đổi credentials khớp với file .env production
docker exec sams-postgres pg_dump -U admin -d sams_db -F c -f /tmp/pg_dump.backup
docker cp sams-postgres:/tmp/pg_dump.backup $BACKUP_DIR/tmp/
docker exec sams-postgres rm /tmp/pg_dump.backup

echo "[2/4] Dumping MongoDB..."
docker exec sams-mongo mongodump --uri="mongodb://admin:bjf1KyAac5CndzLjtxEZ7A@localhost:27017/sams_logs?authSource=admin" --archive=/tmp/mongo_dump.archive
docker cp sams-mongo:/tmp/mongo_dump.archive $BACKUP_DIR/tmp/
docker exec sams-mongo rm /tmp/mongo_dump.archive

echo "[3/4] Compressing..."
tar -czvf $BACKUP_DIR/$ARCHIVE_NAME -C $BACKUP_DIR/tmp .

echo "[4/4] Cleaning up..."
rm -rf $BACKUP_DIR/tmp
find $BACKUP_DIR -type f -name "sams_backup_*.tar.gz" -mtime +7 -exec rm {} \;

echo "✅ Backup completed successfully: $BACKUP_DIR/$ARCHIVE_NAME"
