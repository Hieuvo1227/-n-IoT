// Module Users quản lý REST API cho người dùng, sử dụng TypeORM repository User và Role.

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { ProfileMeController } from './profile-me.controller';
import { User } from '../domain/entities/user.entity';
import { Role } from '../domain/entities/role.entity';
import { Credential } from '../domain/entities/credential.entity';
import { SeedService } from './seed.service';

@Module({
  // Đăng ký User, Role và Credential để TypeORM có đầy đủ metadata cho quan hệ User#credentials.
  imports: [TypeOrmModule.forFeature([User, Role, Credential])],
  controllers: [UsersController, ProfileMeController],
  providers: [UsersService, SeedService],
  exports: [UsersService],
})
export class UsersModule {}
