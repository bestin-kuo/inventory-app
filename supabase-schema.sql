-- ============================================================
-- Inventory & Sales Monitor – Supabase Schema
-- Run this in Supabase SQL Editor to set up all tables,
-- RLS policies, and stock-adjustment triggers.
-- ============================================================

-- Enable realtime for the tables we'll create
-- (run after table creation via Supabase dashboard or CLI)

-- ============================================================
-- 1. SKUs
-- ============================================================
CREATE TABLE IF NOT EXISTS skus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  moq integer NOT NULL DEFAULT 0,
  lead_time_days integer NOT NULL DEFAULT 0,
  current_stock integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 2. Sales Orders
-- ============================================================
CREATE TABLE IF NOT EXISTS sales_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku_id uuid NOT NULL REFERENCES skus(id) ON DELETE CASCADE,
  po_number text NOT NULL,
  country text,
  quantity integer NOT NULL CHECK (quantity > 0),
  order_date date NOT NULL,
  etd date NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'shipped', 'delivered')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 3. Inbound Inventory
-- ============================================================
CREATE TABLE IF NOT EXISTS inbound_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku_id uuid NOT NULL REFERENCES skus(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  etd date NOT NULL,
  status text NOT NULL DEFAULT 'in_production'
    CHECK (status IN ('in_production', 'in_transit', 'received')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 4. updated_at trigger function
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_skus_updated_at
  BEFORE UPDATE ON skus
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_sales_orders_updated_at
  BEFORE UPDATE ON sales_orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_inbound_inventory_updated_at
  BEFORE UPDATE ON inbound_inventory
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- 5. Stock adjustment triggers
-- ============================================================

-- Sales orders: deduct stock when status becomes 'shipped'
CREATE OR REPLACE FUNCTION adjust_stock_on_sales_order()
RETURNS TRIGGER AS $$
BEGIN
  -- INSERT with shipped status: deduct
  IF TG_OP = 'INSERT' AND NEW.status = 'shipped' THEN
    UPDATE skus SET current_stock = current_stock - NEW.quantity
    WHERE id = NEW.sku_id;
    RETURN NEW;
  END IF;

  -- UPDATE: status changed
  IF TG_OP = 'UPDATE' THEN
    -- Changed TO shipped: deduct
    IF OLD.status != 'shipped' AND NEW.status = 'shipped' THEN
      UPDATE skus SET current_stock = current_stock - NEW.quantity
      WHERE id = NEW.sku_id;
    -- Changed FROM shipped to non-shipped: reverse deduction
    ELSIF OLD.status = 'shipped' AND NEW.status != 'shipped' THEN
      UPDATE skus SET current_stock = current_stock + OLD.quantity
      WHERE id = OLD.sku_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sales_order_stock_adjust
  AFTER INSERT OR UPDATE ON sales_orders
  FOR EACH ROW EXECUTE FUNCTION adjust_stock_on_sales_order();

-- Inbound inventory: add stock when status becomes 'received'
CREATE OR REPLACE FUNCTION adjust_stock_on_inbound()
RETURNS TRIGGER AS $$
BEGIN
  -- INSERT with received status: add
  IF TG_OP = 'INSERT' AND NEW.status = 'received' THEN
    UPDATE skus SET current_stock = current_stock + NEW.quantity
    WHERE id = NEW.sku_id;
    RETURN NEW;
  END IF;

  -- UPDATE: status changed
  IF TG_OP = 'UPDATE' THEN
    -- Changed TO received: add
    IF OLD.status != 'received' AND NEW.status = 'received' THEN
      UPDATE skus SET current_stock = current_stock + NEW.quantity
      WHERE id = NEW.sku_id;
    -- Changed FROM received to non-received: reverse addition
    ELSIF OLD.status = 'received' AND NEW.status != 'received' THEN
      UPDATE skus SET current_stock = current_stock - OLD.quantity
      WHERE id = OLD.sku_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER inbound_stock_adjust
  AFTER INSERT OR UPDATE ON inbound_inventory
  FOR EACH ROW EXECUTE FUNCTION adjust_stock_on_inbound();

-- ============================================================
-- 6. Row Level Security
-- ============================================================
ALTER TABLE skus ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE inbound_inventory ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read and write (team model)
CREATE POLICY "Authenticated users can read skus"
  ON skus FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert skus"
  ON skus FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update skus"
  ON skus FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can delete skus"
  ON skus FOR DELETE TO authenticated USING (true);

CREATE POLICY "Authenticated users can read sales_orders"
  ON sales_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert sales_orders"
  ON sales_orders FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update sales_orders"
  ON sales_orders FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can delete sales_orders"
  ON sales_orders FOR DELETE TO authenticated USING (true);

CREATE POLICY "Authenticated users can read inbound_inventory"
  ON inbound_inventory FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert inbound_inventory"
  ON inbound_inventory FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update inbound_inventory"
  ON inbound_inventory FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can delete inbound_inventory"
  ON inbound_inventory FOR DELETE TO authenticated USING (true);

-- ============================================================
-- 7. Enable Realtime (run in Supabase dashboard if needed)
-- ============================================================
-- ALTER PUBLICATION supabase_realtime ADD TABLE skus;
-- ALTER PUBLICATION supabase_realtime ADD TABLE sales_orders;
-- ALTER PUBLICATION supabase_realtime ADD TABLE inbound_inventory;
