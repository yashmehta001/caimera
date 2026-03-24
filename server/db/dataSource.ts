import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { UserEntity } from './entities/UserEntity';
import { ScoreEntity } from './entities/ScoreEntity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '5432', 10),
  username: process.env.DB_USER ?? 'caimera',
  password: process.env.DB_PASSWORD ?? 'caimera',
  database: process.env.DB_NAME ?? 'caimera',
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
  entities: [UserEntity, ScoreEntity],
  migrations: [`${__dirname}/migrations/*.{ts,js}`],
  migrationsRun: true,
});
