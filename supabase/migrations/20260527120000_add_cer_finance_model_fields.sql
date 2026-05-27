-- Adds financial model parameters and cached KPIs to cer_finance.
-- These power the CER financial model (NPV / IRR / Payback at project,
-- investor, and member levels). KPIs are denormalised so the Dashboard
-- can render immediately without recomputing on every page load.

ALTER TABLE cer_finance
  ADD COLUMN IF NOT EXISTS opex_eur_y1 numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS pnrr_grant_eur numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS energy_price_growth_pct numeric DEFAULT 2.0,
  ADD COLUMN IF NOT EXISTS opex_inflation_pct numeric DEFAULT 2.0,
  ADD COLUMN IF NOT EXISTS pv_degradation_pct numeric DEFAULT 0.5,
  ADD COLUMN IF NOT EXISTS residual_value_pct numeric DEFAULT 10,
  ADD COLUMN IF NOT EXISTS inverter_replacement_year integer DEFAULT 12,
  ADD COLUMN IF NOT EXISTS inverter_replacement_cost numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS pz_revenue_assignment text DEFAULT 'producer',
  ADD COLUMN IF NOT EXISTS energy_retail_price_eur_per_kwh numeric DEFAULT 0.25,
  ADD COLUMN IF NOT EXISTS kpi_npv_eur numeric,
  ADD COLUMN IF NOT EXISTS kpi_irr_pct numeric,
  ADD COLUMN IF NOT EXISTS kpi_payback_years numeric,
  ADD COLUMN IF NOT EXISTS kpi_computed_at timestamptz;

COMMENT ON COLUMN cer_finance.opex_eur_y1 IS 'Annual OPEX in year 1, defaults to 1.5% of capex when unset';
COMMENT ON COLUMN cer_finance.pnrr_grant_eur IS 'PNRR grant in EUR, separate from grant_capex_eur for traceability';
COMMENT ON COLUMN cer_finance.pz_revenue_assignment IS 'Who receives PZ (surplus sale) revenue: producer (default), investors, or members';
COMMENT ON COLUMN cer_finance.energy_retail_price_eur_per_kwh IS 'Retail bill price used to convert EC allocations to € savings for members';
COMMENT ON COLUMN cer_finance.kpi_computed_at IS 'Cache timestamp of last financial model run';
