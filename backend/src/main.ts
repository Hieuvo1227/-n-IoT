// Bootstrap ứng dụng NestJS cho SAMS và cấu hình Swagger để sinh tài liệu REST API.

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  // Cấu hình Microservice MQTT
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.MQTT,
    options: {
      url: 'mqtt://broker.emqx.io', // Broker công cộng để test nội bộ
    },
  });

  // Cho phép frontend (localhost:3000) gọi API cross-origin
  app.enableCors({
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  });

  // Thêm global prefix 'api' → tất cả routes sẽ là /api/users, /api/devices...
  app.setGlobalPrefix('api');

  // Thiết lập Swagger để sinh giao diện tài liệu API dựa trên các DTO.
  const config = new DocumentBuilder()
    .setTitle('SAMS API')
    .setDescription('Tài liệu REST API cho hệ thống kiểm soát ra vào SAMS.')
    .setVersion('1.0')
    .addServer('/api')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  // Khởi động các Microservices (MQTT)
  await app.startAllMicroservices();
  logger.log('MQTT Microservice connected to broker.emqx.io');

  await app.listen(process.env.PORT || 3001);
  logger.log(`HTTP Application is running on: ${await app.getUrl()}`);
}

bootstrap();

