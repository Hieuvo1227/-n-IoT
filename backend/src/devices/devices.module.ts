import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { DevicesService } from './devices.service';
import { DevicesController } from './devices.controller';
import { Device } from '../domain/entities/device.entity';
import { Zone } from '../domain/entities/zone.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Device, Zone]),
    ClientsModule.registerAsync([
      {
        name: 'MQTT_CLIENT',
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.MQTT,
          options: {
            url: config.get<string>('MQTT_BROKER_URL'),
          },
        }),
      },
    ]),
  ],
  controllers: [DevicesController],
  providers: [DevicesService],
  exports: [DevicesService],
})
export class DevicesModule {}
