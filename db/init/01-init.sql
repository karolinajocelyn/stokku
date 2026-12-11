-- Dijalankan OTOMATIS oleh Postgres hanya saat volume data masih kosong.
-- Password app_user dibaca dari environment DB_PASSWORD; tidak disimpan di repository.
-- Jangan hapus volume database berisi data hanya untuk menerapkan perubahan init SQL.

-- Role aplikasi: BUKAN superuser dan BUKAN pemilik tabel, supaya Row-Level Security berlaku.
\getenv app_db_password DB_PASSWORD
CREATE ROLE app_user LOGIN PASSWORD :'app_db_password';

CREATE DATABASE auth_db;
CREATE DATABASE inventory_db;

-- ================= auth_db: identitas & tenant =================
\connect auth_db

CREATE TABLE tenants (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  slug          text NOT NULL UNIQUE,
  plan          text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  status        text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  logo_url      text,
  primary_color text NOT NULL DEFAULT '#2563eb',
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid REFERENCES tenants(id) ON DELETE CASCADE,  -- NULL hanya untuk superadmin
  name          text NOT NULL,
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role          text NOT NULL CHECK (role IN ('superadmin', 'owner', 'staff')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK ((role = 'superadmin') = (tenant_id IS NULL))
);
CREATE INDEX ON users (tenant_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;

-- ================= inventory_db: data bisnis per tenant =================
\connect inventory_db

CREATE TABLE categories (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  name      text NOT NULL,
  UNIQUE (tenant_id, name),
  UNIQUE (tenant_id, id)
);

CREATE TABLE products (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL,
  category_id uuid,
  sku         text NOT NULL,
  name        text NOT NULL,
  price       numeric(12,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  stock       integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, sku),
  UNIQUE (tenant_id, id),
  -- FK komposit: produk toko A tidak mungkin menunjuk kategori toko B
  FOREIGN KEY (tenant_id, category_id) REFERENCES categories (tenant_id, id)
);

CREATE TABLE stock_movements (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  uuid NOT NULL,
  product_id uuid NOT NULL,
  type       text NOT NULL CHECK (type IN ('IN', 'OUT')),
  qty        integer NOT NULL CHECK (qty > 0),
  note       text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, product_id) REFERENCES products (tenant_id, id) ON DELETE CASCADE
);

CREATE INDEX ON products (tenant_id, created_at);
CREATE INDEX ON stock_movements (tenant_id, created_at);

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;

-- Row-Level Security: database sendiri yang menyaring baris per tenant.
-- Jika app.tenant_id belum di-set, hasilnya NULL -> 0 baris (aman, tidak bocor).
ALTER TABLE categories      ENABLE ROW LEVEL SECURITY;
ALTER TABLE products        ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON categories
  USING      (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);
CREATE POLICY tenant_isolation ON products
  USING      (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);
CREATE POLICY tenant_isolation ON stock_movements
  USING      (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);
