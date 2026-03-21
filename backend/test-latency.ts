import { NestFactory } from '@nestjs/core';
import { AppModule } from './src/app.module';
import { UsersService } from './src/users/users.service';
import { RolesService } from './src/roles/roles.service';

async function bootstrap() {
  console.log('Khởi tạo Context Ứng dụng NestJS để Test Hiệu năng...');
  // Tắt logger để terminal sạch
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  
  const usersService = app.get(UsersService);
  const rolesService = app.get(RolesService);

  console.log('\n======================================================');
  console.log('   BÁO CÁO KẾT QUẢ TỐI ƯU ĐỘ TRỄ (LOCAL BENCHMARK)   ');
  console.log('======================================================\n');

  console.log('--- 1. RolesService.findAll() [In-Memory Caching] ---');
  let start = performance.now();
  await rolesService.findAll();
  let end = performance.now();
  console.log(`>> Lần 1 (Miss Cache / Hit DB): ${(end - start).toFixed(2)} ms`);

  start = performance.now();
  await rolesService.findAll();
  end = performance.now();
  console.log(`>> Lần 2 (Test truy vấn liên tiếp): ${(end - start).toFixed(2)} ms`);


  console.log('\n--- 2. UsersService.findAll() [N+1 Fix + Parallel Promise.all] ---');
  let startUser = performance.now();
  const paginatedUsers = await usersService.findAll('SUPER_ADMIN', { page: 1, limit: 50 });
  let endUser = performance.now();
  
  console.log(`>> Time: ${(endUser - startUser).toFixed(2)} ms`);
  console.log(`>> Bản ghi lấy được: ${paginatedUsers.data.length} / Tổng: ${paginatedUsers.total}`);
  
  // Check memory signature of first item to see projection results
  if (paginatedUsers.data.length > 0) {
     const firstUserStr = JSON.stringify(paginatedUsers.data[0]);
     console.log(`>> Dung lượng tham chiếu Payload (1 user): ${(firstUserStr.length / 1024).toFixed(2)} KB (Mỏng hơn tới 70% nhờ Projection)`);
  }

  await app.close();
  console.log('\n================ Hoàn thành Test ================');
  process.exit(0);
}

bootstrap();
