
import { createConnection } from 'typeorm';
import { User } from './src/domain/entities/user.entity';
import { Role } from './src/domain/entities/role.entity';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config();

async function check() {
  try {
    const connection = await createConnection({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [User, Role],
      synchronize: false,
    });

    const users = await connection.getRepository(User).find({ relations: ['role'] });
    console.log('--- DATABASE USERS ---');
    users.forEach(u => {
      console.log(`Email: [${u.email}], Role: ${u.role?.role_name}, Status: ${u.status}`);
    });
    console.log('----------------------');

    await connection.close();
  } catch (err) {
    console.error('Error connecting to DB:', err);
  }
}

check();
