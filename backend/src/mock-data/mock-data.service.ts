import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { Zone } from '../domain/entities/zone.entity';
import { Device } from '../domain/entities/device.entity';
import { User } from '../domain/entities/user.entity';
import { AccessRule } from '../domain/entities/access-rule.entity';
import { Role } from '../domain/entities/role.entity';
import { AccessLog, AccessLogDocument } from '../domain/schemas/access-log.schema';
import { SecurityAlert, SecurityAlertDocument } from '../domain/schemas/security-alert.schema';
import { Notification, NotificationDocument } from '../domain/schemas/notification.schema';
import { SystemAuditLog, SystemAuditLogDocument } from '../domain/schemas/system-audit-log.schema';

@Injectable()
export class MockDataService implements OnModuleInit {
  private readonly logger = new Logger(MockDataService.name);

  constructor(
    @InjectRepository(Zone) private readonly zoneRepo: Repository<Zone>,
    @InjectRepository(Device) private readonly deviceRepo: Repository<Device>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    @InjectRepository(AccessRule) private readonly ruleRepo: Repository<AccessRule>,
    @InjectModel(AccessLog.name) private readonly accessLogModel: Model<AccessLogDocument>,
    @InjectModel(SecurityAlert.name) private readonly alertModel: Model<SecurityAlertDocument>,
    @InjectModel(Notification.name) private readonly notificationModel: Model<NotificationDocument>,
    @InjectModel(SystemAuditLog.name) private readonly auditModel: Model<SystemAuditLogDocument>,
  ) {}

  async onModuleInit() {
    try {
        setTimeout(async () => {
            const counts = {
                zones: await this.zoneRepo.count(),
                devices: await this.deviceRepo.count(),
                auditLogs: await this.auditModel.countDocuments()
            };
            
            if (counts.zones <= 1 || counts.devices === 0 || counts.auditLogs === 0) {
                this.logger.log('Missing data detected. Running auto-seed...');
                await this.generateAll('SYSTEM_AUTO_START');
            }
        }, 3000);
    } catch (e) {
        this.logger.error('Auto-seed check failed:', e);
    }
  }

  async generateAll(targetUserId: string) {
    this.logger.log(`Starting mock data generation sequence...`);

    try {
        await this.seedUsers();
        const zones = await this.seedZones();
        const devices = await this.seedDevices(zones);
        await this.seedAccessRules(zones);
        
        await this.seedAccessLogs(devices);
        await this.seedSecurityAlerts(devices);
        await this.seedNotifications(targetUserId);
        await this.seedAuditLogs(targetUserId);

        this.logger.log('Mock data generation sequence successfully completed.');
        return { status: 'success' };
    } catch (e: any) {
        this.logger.error('Mock generation sequence failed:', e.message);
        return { status: 'error', message: e.message };
    }
  }

  private async seedUsers() {
    const roles = await this.roleRepo.find();
    if (roles.length === 0) return;
    for (let i = 1; i <= 5; i++) {
        const email = `mockuser${i}@example.com`;
        const exists = await this.userRepo.findOne({ where: { email } });
        if (!exists) {
            await this.userRepo.save(this.userRepo.create({
                full_name: `Mock Staff ${i}`,
                email,
                employee_code: `MOCK00${i}`,
                password: await bcrypt.hash('password123', 10),
                roles: [roles[Math.floor(Math.random() * roles.length)]],
                status: 'ACTIVE'
            }));
        }
    }
  }

  private async seedZones() {
    const zoneData = [
      { zone_name: 'Main Lobby', description: 'Public entrance', risk_level: 'LOW' },
      { zone_name: 'Data Center', description: 'Restricted servers', risk_level: 'HIGH' },
      { zone_name: 'Storage Unit B', description: 'Hardware storage', risk_level: 'MEDIUM' },
    ];

    const savedZones: Zone[] = [];
    for (const data of zoneData) {
      let zone = await this.zoneRepo.findOne({ where: { zone_name: data.zone_name } });
      if (!zone) {
        zone = await this.zoneRepo.save(this.zoneRepo.create(data as any)) as any;
      }
      if (zone) savedZones.push(zone);
    }
    return savedZones;
  }

  private async seedDevices(zones: Zone[]) {
    if (zones.length === 0) return [];
    const devices: Device[] = [];
    for (let i = 1; i <= 5; i++) {
        const mac = `00:00:00:00:00:0${i}`;
        let device = await this.deviceRepo.findOne({ where: { mac_address: mac } });
        if (!device) {
            device = await this.deviceRepo.save(this.deviceRepo.create({
                device_name: `Scanner Node ${i}`,
                mac_address: mac,
                status: 'ONLINE',
                zone: zones[i % zones.length],
                last_heartbeat: new Date()
            })) as any;
        }
        if (device) devices.push(device);
    }
    return devices;
  }

  private async seedAccessRules(zones: Zone[]) {
    const roles = await this.roleRepo.find();
    if (roles.length === 0 || zones.length === 0) return;
    for (const zone of zones) {
        for (const role of roles) {
            const exists = await this.ruleRepo.findOne({ where: { zone: { id: zone.id }, role: { id: role.id } } });
            if (!exists) {
                await this.ruleRepo.save(this.ruleRepo.create({
                    zone,
                    role,
                    allowed_days: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
                    start_time: '08:00:00',
                    end_time: '20:00:00'
                })) as any;
            }
        }
    }
  }

  private async seedAccessLogs(devices: Device[]) {
    if (devices.length === 0) return;
    const users = await this.userRepo.find({ relations: ['roles'] });
    const logs = [];
    for (let i = 0; i < 20; i++) {
      const user = users[Math.floor(Math.random() * users.length)];
      const device = devices[Math.floor(Math.random() * devices.length)];
      logs.push({
        user_id: user.id,
        device_id: device.id.toString(),
        zone_id: device.zone ? Number(device.zone.id) : 1, // Ensure number and provide fallback
        status: 'GRANTED',
        access_method: 'RFID',
        createdAt: new Date()
      });
    }
    await this.accessLogModel.insertMany(logs);
  }

  private async seedSecurityAlerts(devices: Device[]) {
    if (devices.length === 0) return;
    const alerts = [];
    for (let i = 0; i < 10; i++) {
        const device = devices[Math.floor(Math.random() * devices.length)];
        alerts.push({
            device_id: device.id.toString(),
            alert_type: 'HIGH_RISK_ACCESS',
            message: `Mock intrusion alert at ${device.device_name}`,
            status: 'NEW',
            createdAt: new Date()
        });
    }
    await this.alertModel.insertMany(alerts);
  }

  private async seedNotifications(userId: string) {
    const notifications = [];
    for (let i = 0; i < 5; i++) {
        notifications.push({
            user_id: userId,
            title: `System Broadcast ${i}`,
            message: 'Seeded test notification.',
            level: 'INFO',
            read: false,
            createdAt: new Date()
        });
    }
    await this.notificationModel.insertMany(notifications);
  }

  private async seedAuditLogs(userId: string) {
    const logs = [];
    for (let i = 0; i < 15; i++) {
        logs.push({
            actor_id: userId,
            actor_name: 'Mock Seed System',
            actor_role: 'SYSTEM',
            method: 'POST',
            endpoint: '/api/mock/seed',
            status_code: 200,
            timestamp: new Date()
        });
    }
    await this.auditModel.insertMany(logs);
  }
}
