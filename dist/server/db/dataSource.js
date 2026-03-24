"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
require("reflect-metadata");
const typeorm_1 = require("typeorm");
const UserEntity_1 = require("./entities/UserEntity");
const ScoreEntity_1 = require("./entities/ScoreEntity");
exports.AppDataSource = new typeorm_1.DataSource({
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USER ?? 'caimera',
    password: process.env.DB_PASSWORD ?? 'caimera',
    database: process.env.DB_NAME ?? 'caimera',
    synchronize: false,
    logging: process.env.NODE_ENV === 'development',
    entities: [UserEntity_1.UserEntity, ScoreEntity_1.ScoreEntity],
    migrations: [`${__dirname}/migrations/*.{ts,js}`],
    migrationsRun: true,
});
//# sourceMappingURL=dataSource.js.map