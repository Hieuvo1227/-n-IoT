import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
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
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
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

  async getDatabaseMetricsCached() {
    const cacheKey = 'db_metrics_telemetry';
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) return cached;

    console.log('[SettingsService] Fetching fresh DB metrics...');
    const metrics: any = { postgres: {}, mongodb: {} };

    // Postgres Metrics
    try {
      const qSize = await this.typeormConnection.query('SELECT pg_size_pretty(pg_database_size(current_database())) as size');
      metrics.postgres.size = qSize[0]?.size || 'Unknown';

      const qConn = await this.typeormConnection.query("SELECT count(*) as active_connections FROM pg_stat_activity WHERE state = 'active'");
      metrics.postgres.active_connections = parseInt(qConn[0]?.active_connections || '0', 10);

      // This query might fail on older Postgres or restricted environments
      try {
        const qStats = await this.typeormConnection.query('SELECT xact_commit + xact_rollback as tps, tup_fetched + tup_returned + tup_inserted + tup_updated + tup_deleted as qps FROM pg_stat_database WHERE datname = current_database()');
        if (qStats[0]) {
          metrics.postgres.tps = parseInt(qStats[0].tps || '0', 10);
          metrics.postgres.qps = parseInt(qStats[0].qps || '0', 10);
        }
      } catch (innerStatError: any) {
        console.warn('[SettingsService] Detailed PSQL stats failed:', innerStatError.message);
        metrics.postgres.tps = 0;
        metrics.postgres.qps = 0;
      }
    } catch (error: any) {
      console.error('[SettingsService] General Postgres metrics failed:', error.message);
      metrics.postgres.error = error.message;
    }

    // Mongo Metrics
    try {
      if (this.mongooseConnection.db) {
        const stats = await this.mongooseConnection.db.stats();
        metrics.mongodb.size = `${((stats.dataSize + stats.indexSize) / (1024 * 1024)).toFixed(2)} MB`;
        
        try {
          const serverStatus = await this.mongooseConnection.db.admin().serverStatus();
          metrics.mongodb.active_connections = serverStatus.connections?.current || 0;
          metrics.mongodb.qps = serverStatus.opcounters?.query || 0;
        } catch (adminErr: any) {
           console.warn('[SettingsService] Mongo Admin serverStatus failed:', adminErr.message);
           metrics.mongodb.active_connections = 'N/A';
           metrics.mongodb.qps = 'N/A';
        }
      } else {
        metrics.mongodb.error = 'No MongoDB connection instance';
      }
    } catch (error: any) {
      console.error('[SettingsService] General MongoDB metrics failed:', error.message);
      metrics.mongodb.error = error.message;
    }

    const health = await this.checkDatabaseHealth();
    const finalResult = { ...health, metrics };

    await this.cacheManager.set(cacheKey, finalResult, 5000); 
    return finalResult;
  }

  // --- GIAI ĐOẠN 1: SLOW QUERY MONITOR ---
  async getSlowQueries(): Promise<{ success: boolean; data: any[]; hasExtension: boolean; message?: string }> {
    try {
      // 1. Kiểm tra Extension
      const extCheck = await this.typeormConnection.query(`SELECT extname FROM pg_extension WHERE extname = 'pg_stat_statements';`);
      
      if (extCheck.length === 0) {
        try {
          // Thử kích hoạt extension (Yêu cầu DB User có quyền Superuser và postgresql.conf đã nạp thư viện)
          await this.typeormConnection.query('CREATE EXTENSION IF NOT EXISTS pg_stat_statements;');
        } catch (e: any) {
          return { 
            success: false, 
            data: [], 
            hasExtension: false, 
            message: 'Thiếu Extension `pg_stat_statements`. Yêu cầu cấu hình `shared_preload_libraries = "pg_stat_statements"` trong postgresql.conf và phân Session SUPERUSER.' 
          };
        }
      }

      // 2. Truy vấn TOP 10 Query tiêu thụ tổng thời gian CPU nhiều nhất
      let queries = [];
      try {
        // Postgres 13+
        queries = await this.typeormConnection.query(`
          SELECT query, calls, total_exec_time as total_time, mean_exec_time as mean_time, rows 
          FROM pg_stat_statements 
          ORDER BY total_exec_time DESC 
          LIMIT 10;
        `);
      } catch (err: any) {
        // Fallback for Postgres <= 12
        queries = await this.typeormConnection.query(`
          SELECT query, calls, total_time, mean_time, rows 
          FROM pg_stat_statements 
          ORDER BY total_time DESC 
          LIMIT 10;
        `);
      }

      // 3. Đánh cờ báo động (Alert) nếu Mean Time > 1000ms
      const results = queries.map((q: any) => ({
        ...q,
        is_bottleneck: parseFloat(q.mean_time) > 1000
      }));

      return { success: true, data: results, hasExtension: true, message: 'Truy xuất Top 10 Slow Queries thành công' };

    } catch (error: any) {
      return { success: false, data: [], hasExtension: false, message: `Lỗi truy xuất hệ thống Postgres: ${error.message}` };
    }
  }

  async onModuleInit() {
    try {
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
    } catch (error: any) {
      // Table may not exist yet on first boot (DB_SYNC runs async).
      // This is non-fatal — settings will be created on next restart.
      console.warn('[SettingsService] onModuleInit skipped (table may not exist yet):', error.message);
    }
  }


  async getSettings(): Promise<SystemSetting> {
    // Check cache first
    const cached = await this.cacheManager.get<SystemSetting>('system_settings');
    if (cached) return cached;

    // Fetch from database and save to cache
    const settings = await this.settingsRepo.findOne({ where: {} });
    if (!settings) {
      // Fallback object to prevent crashes
      return {
        qr_token_ttl: 30,
        max_failed_attempts: 5,
        system_maintenance_mode: false,
        is_system_locked: false,
      } as any;
    }
    await this.cacheManager.set('system_settings', settings, 60000); // 60 seconds TTL
    return settings;
  }

  async updateSettings(dto: UpdateSettingDto): Promise<SystemSetting> {
    const settings = await this.getSettings();
    Object.assign(settings, dto);
    const saved = await this.settingsRepo.save(settings);
    
    // Invalidate cache
    await this.cacheManager.del('system_settings');
    return saved;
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
    
    // Invalidate cache
    await this.cacheManager.del('system_settings');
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

  async vacuumDatabase(): Promise<{ success: boolean; message: string }> {
    try {
      await this.typeormConnection.query('VACUUM ANALYZE');
      return { success: true, message: 'Đã tối ưu hóa và chống phân mảnh PostgreSQL thành công.' };
    } catch (error: any) {
      return { success: false, message: `Lỗi VACUUM: ${error.message}` };
    }
  }

  async clearGlobalCache(): Promise<{ success: boolean; message: string }> {
    try {
      const manager = this.cacheManager as any;
      if (typeof manager.reset === 'function') {
        await manager.reset();
      } else if (manager.store && typeof manager.store.reset === 'function') {
        await manager.store.reset();
      } else {
        // Fallback safety
        await this.cacheManager.del('system_settings');
      }
      return { success: true, message: 'Đã xóa toàn bộ bộ nhớ đệm (Cache) của hệ thống.' };
    } catch (error: any) {
      return { success: false, message: `Lỗi xóa cache: ${error.message}` };
    }
  }
}
