-- ShrinkSmart — required Delta table schema
-- Target: <catalog>.<schema> in the customer workspace (reference impl: cchang_demo.shrinksmart)
-- Generated from the ShrinkSmart app data contract. Field names and types are
-- load-bearing: the app queries these tables by name via AppKit analytics.

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.agentic_alerts (
  `id` STRING COMMENT '',
  `store_id` STRING COMMENT '',
  `domain` STRING COMMENT '',
  `severity` STRING COMMENT '',
  `title` STRING COMMENT '',
  `eta` STRING COMMENT '',
  `problem` STRING COMMENT '',
  `diagnosis` STRING COMMENT '',
  `actions` ARRAY<STRUCT<`label` STRING, `icon` STRING>> COMMENT '',
  `valueAtRisk` BIGINT COMMENT '',
  `confirmLabel` STRING COMMENT '',
  `resolutionNote` STRING COMMENT '',
  `department_id` STRING COMMENT '',
  `linkTo` STRING COMMENT '',
  `meta` STRUCT<`coolerId` STRING, `movedToId` STRING, `movedToName` STRING> COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.center_products (
  `id` STRING COMMENT '',
  `name` STRING COMMENT '',
  `unit_cost` DOUBLE COMMENT '',
  `pull_category` STRING COMMENT '',
  `supplier_id` STRING COMMENT '',
  `product_group` STRING COMMENT '',
  `pull_weight` DOUBLE COMMENT '',
  `supplier_name` STRING COMMENT '',
  `brand_name` STRING COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.coolers (
  `id` STRING COMMENT '',
  `store_id` STRING COMMENT '',
  `name` STRING COMMENT '',
  `zone` STRING COMMENT '',
  `type` STRING COMMENT '',
  `low` BIGINT COMMENT '',
  `high` BIGINT COMMENT '',
  `temp` BIGINT COMMENT '',
  `status` STRING COMMENT '',
  `rising` BOOLEAN COMMENT '',
  `valueAtRisk` BIGINT COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.dept_leads (
  `department_id` STRING COMMENT '',
  `lead_name` STRING COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.fresh_items (
  `department_id` STRING COMMENT '',
  `name` STRING COMMENT '',
  `unit_cost` DOUBLE COMMENT '',
  `supplier_id` STRING COMMENT '',
  `product_group` STRING COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.ingredients (
  `id` STRING COMMENT '',
  `name` STRING COMMENT '',
  `unit` STRING COMMENT '',
  `unit_cost` DOUBLE COMMENT '',
  `supplier_id` STRING COMMENT '',
  `product_group` STRING COMMENT '',
  `supplier_name` STRING COMMENT '',
  `brand_name` STRING COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.markdown_config (
  `departmentDefaults` STRUCT<`meat` ARRAY<STRUCT<`markdown_pct` BIGINT, `assumed_hours_to_sell` DOUBLE, `last_updated` STRING>>, `bakery` ARRAY<STRUCT<`markdown_pct` BIGINT, `assumed_hours_to_sell` BIGINT, `last_updated` STRING>>, `deli` ARRAY<STRUCT<`markdown_pct` BIGINT, `assumed_hours_to_sell` DOUBLE, `last_updated` STRING>>, `produce` ARRAY<STRUCT<`markdown_pct` BIGINT, `assumed_hours_to_sell` BIGINT, `last_updated` STRING>>, `seafood` ARRAY<STRUCT<`markdown_pct` BIGINT, `assumed_hours_to_sell` DOUBLE, `last_updated` STRING>>> COMMENT '',
  `itemOverrides` STRUCT<`md-deli-tender` STRUCT<`useDefault` BOOLEAN, `tiers` ARRAY<STRUCT<`markdown_pct` BIGINT, `assumed_hours_to_sell` DOUBLE, `last_updated` STRING>>>, `md-deli-italian` STRUCT<`useDefault` BOOLEAN, `tiers` ARRAY<STRUCT<`markdown_pct` BIGINT, `assumed_hours_to_sell` BIGINT, `last_updated` STRING>>>, `md-bak-sourdough` STRUCT<`useDefault` BOOLEAN, `tiers` ARRAY<STRUCT<`markdown_pct` BIGINT, `assumed_hours_to_sell` DOUBLE, `last_updated` STRING>>>> COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.markdown_events (
  `id` STRING COMMENT '',
  `store_id` STRING COMMENT '',
  `department_id` STRING COMMENT '',
  `item_name` STRING COMMENT '',
  `product_id` STRING COMMENT '',
  `supplier_id` STRING COMMENT '',
  `supplier_name` STRING COMMENT '',
  `brand_name` STRING COMMENT '',
  `product_group` STRING COMMENT '',
  `markdown_pct` BIGINT COMMENT '',
  `qty` BIGINT COMMENT '',
  `unit_cost` DOUBLE COMMENT '',
  `cost_value` DOUBLE COMMENT '',
  `reason` STRING COMMENT '',
  `timestamp` TIMESTAMP COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.markdown_items (
  `id` STRING COMMENT '',
  `store_id` STRING COMMENT '',
  `department_id` STRING COMMENT '',
  `name` STRING COMMENT '',
  `product_id` STRING COMMENT '',
  `unit_price` DOUBLE COMMENT '',
  `unit_cost` DOUBLE COMMENT '',
  `qty_remaining` BIGINT COMMENT '',
  `close_hour` BIGINT COMMENT '',
  `shelf_life_cutoff_hour` BIGINT COMMENT '',
  `full_price_velocity` DOUBLE COMMENT '',
  `reference_qty` BIGINT COMMENT '',
  `note` STRING COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.markdown_outcomes (
  `item_id` STRING COMMENT '',
  `markdown_pct` BIGINT COMMENT '',
  `observed_avg_hours` DOUBLE COMMENT '',
  `count` BIGINT COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.prep_windows (
  `key` STRING COMMENT '',
  `department_id` STRING COMMENT '',
  `label` STRING COMMENT '',
  `startHour` BIGINT COMMENT '',
  `endHour` BIGINT COMMENT '',
  `readyByHour` DOUBLE COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.products (
  `id` STRING COMMENT '',
  `department_id` STRING COMMENT '',
  `name` STRING COMMENT '',
  `unit_price` DOUBLE COMMENT '',
  `unit_cost` DOUBLE COMMENT '',
  `bom` ARRAY<STRUCT<`ingredient_id` STRING, `recipe_spec_qty` DOUBLE, `spec_note` STRING, `prep_action` STRING>> COMMENT '',
  `dayparts` ARRAY<STRUCT<`windowKey` STRING, `forecasted_qty` BIGINT, `sold_qty` BIGINT>> COMMENT '',
  `supplier_id` STRING COMMENT '',
  `product_group` STRING COMMENT '',
  `supplier_name` STRING COMMENT '',
  `brand_name` STRING COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.schedules (
  `id` STRING COMMENT '',
  `department_id` STRING COMMENT '',
  `label` STRING COMMENT '',
  `detail` STRING COMMENT '',
  `readyByHour` DOUBLE COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.shrink_events (
  `id` STRING COMMENT '',
  `store_id` STRING COMMENT '',
  `department_id` STRING COMMENT '',
  `item_name` STRING COMMENT '',
  `supplier_id` STRING COMMENT '',
  `supplier_name` STRING COMMENT '',
  `brand_name` STRING COMMENT '',
  `product_group` STRING COMMENT '',
  `detection` STRING COMMENT '',
  `received_qty` BIGINT COMMENT '',
  `sold_qty` BIGINT COMMENT '',
  `on_hand_qty` BIGINT COMMENT '',
  `calculated_shrink_qty` BIGINT COMMENT '',
  `unit_cost` DOUBLE COMMENT '',
  `calculated_shrink_value` DOUBLE COMMENT '',
  `shrink_qty` BIGINT COMMENT '',
  `shrink_category` STRING COMMENT '',
  `reason_code` STRING COMMENT '',
  `notes` STRING COMMENT '',
  `timestamp` TIMESTAMP COMMENT '',
  `product_id` STRING COMMENT '',
  `produced_qty` BIGINT COMMENT '',
  `pull_location` STRING COMMENT '',
  `pull_category` STRING COMMENT '',
  `logged_by` STRING COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.stores (
  `id` STRING COMMENT '',
  `name` STRING COMMENT '',
  `city` STRING COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.suppliers (
  `id` STRING COMMENT '',
  `name` STRING COMMENT '',
  `brand` STRING COMMENT ''
);

CREATE TABLE IF NOT EXISTS {catalog}.{schema}.yield_tracks (
  `department_id` STRING COMMENT '',
  `item` STRING COMMENT '',
  `target_pct` DOUBLE COMMENT '',
  `actual_pct` DOUBLE COMMENT '',
  `processed_lb` BIGINT COMMENT '',
  `unit_cost` DOUBLE COMMENT ''
);
