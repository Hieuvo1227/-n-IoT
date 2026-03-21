import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessProfilesService } from './profiles.service';
import { AccessProfilesController } from './profiles.controller';
import { AccessProfile } from '../domain/entities/access-profile.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AccessProfile])],
  controllers: [AccessProfilesController],
  providers: [AccessProfilesService],
  exports: [AccessProfilesService],
})
export class AccessProfilesModule {}
