import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MongooseModule } from '@nestjs/mongoose';
import { MockDataService } from './mock-data.service';
import { MockDataController } from './mock-data.controller';
import { Zone } from '../domain/entities/zone.entity';
import { Device } from '../domain/entities/device.entity';
import { User } from '../domain/entities/user.entity';
import { AccessLog, AccessLogSchema } from '../domain/schemas/access-log.schema';
import { SecurityAlert, SecurityAlertSchema } from '../domain/schemas/security-alert.schema';
import { Notification, NotificationSchema } from '../domain/schemas/notification.schema';
import { SystemAuditLog, SystemAuditLogSchema } from '../domain/schemas/system-audit-log.schema';

import { AccessRule } from '../domain/entities/access-rule.entity';
import { Role } from '../domain/entities/role.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Zone, Device, User, AccessRule, Role]),
    MongooseModule.forFeature([
      { name: AccessLog.name, schema: AccessLogSchema },
      { name: SecurityAlert.name, schema: SecurityAlertSchema },
      { name: Notification.name, schema: NotificationSchema },
      { name: SystemAuditLog.name, schema: SystemAuditLogSchema },
    ]),
  ],
  controllers: [MockDataController],
  providers: [MockDataService],
})
export class MockDataModule {}
