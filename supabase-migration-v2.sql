-- ============================================================
-- Migration v2: Factory field, auto-status tracking, scheduled job
-- Run this in Supabase SQL Editor
-- ============================================================

-- 1. Add factory column to skus
ALTER TABLE skus ADD COLUMN IF NOT EXISTS factory text;

-- 2. Add auto_updated_at tracking columns
ALTER TABLE sales_orders ADD COLUMN IF NOT EXISTS auto_updated_at timestamptz;
ALTER TABLE inbound_inventory ADD COLUMN IF NOT EXISTS auto_updated_at timestamptz;

-- ============================================================
-- 3. Update stock adjustment trigger for sales orders
--    Now handles pending → delivered (auto-update path) in
--    addition to the original pending → shipped path.
-- ============================================================
CREATE OR REPLACE FUNCTION adjust_stock_on_sales_order()
RETURNS TRIGGER AS $$
BEGIN
  -- INSERT: deduct if creating directly as shipped or delivered
  IF TG_OP = 'INSERT' AND NEW.status IN ('shipped', 'delivered') THEN
    UPDATE skus SET current_stock = current_stock - NEW.quantity
    WHERE id = NEW.sku_id;
    RETURN NEW;
  END IF;

  -- UPDATE: only act on status transitions
  IF TG_OP = 'UPDATE' THEN
    -- Transitioning INTO a "stock deducted" state (shipped or delivered)
    IF OLD.status NOT IN ('shipped', 'delivered') AND NEW.status IN ('shipped', 'delivered') THEN
      UPDATE skus SET current_stock = current_stock - NEW.quantity
      WHERE id = NEW.sku_id;
    -- Transitioning OUT OF a "stock deducted" state back to pending
    ELSIF OLD.status IN ('shipped', 'delivered') AND NEW.status NOT IN ('shipped', 'delivered') THEN
      UPDATE skus SET current_stock = current_stock + OLD.quantity
      WHERE id = OLD.sku_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 4. Scheduled auto-status update function (called by pg_cron)
--    Sales orders:  pending        → delivered  when ETD < today
--    Inbound:       in_production  → received   when ETD < today
--                   in_transit     → received   when ETD < today
-- ============================================================
CREATE OR REPLACE FUNCTION auto_update_status_by_etd()
RETURNS void AS $$
BEGIN
  -- Sales orders: pending → delivered
  UPDATE sales_orders
  SET status = 'delivered',
      auto_updated_at = now()
  WHERE status = 'pending'
    AND etd < CURRENT_DATE;

  -- Inbound: in_production or in_transit → received
  UPDATE inbound_inventory
  SET status = 'received',
      auto_updated_at = now()
  WHERE status IN ('in_production', 'in_transit')
    AND etd < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- 5. Schedule the job with pg_cron (runs daily at midnight UTC)
--    If pg_cron is not enabled, go to:
--    Supabase Dashboard → Database → Extensions → enable pg_cron
-- ============================================================
SELECT cron.schedule(
  'auto-status-update-by-etd',   -- job name (unique)
  '0 0 * * *',                   -- cron: midnight UTC daily
  'SELECT auto_update_status_by_etd()'
);
