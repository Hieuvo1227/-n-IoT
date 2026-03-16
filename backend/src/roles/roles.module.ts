// Module Roles quản lý REST API cho vai trò người dùng, sử dụng TypeORM repository Role.

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';
import { Role } from '../domain/entities/role.entity';
import { AccessRule } from '../domain/entities/access-rule.entity';

@Module({
  // Đăng ký Role và AccessRule để TypeORM có đầy đủ metadata cho quan hệ Role#accessRules.
  imports: [TypeOrmModule.forFeature([Role, AccessRule])],
  controllers: [RolesController],
  providers: [RolesService],
})
export class RolesModule {}
