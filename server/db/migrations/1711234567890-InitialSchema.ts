import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1711234567890 implements MigrationInterface {
  name = 'InitialSchema1711234567890';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "users" (
        "userId"        VARCHAR(36)  NOT NULL,
        "username"      VARCHAR(50)  NOT NULL,
        "wins"          INTEGER      NOT NULL DEFAULT 0,
        "streak"        INTEGER      NOT NULL DEFAULT 0,
        "totalAttempts" INTEGER      NOT NULL DEFAULT 0,
        "createdAt"     TIMESTAMPTZ  NOT NULL DEFAULT now(),
        "updatedAt"     TIMESTAMPTZ  NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users" PRIMARY KEY ("userId")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "scores" (
        "id"          UUID         NOT NULL DEFAULT gen_random_uuid(),
        "userId"      VARCHAR(36)  NOT NULL,
        "questionId"  VARCHAR(36)  NOT NULL,
        "solveTimeMs" INTEGER      NOT NULL,
        "createdAt"   TIMESTAMPTZ  NOT NULL DEFAULT now(),
        CONSTRAINT "PK_scores" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_scores_userId" ON "scores" ("userId")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_scores_userId"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "scores"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
  }
}
