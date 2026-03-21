import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SystemSetting } from '../domain/entities/system-setting.entity';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { Connection } from 'typeorm';
import { InjectConnection as InjectTypeOrmConnection } from '@nestjs/typeorm';
import { InjectModel, InjectConnection as InjectMongooseConnection } from '@nestjs/mongoose';
import { Model, Connection as MongooseConnection } from 'mongoose';
import { AccessLog, AccessLogDocument } from '../domain/schemas/access-log.schema';

@Injectable()
export class SettingsService implements OnModuleInit {
  constructor(
    @InjectRepository(SystemSetting)
    private readonly settingsRepo: Repository<SystemSetting>,
    @InjectTypeOrmConnection()
    private readonly typeormConnection: Connection,
    @InjectMongooseConnection()
    private readonly mongooseConnection: MongooseConnection,
    @InjectModel(AccessLog.name)
    private readonly accessLogModel: Model<AccessLogDocument>,
  ) {}

  async checkDatabaseHealth() {
    const start = Date.now();
    const results = {
      postgres: { status: 'down', latency: 0, error: null },
      mongodb: { status: 'down', latency: 0, error: null },
    };

    // Check Postgres
    try {
      const pStart = Date.now();
      await this.typeormConnection.query('SELECT 1');
      results.postgres.status = 'up';
      results.postgres.latency = Date.now() - pStart;
    } catch (e: any) {
      results.postgres.error = e.message;
    }

    // Check MongoDB
    try {
      const mStart = Date.now();
      if (this.mongooseConnection.readyState === 1) {
        // Ping
        await this.mongooseConnection.db?.admin().ping();
        results.mongodb.status = 'up';
        results.mongodb.latency = Date.now() - mStart;
      }
    } catch (e: any) {
      results.mongodb.error = e.message;
    }

    return {
      timestamp: new Date().toISOString(),
      overall_status: results.postgres.status === 'up' && results.mongodb.status === 'up' ? 'healthy' : 'degraded',
      databases: results,
    };
  }

  async onModuleInit() {
    // Ensure at least one settings record exists
    const count = await this.settingsRepo.count();
    if (count === 0) {
      const defaultSettings = this.settingsRepo.create({
        qr_token_ttl: 30,
        max_failed_attempts: 5,
        system_maintenance_mode: false,
        mqtt_broadcast_topic: 'sams/system/broadcast',
      });
      await this.settingsRepo.save(defaultSettings);
    }
  }

  async getSettings(): Promise<SystemSetting> {
    const settings = await this.settingsRepo.findOne({ where: {} });
    return settings!;
  }

  async updateSettings(dto: UpdateSettingDto): Promise<SystemSetting> {
    const settings = await this.getSettings();
    Object.assign(settings, dto);
    return this.settingsRepo.save(settings);
  }

  /**
   * Bật/tắt trạng thái khóa hệ thống toàn cục.
   * Giá trị được lưu vào DB — ESP32 mới kết nối sau khi reboot có thể
   * truy vấn trạng thái này để biết có cần từ chối truy cập hay không.
   */
  async setLockdown(locked: boolean): Promise<{ is_system_locked: boolean; updated_at: Date }> {
    const settings = await this.getSettings();
    settings.is_system_locked = locked;
    const saved = await this.settingsRepo.save(settings);
    return { is_system_locked: saved.is_system_locked, updated_at: saved.updated_at };
  }

  async getLockdownStatus(): Promise<{ is_system_locked: boolean }> {
    const settings = await this.getSettings();
    return { is_system_locked: settings.is_system_locked };
  }

  async purgeOldLogs(days: number = 30): Promise<{ deletedCount: number }> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    
    const result = await this.accessLogModel.deleteMany({
      createdAt: { $lt: cutoff }
    });

    return { deletedCount: result.deletedCount };
  }
}
