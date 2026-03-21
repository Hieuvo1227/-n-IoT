// Bootstrap ứng dụng NestJS cho SAMS và cấu hình Swagger để sinh tài liệu REST API.

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  const mqttUrl = configService.get<string>('MQTT_BROKER_URL');
  const frontendUrl = configService.get<string>('FRONTEND_URL');

  // Cấu hình Microservice MQTT
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.MQTT,
    options: {
      url: mqttUrl,
    },
  });

  // Multi-origin CORS support
  app.enableCors({
    origin: [frontendUrl, 'http://127.0.0.1:3000', 'http://localhost:3000'],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true,
  });

  const compression = require('compression');
  app.use(compression());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.setGlobalPrefix('api');

  // Thiết lập Swagger
  const config = new DocumentBuilder()
    .setTitle('SAMS API')
    .setDescription('Tài liệu REST API cho hệ thống kiểm soát ra vào SAMS.')
    .setVersion('1.0')
    .addServer('/api')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  // Khởi động các Microservices
  await app.startAllMicroservices();
  logger.log(`MQTT Microservice connected to ${mqttUrl}`);

  await app.listen(configService.get('PORT') || 3001);
  logger.log(`HTTP Application is running on: ${await app.getUrl()}`);
}

bootstrap();

