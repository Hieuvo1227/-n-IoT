
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MongooseModule } from '@nestjs/mongoose';
import { StatsService } from './stats.service';
import { StatsController } from './stats.controller';
import { User } from '../domain/entities/user.entity';
import { Device } from '../domain/entities/device.entity';
import { Zone } from '../domain/entities/zone.entity';
import { Credential } from '../domain/entities/credential.entity';
import { SecurityAlertSchema } from '../domain/schemas/security-alert.schema';
import { AccessLogSchema } from '../domain/schemas/access-log.schema';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Device, Zone, Credential]),
    MongooseModule.forFeature([
      { name: 'SecurityAlert', schema: SecurityAlertSchema },
      { name: 'AccessLog', schema: AccessLogSchema },
    ]),
  ],
  controllers: [StatsController],
  providers: [StatsService],
})
export class StatsModule {}

