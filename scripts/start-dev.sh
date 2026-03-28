#!/bin/bash
# ==============================================================================
# SAMS - Quick Start Development Environment
# Spins up the required Docker infrastructure (EMQX, PG, Mongo) 
# and prepares the system for backend/frontend launch.
# ==============================================================================

echo "🚀 Bắt đầu khởi động hạ tầng Development cho SAMS..."

# Kiểm tra docker có đang chạy không
if ! docker info >/dev/null 2>&1; then
    echo "❌ Lỗi: Docker chưa được bật. Vui lòng mở Docker Desktop!"
    exit 1
fi

# Chạy containers ở background (-d)
echo "🐳 Đang dựng container: PostgreSQL, MongoDB, EMQX Broker, Redis..."
docker-compose -f ../docker-compose.yml up -d

echo "⏳ Vui lòng chờ 5 giây để các dịch vụ Boot hoàn tất..."
sleep 5

echo "✅ Hạ tầng đã sẵn sàng!"
echo "--------------------------------------------------------"
echo "🌐 EMQX Dashboard:   http://localhost:18083 (admin/public)"
echo "🐘 PostgreSQL:       localhost:5432"
echo "🍃 MongoDB:          localhost:27017"
echo "--------------------------------------------------------"

echo "👉 Bước tiếp theo: Vui lòng chạy 'npm run start:dev' ở thư mục /backend và 'npm run dev' ở /frontend."
