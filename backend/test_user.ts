import { NestFactory } from '@nestjs/core';
import { AppModule } from './src/app.module';
import { UsersService } from './src/users/users.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const usersService = app.get(UsersService);
  
  const user = await usersService.findOneByEmail('voihiu3@gmail.com');
  console.log('--- USER DATA ---');
  console.log(JSON.stringify(user, null, 2));
  
  await app.close();
}
bootstrap();
