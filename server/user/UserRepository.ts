import { DataSource } from 'typeorm';
import { IUserRepository } from '../interfaces/IUserRepository';
import { UserEntity } from '../db/entities/UserEntity';

export class UserRepository implements IUserRepository {
  constructor(private readonly dataSource: DataSource) {}

  async upsert(userId: string, username: string): Promise<void> {
    const repo = this.dataSource.getRepository(UserEntity);
    await repo.upsert({ userId, username }, { conflictPaths: ['userId'] });
  }

  async findById(userId: string): Promise<{ userId: string; username: string } | null> {
    const repo = this.dataSource.getRepository(UserEntity);
    const row = await repo.findOneBy({ userId });
    return row ? { userId: row.userId, username: row.username } : null;
  }
}
