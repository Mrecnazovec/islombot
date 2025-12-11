import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init0011702296000000 implements MigrationInterface {
  name = 'Init0011702296000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "telegramId" bigint NOT NULL,
        "username" character varying,
        "firstName" character varying NOT NULL,
        "lastName" character varying,
        "phone" character varying NOT NULL,
        "city" character varying,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_telegram" UNIQUE ("telegramId")
      );
    `);
    await queryRunner.query(`
      CREATE TABLE "codes" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "value" character varying NOT NULL,
        "userId" uuid NOT NULL,
        "isValid" boolean NOT NULL DEFAULT true,
        "rejectedReason" character varying,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_codes_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_codes_value" UNIQUE ("value")
      );
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_codes_user" ON "codes" ("userId");`,
    );
    await queryRunner.query(`
      CREATE TABLE "draws" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying NOT NULL,
        "scheduledAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        "executedAt" TIMESTAMP WITH TIME ZONE,
        "winnersCount" integer NOT NULL DEFAULT 1,
        "isCompleted" boolean NOT NULL DEFAULT false,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_draws_id" PRIMARY KEY ("id")
      );
    `);
    await queryRunner.query(`
      CREATE TABLE "draw_entries" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "drawId" uuid NOT NULL,
        "codeId" uuid NOT NULL,
        "isWinner" boolean NOT NULL DEFAULT false,
        CONSTRAINT "PK_draw_entries_id" PRIMARY KEY ("id")
      );
    `);
    await queryRunner.query(
      `ALTER TABLE "codes" ADD CONSTRAINT "FK_codes_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;`,
    );
    await queryRunner.query(
      `ALTER TABLE "draw_entries" ADD CONSTRAINT "FK_draw_entries_draw" FOREIGN KEY ("drawId") REFERENCES "draws"("id") ON DELETE CASCADE ON UPDATE NO ACTION;`,
    );
    await queryRunner.query(
      `ALTER TABLE "draw_entries" ADD CONSTRAINT "FK_draw_entries_code" FOREIGN KEY ("codeId") REFERENCES "codes"("id") ON DELETE CASCADE ON UPDATE NO ACTION;`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "draw_entries" DROP CONSTRAINT "FK_draw_entries_code";`);
    await queryRunner.query(`ALTER TABLE "draw_entries" DROP CONSTRAINT "FK_draw_entries_draw";`);
    await queryRunner.query(`ALTER TABLE "codes" DROP CONSTRAINT "FK_codes_user";`);
    await queryRunner.query(`DROP TABLE "draw_entries";`);
    await queryRunner.query(`DROP TABLE "draws";`);
    await queryRunner.query(`DROP INDEX "IDX_codes_user";`);
    await queryRunner.query(`DROP TABLE "codes";`);
    await queryRunner.query(`DROP TABLE "users";`);
  }
}
