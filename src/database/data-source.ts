import 'dotenv/config';
import { DataSource } from 'typeorm';
import { Code } from '../modules/codes/entities/code.entity';
import { DrawEntry } from '../modules/draws/entities/draw-entry.entity';
import { Draw } from '../modules/draws/entities/draw.entity';
import { User } from '../modules/users/entities/user.entity';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true',
  entities: [User, Code, Draw, DrawEntry],
  migrations: ['src/migrations/*.ts'],
});
