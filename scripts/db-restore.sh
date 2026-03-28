#!/bin/bash
# ==============================================================================
# SAMS - Database Restore Script
# Restores data into PostgreSQL and MongoDB Docker containers from a backup folder.
# Usage: ./db-restore.sh <backup_folder_path>
# ==============================================================================

if [ -z "$1" ]; then
    echo "❌ Lỗi: Bạn chưa cung cấp đường dẫn tới thư mục chứa file backup."
    echo "👉 Cách dùng: ./db-restore.sh ../backups/2026-03-24_12-00-00"
    exit 1
fi

BACKUP_DIR=$1
PG_CONTAINER="sams-postgres"
MONGO_CONTAINER="sams-mongo"
PG_USER="admin"
MONGO_URI="mongodb://admin:secret@localhost:27017/sams_logs?authSource=admin"

echo "⚠️  CẢNH BÁO: Quá trình khôi phục sẽ ghi đè toàn bộ dữ liệu hiện tại."
read -p "Bạn có chắc chắn muốn tiếp tục? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]
then
    echo "Đã hủy khôi phục."
    exit 1
fi

# 1. Restore PostgreSQL
echo "🔄 Đang khôi phục PostgreSQL..."
cat "$BACKUP_DIR/postgres_backup.sql" | docker exec -i $PG_CONTAINER psql -U $PG_USER
echo "✅ Khôi phục PostgreSQL hoàn tất!"

# 2. Restore MongoDB
echo "🔄 Đang khôi phục MongoDB..."
cat "$BACKUP_DIR/mongo_backup.archive" | docker exec -i $MONGO_CONTAINER mongorestore --uri="$MONGO_URI" --archive --drop
echo "✅ Khôi phục MongoDB hoàn tất!"

echo "🎉 Hệ thống đã được khôi phục thành công từ bản sao lưu: $BACKUP_DIR"
