import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'json2csv';
import { AccessLog } from '../domain/schemas/access-log.schema';
import { Guest } from '../domain/schemas/guest.schema';
import { SystemAuditLog } from '../domain/schemas/system-audit-log.schema';
import { AlertWebsocketGateway } from '../websocket/alert.gateway';

@Injectable()
export class CleanupService {
  private readonly logger = new Logger(CleanupService.name);

  constructor(
    @InjectModel(AccessLog.name) private accessLogModel: Model<AccessLog>,
    @InjectModel(Guest.name) private guestModel: Model<Guest>,
    @InjectModel(SystemAuditLog.name) private auditLogModel: Model<SystemAuditLog>,
    private readonly alertGateway: AlertWebsocketGateway,
  ) {}

  @Cron('0 3 * * *') // Run at 3:00 AM every day
  async handleDailyCleanup() {
    this.logger.log('Bắt đầu quá trình dọn dẹp ban đêm (Nightly Cleanup)...');

    await this.cleanupAccessLogs();
    await this.cleanupGuestTokens();
    await this.coldStorageAuditLogs();
    await this.memoryWatchdog();

    this.logger.log('Quá trình dọn dẹp hoàn tất.');
  }

  private async cleanupAccessLogs() {
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    try {
      const result = await this.accessLogModel.deleteMany({
        scanned_at: { $lt: threeMonthsAgo }
      });
      if (result.deletedCount && result.deletedCount > 0) {
        this.logger.log(`Đã xóa ${result.deletedCount} Access Logs cũ (hơn 3 tháng).`);
      }
    } catch (e) {
      this.logger.error('Lỗi khi xóa Access Logs', e);
    }
  }

  private async cleanupGuestTokens() {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1); // 24 hours ago

    try {
      const result = await this.guestModel.deleteMany({
        valid_to: { $lt: yesterday }
      });
      if (result.deletedCount && result.deletedCount > 0) {
        this.logger.log(`Đã gỡ bỏ ${result.deletedCount} Guest Tokens đã hết hạn hơn 24h.`);
      }
    } catch (e) {
      this.logger.error('Lỗi khi dọn dẹp Guest Tokens', e);
    }
  }

  private async coldStorageAuditLogs() {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    try {
      const oldLogs = await this.auditLogModel.find({
        timestamp: { $lt: sixMonthsAgo }
      }).lean();

      if (oldLogs.length === 0) {
        return; // Nothing to backup
      }

      const coldStorageDir = path.join(process.cwd(), 'cold-storage');
      if (!fs.existsSync(coldStorageDir)) {
        fs.mkdirSync(coldStorageDir, { recursive: true });
      }

      const fileName = `audit_logs_archive_${Date.now()}.csv`;
      const filePath = path.join(coldStorageDir, fileName);

      // Need to clean the sub-objects (like _id) to write to CSV easily
      const flattenedLogs = oldLogs.map((l: any) => ({
         _id: l._id.toString(),
         actor_id: l.actor_id,
         actor_role: l.actor_role,
         actor_name: l.actor_name,
         endpoint: l.endpoint,
         method: l.method,
         status_code: l.status_code,
         timestamp: l.timestamp.toISOString(),
         payload: JSON.stringify(l.payload),
      }));

      // Extract to CSV
      const csvData = parse(flattenedLogs);
      fs.writeFileSync(filePath, csvData);

      this.logger.log(`Đã xuất ${oldLogs.length} Audit Logs ra file: ${fileName}`);

      // ONLY AFTER successful write, delete from DB
      await this.auditLogModel.deleteMany({
        timestamp: { $lt: sixMonthsAgo }
      });
      
      this.logger.log(`Đã giải phóng thành công ${oldLogs.length} bản ghi khỏi MongoDB.`);
    } catch (e) {
      this.logger.error('Lỗi khi Cold Storage Audit Logs', e);
    }
  }

  private async memoryWatchdog() {
    try {
      // @ts-ignore
      const stats = await this.accessLogModel.db.db.stats();
      const limit = 1000 * 1024 * 1024; // 1GB Threshold mock
      
      if (stats.dataSize > limit) {
        this.logger.warn(`Watchdog: MongoDB DataSize is critical (${(stats.dataSize / 1024 / 1024).toFixed(2)} MB). Sending system warning.`);
        
        // Broadcast to SUPER_ADMIN room
        this.alertGateway.server.to('SUPER_ADMIN').emit('SYSTEM_WARNING', {
          message: 'Dung lượng Database MongoDB đang ở mức cao nguy hiểm (> 1GB). Vui lòng dọn dẹp thủ công hoặc nâng cấp Storage.',
          timestamp: new Date()
        });
      }
    } catch (e) {
      this.logger.error('Lỗi trong bộ máy Memory Watchdog', e);
    }
  }
}
