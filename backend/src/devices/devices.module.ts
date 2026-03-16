// Module Devices quản lý REST API cho thiết bị, sử dụng TypeORM repository Device và Zone.

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DevicesService } from './devices.service';
import { DevicesController } from './devices.controller';
import { Device } from '../domain/entities/device.entity';
import { Zone } from '../domain/entities/zone.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Device, Zone])],
  controllers: [DevicesController],
  providers: [DevicesService],
})
export class DevicesModule {}
