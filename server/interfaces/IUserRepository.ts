export interface IUserRepository {
  upsert(userId: string, username: string): Promise<void>;
  findById(userId: string): Promise<{ userId: string; username: string } | null>;
}
