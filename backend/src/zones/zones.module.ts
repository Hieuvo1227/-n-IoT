// Module Zones quản lý REST API cho vùng/khu vực, sử dụng TypeORM repository Zone.

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ZonesService } from './zones.service';
import { ZonesController } from './zones.controller';
import { Zone } from '../domain/entities/zone.entity';
import { AccessRule } from '../domain/entities/access-rule.entity';

@Module({
  // Đăng ký Zone và AccessRule để TypeORM có đầy đủ metadata cho quan hệ Zone#accessRules.
  imports: [TypeOrmModule.forFeature([Zone, AccessRule])],
  controllers: [ZonesController],
  providers: [ZonesService],
})
export class ZonesModule {}
