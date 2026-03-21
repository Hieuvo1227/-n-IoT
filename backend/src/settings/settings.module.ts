import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MongooseModule } from '@nestjs/mongoose';
import { SettingsService } from './settings.service';
import { SettingsController } from './settings.controller';
import { SystemSetting } from '../domain/entities/system-setting.entity';
import { AccessLog, AccessLogSchema } from '../domain/schemas/access-log.schema';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([SystemSetting]),
    MongooseModule.forFeature([{ name: AccessLog.name, schema: AccessLogSchema }]),
  ],
  providers: [SettingsService],
  controllers: [SettingsController],
  exports: [SettingsService],
})
export class SettingsModule {}
