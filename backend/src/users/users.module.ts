import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../domain/entities/user.entity';
import { Role } from '../domain/entities/role.entity';
import { Credential } from '../domain/entities/credential.entity';
import { Department } from '../domain/entities/department.entity';
import { AccessProfile } from '../domain/entities/access-profile.entity';
import { SeedService } from './seed.service';
import { UsersService } from './users.service';
import { UsersImportService } from './users-import.service';
import { AccountService } from './account.service';
import { UsersController } from './users.controller';
import { UsersImportController } from './users-import.controller';
import { ProfileMeController } from './profile-me.controller';
import { AccountController } from './account.controller';

import { MqttModule } from '../mqtt/mqtt.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Role, Credential, Department, AccessProfile]),
    MqttModule
  ],
  controllers: [
    UsersController, 
    UsersImportController, 
    ProfileMeController, 
    AccountController
  ],
  providers: [
    UsersService, 
    UsersImportService, 
    AccountService, 
    SeedService
  ],
  exports: [UsersService],
})
export class UsersModule {}
