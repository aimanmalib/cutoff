// Forge SQL schema (PRD §5.2), applied in order by migrationRunner. Rules from the Forge SQL limits page
// (docs/P0.md §4): no foreign keys (joins only, deletes do not cascade), one statement per query, idempotent DDL.
// Append new migrations at the end; never edit or reorder one that has shipped — installs record names as applied.
export interface Migration {
  name: string;
  ddl: string;
}

export const MIGRATIONS: readonly Migration[] = [
  {
    name: 'v001_create_supplier',
    ddl: `CREATE TABLE IF NOT EXISTS supplier (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  country CHAR(2) NOT NULL,
  is_sample TINYINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
)`,
  },
  {
    name: 'v002_create_plot_set',
    ddl: `CREATE TABLE IF NOT EXISTS plot_set (
  id VARCHAR(36) PRIMARY KEY,
  supplier_id VARCHAR(36) NOT NULL,
  commodity VARCHAR(40) NOT NULL,
  country CHAR(2) NOT NULL,
  period_from DATE NULL,
  period_to DATE NULL,
  file_sha256 CHAR(64) NOT NULL,
  plot_count INT NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL,
  is_sample TINYINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_plot_set_supplier (supplier_id)
)`,
  },
  {
    name: 'v003_create_plot',
    ddl: `CREATE TABLE IF NOT EXISTS plot (
  id VARCHAR(36) PRIMARY KEY,
  plot_set_id VARCHAR(36) NOT NULL,
  ref VARCHAR(100) NOT NULL,
  kind VARCHAR(10) NOT NULL,
  geometry LONGTEXT NOT NULL,
  area_ha DOUBLE NULL,
  checks TEXT NULL,
  screening TEXT NULL,
  KEY idx_plot_plot_set (plot_set_id)
)`,
  },
  {
    name: 'v004_create_shipment_link',
    ddl: `CREATE TABLE IF NOT EXISTS shipment_link (
  id VARCHAR(36) PRIMARY KEY,
  issue_id VARCHAR(32) NOT NULL,
  plot_set_id VARCHAR(36) NOT NULL,
  commodity VARCHAR(40) NOT NULL,
  quantity_kg DECIMAL(14,3) NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_shipment_link (issue_id, plot_set_id)
)`,
  },
  {
    name: 'v005_create_evidence',
    ddl: `CREATE TABLE IF NOT EXISTS evidence (
  id VARCHAR(36) PRIMARY KEY,
  plot_id VARCHAR(36) NOT NULL,
  note TEXT NULL,
  attachment_ref VARCHAR(100) NULL,
  reviewer_account_id VARCHAR(128) NOT NULL,
  reviewed_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_evidence_plot (plot_id)
)`,
  },
  {
    name: 'v006_create_audit_log',
    ddl: `CREATE TABLE IF NOT EXISTS audit_log (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  account_id VARCHAR(128) NULL,
  action VARCHAR(60) NOT NULL,
  subject VARCHAR(200) NULL,
  detail TEXT NULL,
  at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_audit_at (at)
)`,
  },
  {
    name: 'v007_create_screening_cache',
    ddl: `CREATE TABLE IF NOT EXISTS screening_cache (
  fingerprint CHAR(64) PRIMARY KEY,
  layer VARCHAR(40) NOT NULL,
  result TEXT NOT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
)`,
  },
  {
    name: 'v008_create_plot_set_file',
    ddl: `CREATE TABLE IF NOT EXISTS plot_set_file (
  plot_set_id VARCHAR(36) PRIMARY KEY,
  findings TEXT NULL
)`,
  },
  {
    name: 'v009_create_setting',
    ddl: `CREATE TABLE IF NOT EXISTS setting (
  name VARCHAR(60) PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
)`,
  },
];

/** Tables the schema creates, in migration order (used by the probe and tests). */
export function tableNames(migrations: readonly Migration[] = MIGRATIONS): string[] {
  return migrations.map((m) => /CREATE TABLE IF NOT EXISTS (\w+)/.exec(m.ddl)?.[1] ?? '').filter(Boolean);
}
