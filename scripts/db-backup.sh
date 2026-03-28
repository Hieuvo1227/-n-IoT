#!/bin/bash
# ==============================================================================
# SAMS - Database Backup Script
# Creates timestamped backups of PostgreSQL and MongoDB Docker containers.
# ==============================================================================

# 1. Cấu hình biến môi trường
BACKUP_DIR="../backups/$(date +'%Y-%m-%d_%H-%M-%S')"
PG_CONTAINER="sams-postgres"
MONGO_CONTAINER="sams-mongo"

PG_USER="admin"
PG_DB="sams_db"
MONGO_URI="mongodb://admin:secret@localhost:27017/sams_logs?authSource=admin"

# 2. Tạo thư mục chứa file Backup
echo "🔄 Khởi tạo thư mục sao lưu tại: $BACKUP_DIR"
mkdir -p "$BACKUP_DIR"

# 3. Backup PostgreSQL (Dữ liệu quan hệ: Users, Roles, Devices, Access Matrix)
echo "📦 Đang sao lưu PostgreSQL (Core Data)..."
docker exec -t $PG_CONTAINER pg_dumpall -c -U $PG_USER > "$BACKUP_DIR/postgres_backup.sql"

if [ $? -eq 0 ]; then
    echo "✅ Backup PostgreSQL thành công!"
else
    echo "❌ Lỗi: Không thể backup PostgreSQL. Kiểm tra lại tên Container '$PG_CONTAINER'."
fi

# 4. Backup MongoDB (Dữ liệu phi cấu trúc: Audit Logs, Access Logs)
echo "📦 Đang sao lưu MongoDB (Telemetry Data)..."
docker exec -t $MONGO_CONTAINER mongodump --uri="$MONGO_URI" --archive > "$BACKUP_DIR/mongo_backup.archive"

if [ $? -eq 0 ]; then
    echo "✅ Backup MongoDB thành công!"
else
    echo "❌ Lỗi: Không thể backup MongoDB. Kiểm tra lại kết nối hoặc Container '$MONGO_CONTAINER'."
fi

# 5. Hoàn tất
echo "🎉 Quá trình sao lưu hoàn tất! Tất cả các file nằm trong thư mục: $BACKUP_DIR"
