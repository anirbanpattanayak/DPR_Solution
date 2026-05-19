-- CreateEnum
CREATE TYPE "PolicyEffect" AS ENUM ('ALLOW', 'DENY');

-- CreateTable: tenants
CREATE TABLE "tenants" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tenants_slug_key" ON "tenants"("slug");
CREATE INDEX "tenants_is_active_idx" ON "tenants"("is_active");

-- AlterTable: users — add tenant_id column
ALTER TABLE "users" ADD COLUMN "tenant_id" UUID;
CREATE INDEX "users_tenant_id_idx" ON "users"("tenant_id");
ALTER TABLE "users" ADD CONSTRAINT "users_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable: roles — add created_by, tenant_id, deleted_at
ALTER TABLE "roles" ADD COLUMN "created_by" UUID;
ALTER TABLE "roles" ADD COLUMN "tenant_id" UUID;
ALTER TABLE "roles" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);
CREATE INDEX "roles_deleted_at_idx" ON "roles"("deleted_at");
CREATE INDEX "roles_tenant_id_idx" ON "roles"("tenant_id");
ALTER TABLE "roles" ADD CONSTRAINT "roles_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable: role_permissions — add assigned_at
ALTER TABLE "role_permissions" ADD COLUMN "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable: user_roles — migrate from composite PK to UUID PK with new columns
-- Drop existing constraints
ALTER TABLE "user_roles" DROP CONSTRAINT "user_roles_pkey";
ALTER TABLE "user_roles" DROP CONSTRAINT "user_roles_user_id_fkey";
ALTER TABLE "user_roles" DROP CONSTRAINT "user_roles_role_id_fkey";

-- Add new columns
ALTER TABLE "user_roles" ADD COLUMN "id" UUID NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE "user_roles" ADD COLUMN "assigned_by" UUID;
ALTER TABLE "user_roles" ADD COLUMN "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "user_roles" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);

-- Set new PK
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id");

-- Add unique constraint and indexes
CREATE UNIQUE INDEX "user_roles_user_id_role_id_project_id_key" ON "user_roles"("user_id", "role_id", "project_id");
CREATE INDEX "user_roles_user_id_idx" ON "user_roles"("user_id");
CREATE INDEX "user_roles_role_id_idx" ON "user_roles"("role_id");
CREATE INDEX "user_roles_deleted_at_idx" ON "user_roles"("deleted_at");

-- Re-add FKs with CASCADE
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: user_project_map
CREATE TABLE "user_project_map" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_project_map_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "user_project_map_user_id_project_id_key" ON "user_project_map"("user_id", "project_id");
CREATE INDEX "user_project_map_user_id_idx" ON "user_project_map"("user_id");
CREATE INDEX "user_project_map_project_id_idx" ON "user_project_map"("project_id");
ALTER TABLE "user_project_map" ADD CONSTRAINT "user_project_map_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: user_section_map
CREATE TABLE "user_section_map" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "section_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_section_map_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "user_section_map_user_id_section_id_key" ON "user_section_map"("user_id", "section_id");
CREATE INDEX "user_section_map_user_id_idx" ON "user_section_map"("user_id");
CREATE INDEX "user_section_map_section_id_idx" ON "user_section_map"("section_id");
CREATE INDEX "user_section_map_project_id_idx" ON "user_section_map"("project_id");
ALTER TABLE "user_section_map" ADD CONSTRAINT "user_section_map_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: user_chainage_map
CREATE TABLE "user_chainage_map" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "section_id" UUID,
    "project_id" UUID,
    "start_chainage" DECIMAL(10,3) NOT NULL,
    "end_chainage" DECIMAL(10,3) NOT NULL,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_chainage_map_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "user_chainage_map_user_id_idx" ON "user_chainage_map"("user_id");
CREATE INDEX "user_chainage_map_project_id_idx" ON "user_chainage_map"("project_id");
CREATE INDEX "user_chainage_map_section_id_idx" ON "user_chainage_map"("section_id");
CREATE INDEX "user_chainage_map_start_chainage_end_chainage_idx" ON "user_chainage_map"("start_chainage", "end_chainage");
ALTER TABLE "user_chainage_map" ADD CONSTRAINT "user_chainage_map_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: policies
CREATE TABLE "policies" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(150),
    "module" VARCHAR(50) NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "condition" VARCHAR(500) NOT NULL,
    "condition_dsl" JSONB,
    "effect" "PolicyEffect" NOT NULL DEFAULT 'ALLOW',
    "priority" INTEGER NOT NULL DEFAULT 0,
    "description" VARCHAR(255),
    "category" VARCHAR(50),
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "version" INTEGER NOT NULL DEFAULT 1,
    "risk_level" VARCHAR(10),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "tenant_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "policies_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "policies_module_action_idx" ON "policies"("module", "action");
CREATE INDEX "policies_is_active_idx" ON "policies"("is_active");
CREATE INDEX "policies_priority_idx" ON "policies"("priority");
CREATE INDEX "policies_tenant_id_idx" ON "policies"("tenant_id");
CREATE INDEX "policies_category_idx" ON "policies"("category");
ALTER TABLE "policies" ADD CONSTRAINT "policies_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable: policy_templates
CREATE TABLE "policy_templates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(150) NOT NULL,
    "description" VARCHAR(500),
    "category" VARCHAR(50),
    "condition_dsl" JSONB NOT NULL,
    "module" VARCHAR(50),
    "action" VARCHAR(50),
    "tenant_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "policy_templates_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "policy_templates_tenant_id_idx" ON "policy_templates"("tenant_id");
CREATE INDEX "policy_templates_category_idx" ON "policy_templates"("category");

-- CreateTable: audit_logs
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID,
    "action" VARCHAR(50) NOT NULL,
    "module" VARCHAR(50) NOT NULL,
    "resource_id" UUID,
    "decision" VARCHAR(10) NOT NULL,
    "reason" VARCHAR(500),
    "ip_address" VARCHAR(45),
    "user_agent" VARCHAR(255),
    "tenant_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");
CREATE INDEX "audit_logs_module_action_idx" ON "audit_logs"("module", "action");
CREATE INDEX "audit_logs_decision_idx" ON "audit_logs"("decision");
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");
CREATE INDEX "audit_logs_module_action_decision_idx" ON "audit_logs"("module", "action", "decision");
CREATE INDEX "audit_logs_user_id_created_at_idx" ON "audit_logs"("user_id", "created_at");
CREATE INDEX "audit_logs_tenant_id_idx" ON "audit_logs"("tenant_id");
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Add missing indexes on existing tables
CREATE INDEX "roles_name_idx" ON "roles"("name");
CREATE INDEX "permissions_module_action_idx" ON "permissions"("module", "action");
CREATE INDEX "users_company_id_idx" ON "users"("company_id");
