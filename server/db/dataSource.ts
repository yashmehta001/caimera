import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { UserEntity } from './entities/UserEntity';
import { ScoreEntity } from './entities/ScoreEntity';

function requireEnv(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: requireEnv('DB_HOST', 'localhost'),
  port: parseInt(requireEnv('DB_PORT', '5432'), 10),
  username: requireEnv('DB_USER', 'caimera'),
  password: requireEnv('DB_PASSWORD'),
  database: requireEnv('DB_NAME', 'caimera'),
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
  entities: [UserEntity, ScoreEntity],
  migrations: [`${__dirname}/migrations/*.{ts,js}`],
  migrationsRun: true,
});
