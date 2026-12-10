# ShrinkSmart — Data Contract

ShrinkSmart reads every screen from a small set of Delta tables. This document is
the contract your data engineers can implement against: stand the tables up with
[`schema.sql`](./schema.sql) (substituting your `{catalog}.{schema}`), load them
with your production feeds, and the app — and any Genie space pointed at the same
schema — works unchanged.

**Reference implementation:** `cchang_demo.shrinksmart` on our demo workspace,
populated with synthetic data that mirrors this contract.

## How the app uses the data

| Layer | Tables | Notes |
|---|---|---|
| Event history (facts) | `shrink_events`, `markdown_events` | Powers every KPI, trend, drill-down, and the chat grounding context |
| Operational state | `markdown_items`, `coolers`, `agentic_alerts` | "Live" store state — markdown candidates, IoT cooler temps, AI alerts |
| Reference / master data | `stores`, `suppliers`, `products`, `ingredients`, `fresh_items`, `center_products`, `prep_windows`, `schedules`, `yield_tracks`, `dept_leads` | Recipes (BOMs), catalogs, prep planning, org |
| Configuration | `markdown_config`, `markdown_outcomes` | Markdown tier engine settings + observed sell-through outcomes |

## Event tables

### `shrink_events` — one row per detected/logged shrink event

The core fact table. Fresh departments (deli, bakery, meat, seafood, produce)
derive events from POS + inventory feeds (`detection = 'calculated'`); Center
Store rows are associate-logged expiration-walk pulls (`detection = 'logged'`).

| Column | Type | Meaning |
|---|---|---|
| `id` | STRING | Event key (`sk-…`) |
| `store_id` | STRING | FK → `stores.id` |
| `department_id` | STRING | deli / bakery / meat / produce / seafood / center |
| `item_name` | STRING | Display name |
| `product_id` | STRING (nullable) | FK → `products.id` / `fresh_items` where applicable |
| `supplier_id` / `supplier_name` / `brand_name` / `product_group` | STRING | Supplier attribution — drives the Supplier Analytics page |
| `detection` | STRING | `calculated` (feed-derived) or `logged` (expiration walk) |
| `received_qty` / `sold_qty` / `on_hand_qty` | BIGINT | Source-feed quantities behind the shrink calculation |
| `produced_qty` | BIGINT (nullable) | Units produced (production departments only) |
| `calculated_shrink_qty` / `shrink_qty` | BIGINT | Derived shrink units (system-calculated and logged) |
| `calculated_shrink_value` | DOUBLE | `shrink_qty × unit_cost` — the dollar figure every KPI rolls up |
| `unit_cost` | DOUBLE | Per-unit cost |
| `shrink_category` | STRING (nullable) | Root-cause category — **NULL = awaiting lead review** (fills the "Needs Review" queue) |
| `reason_code` | STRING (nullable) | Category code mirrored for filtering |
| `notes` | STRING (nullable) | Lead-added context |
| `pull_location` / `pull_category` / `logged_by` | STRING (nullable) | Center Store expiration-walk fields (`detection = 'logged'`) |
| `timestamp` | TIMESTAMP | Event time |

### `markdown_events` — one row per markdown action (trends ledger)

| Column | Type | Meaning |
|---|---|---|
| `id` | STRING | Event key (`mde-…`) |
| `store_id` / `department_id` | STRING | Dimensions |
| `item_name` / `product_id` / `product_group` | STRING | Item identity |
| `supplier_id` / `supplier_name` / `brand_name` | STRING | Attribution — chronic-markdown-by-supplier analysis |
| `markdown_pct` | BIGINT | Discount applied |
| `qty` | BIGINT | Units marked down |
| `unit_cost` / `cost_value` | DOUBLE | Cost and `qty × unit_cost` margin given away |
| `reason` | STRING | Why (e.g. `close-of-day`) |
| `timestamp` | TIMESTAMP | Event time |

## Operational state

### `markdown_items` — live markdown candidates (one row per item per store)

`qty_remaining`, `close_hour`, `shelf_life_cutoff_hour`, `full_price_velocity`
(units/hr at full price), `reference_qty` (typical lot size — anchors
hours-to-sell-through config), optional `note`.

### `coolers` — IoT-monitored refrigeration (Cold Chain page)

`store_id`, `name`, `zone` (sales/backroom), `type`, `low`/`high` temp band,
current `temp`, `status` (ok/warning/critical), `rising`, `valueAtRisk` ($).

### `agentic_alerts` — cross-domain AI alerts (AI Action Center)

`domain` (cold-chain / shrink / markdown / supplier …), `severity`, narrative
fields (`problem`, `diagnosis`, `eta`), `actions` (array of `{label, icon}`),
optional `meta` (e.g. cooler move instructions), `resolved` flag.

## Reference / master data

- **`stores`** — `id`, `name`, `city`
- **`suppliers`** — `id`, `name`, `brand`
- **`ingredients`** — prep ingredients: `unit`, `unit_cost`, supplier attribution
- **`products`** — finished goods with recipes: `bom` (ARRAY of
  `{ingredient_id, recipe_spec_qty, spec_note, prep_action}`) and `dayparts`
  (ARRAY of `{windowKey, forecasted_qty, sold_qty}`) — powers prep planning
- **`fresh_items`** — fresh-department catalog rows (`department_id` = meat /
  seafood / produce, plus name, unit_cost, supplier attribution)
- **`center_products`** — Center Store packaged goods: `pull_category`,
  `pull_weight` (relative expiration-walk frequency)
- **`prep_windows`** — daypart windows: `key`, `department_id`, `label`,
  `startHour`/`endHour`/`readyByHour` (24h decimal)
- **`schedules`** — cut/replenishment tasks per department
- **`yield_tracks`** — production yield tracking rows
- **`dept_leads`** — `department_id` → `lead_name`

## Configuration

- **`markdown_config`** — single row: `departmentDefaults` (per-department
  markdown tiers: `markdown_pct`, `assumed_hours_to_sell`, `last_updated`) and
  `itemOverrides` (per-item tier overrides + `useDefault` flag). Editable from
  the app's Markdown Settings page.
- **`markdown_outcomes`** — observed sell-through per item and discount
  (`item_id`, `markdown_pct`, `observed_avg_hours`, `count`) — grounds tier
  recommendations in history.

## Notes for implementation

- **Types are load-bearing.** Column names mirror the app's TypeScript
  interfaces; keep them exact.
- **Nullable semantics matter**: `shrink_category IS NULL` is what populates
  the Needs Review queue; a fully-categorized feed empties it.
- **`shrink_events` is read whole-store.** The reference deployment splits
  reads per store to stay under the AppKit analytics payload cap (~1 MB per
  query result); a production deployment would aggregate server-side or
  filter by store.
- **Timestamps** are ISO-8601 (`TIMESTAMP` type in the DDL).
