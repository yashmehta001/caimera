import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddQuestionFieldsToScores1742800000000 implements MigrationInterface {
  name = 'AddQuestionFieldsToScores1742800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "scores"
        ADD COLUMN IF NOT EXISTS "question"       VARCHAR(200) NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "correctAnswer"  INTEGER      NOT NULL DEFAULT 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "scores" DROP COLUMN IF EXISTS "question"`);
    await queryRunner.query(`ALTER TABLE "scores" DROP COLUMN IF EXISTS "correctAnswer"`);
  }
}
