"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRepository = void 0;
const UserEntity_1 = require("../db/entities/UserEntity");
class UserRepository {
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async upsert(userId, username) {
        const repo = this.dataSource.getRepository(UserEntity_1.UserEntity);
        await repo.upsert({ userId, username }, { conflictPaths: ['userId'] });
    }
    async findById(userId) {
        const repo = this.dataSource.getRepository(UserEntity_1.UserEntity);
        const row = await repo.findOneBy({ userId });
        return row ? { userId: row.userId, username: row.username } : null;
    }
}
exports.UserRepository = UserRepository;
//# sourceMappingURL=UserRepository.js.map