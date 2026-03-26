// Bootstrap ứng dụng NestJS cho SAMS và cấu hình Swagger để sinh tài liệu REST API.

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as helmet from 'helmet';
import cookieParser from 'cookie-parser';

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

  // 🔒 HTTP Security Headers (chặn XSS, clickjacking, MIME sniff...)
  // Phải gọi trước enableCors và các middleware khác
  app.use(
    (helmet as any).default({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Multi-origin CORS support
  app.enableCors({
    origin: [frontendUrl, 'http://127.0.0.1:3000', 'http://localhost:3000'],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true,
  });

  app.use(cookieParser());

  const compression = require('compression');
  app.use(compression());
  app.useGlobalFilters(new HttpExceptionFilter());

  // ✅ Global Validation Pipe:
  // - whitelist: true           → xóa các trường không khai báo trong DTO
  // - forbidNonWhitelisted: true → trả lỗi 400 nếu client gửi trường lạ
  // - transform: true            → tự động chuyển kiểu (string → number, v.v.)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.setGlobalPrefix('api');

  // Thiết lập Swagger
  const config = new DocumentBuilder()
    .setTitle('SAMS API')
    .setDescription('Tài liệu REST API cho hệ thống kiểm soát ra vào SAMS.')
    .setVersion('1.0')
    .addBearerAuth() // Cho phép test JWT trực tiếp trên Swagger UI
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
