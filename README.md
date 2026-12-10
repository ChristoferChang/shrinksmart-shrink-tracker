# ShrinkSmart

Shrink tracker demo for grocery retail, built on [AppKit](https://developers.databricks.com/docs/appkit/v0/): React, TypeScript, Tailwind CSS, and an on-behalf-of LLM chat panel.

**Data:** every screen reads from Delta tables via the AppKit analytics plugin —
no compiled-in demo data at runtime. The reference deployment uses
`cchang_demo.shrinksmart` on our demo workspace with synthetic data.

## Deploying with your own data

Three values connect the app to your warehouse, catalog, and schema — see
[`docs/DEPLOY.md`](./docs/DEPLOY.md) for the full walkthrough:

1. **Catalog + schema** — one line in [`client/src/config.ts`](./client/src/config.ts):
   `export const TARGET_SCHEMA = 'your_catalog.your_schema'`. Every query
   resolves its tables from this value at runtime.
2. **SQL warehouse** — set at deploy time (no file edit needed):
   `databricks apps deploy --var="sql_warehouse_id=<your-warehouse-id>"`
3. **Table schemas + grants** — create your tables from
   [`docs/schema/schema.sql`](./docs/schema/schema.sql) (contract documented in
   [`docs/schema/README.md`](./docs/schema/README.md)), then grant the app's
   service principal `USE CATALOG` / `USE SCHEMA` / `SELECT` before first deploy.

## Required tables & data contract

Create these tables in your `TARGET_SCHEMA` (DDL in [`docs/schema/schema.sql`](./docs/schema/schema.sql); full nested type expansions there). Column names and types are load-bearing — the app queries them by name. Sample rows are from the synthetic reference data.

### `shrink_events`
*core fact — one row per detected/logged shrink event*

- `id` — STRING
- `store_id` — STRING
- `department_id` — STRING
- `item_name` — STRING
- `supplier_id` — STRING
- `supplier_name` — STRING
- `brand_name` — STRING
- `product_group` — STRING
- `detection` — STRING
- `received_qty` — BIGINT
- `sold_qty` — BIGINT
- `on_hand_qty` — BIGINT
- `calculated_shrink_qty` — BIGINT
- `unit_cost` — DOUBLE
- `calculated_shrink_value` — DOUBLE
- `shrink_qty` — BIGINT
- `shrink_category` — STRING
- `reason_code` — STRING
- `notes` — STRING
- `timestamp` — TIMESTAMP
- `product_id` — STRING
- `produced_qty` — BIGINT
- `pull_location` — STRING
- `pull_category` — STRING
- `logged_by` — STRING

**Sample row:**
```json
{
 "id": "sk-00000",
 "store_id": "store-1288",
 "department_id": "meat",
 "item_name": "Ribeye Steak",
 "supplier_id": "primecut",
 "supplier_name": "PrimeCut Meats",
 "brand_name": "PrimeCut",
 "product_group": "Ribeye",
 "detection": "calculated",
 "received_qty": 31,
 "sold_qty": 27,
 "on_hand_qty": 2,
 "calculated_shrink_qty": 2,
 "unit_cost": 14.99,
 "calculated_shrink_value": 29.98,
 "shrink_qty": 2,
 "shrink_category": "spoilage_expiration",
 "reason_code": "spoilage_expiration",
 "notes": null,
 "timestamp": "2026-10-15T21:56:00.000Z",
 "product_id": null,
 "produced_qty": null,
 "pull_location": null,
 "pull_category": null,
 "logged_by": null
}
```

### `markdown_events`
*fact — one row per markdown action (trends ledger)*

- `id` — STRING
- `store_id` — STRING
- `department_id` — STRING
- `item_name` — STRING
- `product_id` — STRING
- `supplier_id` — STRING
- `supplier_name` — STRING
- `brand_name` — STRING
- `product_group` — STRING
- `markdown_pct` — BIGINT
- `qty` — BIGINT
- `unit_cost` — DOUBLE
- `cost_value` — DOUBLE
- `reason` — STRING
- `timestamp` — TIMESTAMP

**Sample row:**
```json
{
 "id": "md-00000",
 "store_id": "store-1288",
 "department_id": "bakery",
 "item_name": "Artisan Sourdough",
 "product_id": "bak-sourdough",
 "supplier_id": "hearthstone",
 "supplier_name": "Bakery Source Co",
 "brand_name": "HearthStone",
 "product_group": "Artisan Sourdough",
 "markdown_pct": 30,
 "qty": 5,
 "unit_cost": 1.4,
 "cost_value": 7.0,
 "reason": "day-old",
 "timestamp": "2026-10-15T23:59:00.000Z"
}
```

### `markdown_items`
*live markdown candidates per store*

- `id` — STRING
- `store_id` — STRING
- `department_id` — STRING
- `name` — STRING
- `product_id` — STRING
- `unit_price` — DOUBLE
- `unit_cost` — DOUBLE
- `qty_remaining` — BIGINT
- `close_hour` — BIGINT
- `shelf_life_cutoff_hour` — BIGINT
- `full_price_velocity` — DOUBLE
- `reference_qty` — BIGINT
- `note` — STRING

**Sample row:**
```json
{
 "id": "md-deli-tender",
 "store_id": "store-1288",
 "department_id": "deli",
 "name": "Chicken Tender Sub (grab & go)",
 "product_id": "deli-tender",
 "unit_price": 6.99,
 "unit_cost": 2.8,
 "qty_remaining": 5,
 "close_hour": 20,
 "shelf_life_cutoff_hour": 20,
 "full_price_velocity": 1.1,
 "reference_qty": 5,
 "note": null
}
```

### `coolers`
*IoT-monitored refrigeration units (Cold Chain page)*

- `id` — STRING
- `store_id` — STRING
- `name` — STRING
- `zone` — STRING
- `type` — STRING
- `low` — BIGINT
- `high` — BIGINT
- `temp` — BIGINT
- `status` — STRING
- `rising` — BOOLEAN
- `valueAtRisk` — BIGINT

**Sample row:**
```json
{
 "id": "meat-4",
 "store_id": "store-1288",
 "name": "Meat Dept Display #4",
 "zone": "sales",
 "type": "fridge",
 "low": 32,
 "high": 36,
 "temp": 41,
 "status": "critical",
 "rising": "true",
 "valueAtRisk": 8450
}
```

### `agentic_alerts`
*cross-domain AI alerts (AI Action Center)*

- `id` — STRING
- `store_id` — STRING
- `domain` — STRING
- `severity` — STRING
- `title` — STRING
- `eta` — STRING
- `problem` — STRING
- `diagnosis` — STRING
- `actions` — ARRAY\<STRUCT\>
- `valueAtRisk` — BIGINT
- `confirmLabel` — STRING
- `resolutionNote` — STRING
- `department_id` — STRING
- `linkTo` — STRING
- `meta` — STRUCT

**Sample row:**
```json
{
 "id": "ac-1288-coldchain-meat4",
 "store_id": "store-1288",
 "domain": "cold-chain",
 "severity": "critical",
 "title": "Meat Dept Display #4",
 "eta": "~4h to spoilage",
 "problem": "Meat Dept Display #4 temperature rising. Estimated time to spoilage: 4 hours.",
 "diagnosis": "Cross-referenced inventory: $8,450 of Premium Beef at risk. Backroom Walk-in #2 has sufficient space to receive product.",
 "actions": [
  {
   "label": "Dispatch alert to Meat Manager handheld",
   "icon": "phone"
  },
  {
   "label": "Submit priority work order to refrigeration vendor",
   "icon": "wrench"
  }
 ],
 "valueAtRisk": 8450,
 "confirmLabel": "Confirm Product Moved to Backroom",
 "resolutionNote": "Premium Beef moved to Backroom Walk-in #2. Shrink prevented while the vendor repairs the unit.",
 "department_id": "meat",
 "linkTo": "/cold-chain",
 "meta": {
  "coolerId": "meat-4",
  "movedToId": "walkin-2",
  "movedToName": "Backroom Walk-in #2"
 }
}
```

### `stores`
*store dimension*

- `id` — STRING
- `name` — STRING
- `city` — STRING

**Sample row:**
```json
{
 "id": "store-1288",
 "name": "Store #1288",
 "city": "Lakeland, FL"
}
```

### `suppliers`
*supplier/brand dimension*

- `id` — STRING
- `name` — STRING
- `brand` — STRING

**Sample row:**
```json
{
 "id": "greenline",
 "name": "GreenLine Farms",
 "brand": "GreenLine"
}
```

### `products`
*finished goods with recipes (BOM + daypart forecasts)*

- `id` — STRING
- `department_id` — STRING
- `name` — STRING
- `unit_price` — DOUBLE
- `unit_cost` — DOUBLE
- `bom` — ARRAY\<STRUCT\>
- `dayparts` — ARRAY\<STRUCT\>
- `supplier_id` — STRING
- `product_group` — STRING
- `supplier_name` — STRING
- `brand_name` — STRING

**Sample row:**
```json
{
 "id": "deli-tender",
 "department_id": "deli",
 "name": "Chicken Tender Sub",
 "unit_price": 6.99,
 "unit_cost": 2.8,
 "bom": [
  {
   "ingredient_id": "chicken_tenders",
   "recipe_spec_qty": 0.3,
   "spec_note": "5 oz fried tenders per sub",
   "prep_action": "fried"
  },
  {
   "ingredient_id": "sub_roll",
   "recipe_spec_qty": 1.0,
   "spec_note": "1 roll per sub",
   "prep_action": "staged"
  },
  "\u2026 +3 more"
 ],
 "dayparts": [
  {
   "windowKey": "deli-lunch",
   "forecasted_qty": 47,
   "sold_qty": 56
  },
  {
   "windowKey": "deli-afternoon",
   "forecasted_qty": 12,
   "sold_qty": 14
  },
  "\u2026 +1 more"
 ],
 "supplier_id": "delisupply",
 "product_group": "Chicken Tender Sub",
 "supplier_name": "Deli Supply Partners",
 "brand_name": "Boars Choice"
}
```

### `ingredients`
*prep ingredients*

- `id` — STRING
- `name` — STRING
- `unit` — STRING
- `unit_cost` — DOUBLE
- `supplier_id` — STRING
- `product_group` — STRING
- `supplier_name` — STRING
- `brand_name` — STRING

**Sample row:**
```json
{
 "id": "turkey",
 "name": "Turkey breast",
 "unit": "lb",
 "unit_cost": 8.99,
 "supplier_id": "delisupply",
 "product_group": "Turkey breast",
 "supplier_name": "Deli Supply Partners",
 "brand_name": "Boars Choice"
}
```

### `fresh_items`
*fresh-department catalog (meat/seafood/produce)*

- `department_id` — STRING
- `name` — STRING
- `unit_cost` — DOUBLE
- `supplier_id` — STRING
- `product_group` — STRING

**Sample row:**
```json
{
 "department_id": "meat",
 "name": "Ribeye Steak",
 "unit_cost": 14.99,
 "supplier_id": "primecut",
 "product_group": "Ribeye"
}
```

### `center_products`
*Center Store packaged goods*

- `id` — STRING
- `name` — STRING
- `unit_cost` — DOUBLE
- `pull_category` — STRING
- `supplier_id` — STRING
- `product_group` — STRING
- `pull_weight` — DOUBLE
- `supplier_name` — STRING
- `brand_name` — STRING

**Sample row:**
```json
{
 "id": "cs-wheat",
 "name": "Wheat Sandwich Bread",
 "unit_cost": 2.49,
 "pull_category": "Bread",
 "supplier_id": "sunrise",
 "product_group": "Sandwich Bread",
 "pull_weight": 10.0,
 "supplier_name": "Sunrise Baking Co",
 "brand_name": "Sunrise"
}
```

### `prep_windows`
*daypart prep windows*

- `key` — STRING
- `department_id` — STRING
- `label` — STRING
- `startHour` — BIGINT
- `endHour` — BIGINT
- `readyByHour` — DOUBLE

**Sample row:**
```json
{
 "key": "deli-lunch",
 "department_id": "deli",
 "label": "Lunch rush",
 "startHour": 11,
 "endHour": 14,
 "readyByHour": 10.75
}
```

### `schedules`
*cut/replenishment schedules*

- `id` — STRING
- `department_id` — STRING
- `label` — STRING
- `detail` — STRING
- `readyByHour` — DOUBLE

**Sample row:**
```json
{
 "id": "m1",
 "department_id": "meat",
 "label": "Ribeye \u2014 portion 42 lb to 12 oz steaks",
 "detail": "Target yield \u2265 92% \u00b7 flag if trending below",
 "readyByHour": 6.5
}
```

### `yield_tracks`
*production yield tracking*

- `department_id` — STRING
- `item` — STRING
- `target_pct` — DOUBLE
- `actual_pct` — DOUBLE
- `processed_lb` — BIGINT
- `unit_cost` — DOUBLE

**Sample row:**
```json
{
 "department_id": "meat",
 "item": "Ribeye",
 "target_pct": 0.92,
 "actual_pct": 0.87,
 "processed_lb": 42,
 "unit_cost": 14.99
}
```

### `dept_leads`
*department leads*

- `department_id` — STRING
- `lead_name` — STRING

**Sample row:**
```json
{
 "department_id": "deli",
 "lead_name": "Maria R."
}
```

### `markdown_config`
*markdown tier engine config (single row)*

- `departmentDefaults` — STRUCT
- `itemOverrides` — STRUCT

**Sample row:**
```json
{
 "departmentDefaults": {
  "produce": [
   {
    "markdown_pct": 20,
    "assumed_hours_to_sell": 3,
    "last_updated": "2026-12-09T15:25:24.614Z"
   },
   {
    "markdown_pct": 30,
    "assumed_hours_to_sell": 2,
    "last_updated": "2026-12-09T15:25:24.614Z"
   },
   "\u2026 +1 more"
  ],
  "seafood": [
   {
    "markdown_pct": 20,
    "assumed_hours_to_sell": 3.5,
    "last_updated": "2026-12-09T15:25:24.614Z"
   },
   {
    "markdown_pct": 30,
    "assumed_hours_to_sell": 2.5,
    "last_updated": "2026-12-09T15:25:24.614Z"
   },
   "\u2026 +1 more"
  ],
  "meat": [
   {
    "markdown_pct": 20,
    "assumed_hours_to_sell": 5.0,
    "last_updated": "2026-12-09T15:25:24.614Z"
   },
   {
    "markdown_pct": 30,
    "assumed_hours_to_sell": 3.0,
    "last_updated": "2026-12-09T15:25:24.614Z"
   },
   "\u2026 +1 more"
  ],
  "deli": [
   {
    "markdown_pct": 20,
    "assumed_hours_to_sell": 4.0,
    "last_updated": "2026-12-09T15:25:24.614Z"
   },
   {
    "markdown_pct": 30,
    "assumed_hours_to_sell": 2.5,
    "last_updated": "2026-12-09T15:25:24.614Z"
   },
   "\u2026 +1 more"
  ],
  "bakery": [
   {
    "markdown_pct": 25,
    "assumed_hours_to_sell": 3,
    "last_updated": "2026-12-09T15:25:24.614Z"
   },
   {
    "markdown_pct": 35,
    "assumed_hours_to_sell": 2,
    "last_updated": "2026-12-09T15:25:24.614Z"
   },
   "\u2026 +1 more"
  ]
 },
 "itemOverrides": {
  "md-deli-tender": {
   "useDefault": false,
   "tiers": [
    {
     "markdown_pct": 20,
     "assumed_hours_to_sell": 2.5,
     "last_updated": "2026-12-09T15:25:24.614Z"
    },
    {
     "markdown_pct": 30,
     "assumed_hours_to_sell": 1.5,
     "last_updated": "2026-12-09T15:25:24.614Z"
    },
    "\u2026 +1 more"
   ]
  },
  "md-deli-italian": {
   "useDefault": false,
   "tiers": [
    {
     "markdown_pct": 20,
     "assumed_hours_to_sell": 3,
     "last_updated": "2026-12-09T15:25:24.614Z"
    },
    {
     "markdown_pct": 30,
     "assumed_hours_to_sell": 2,
     "last_updated": "2026-12-09T15:25:24.614Z"
    },
    "\u2026 +1 more"
   ]
  },
  "md-bak-sourdough": {
   "useDefault": false,
   "tiers": [
    {
     "markdown_pct": 25,
     "assumed_hours_to_sell": 3.5,
     "last_updated": "2026-12-09T15:25:24.614Z"
    },
    {
     "markdown_pct": 35,
     "assumed_hours_to_sell": 2.2,
     "last_updated": "2026-12-09T15:25:24.614Z"
    },
    "\u2026 +1 more"
   ]
  }
 }
}
```

### `markdown_outcomes`
*observed markdown sell-through outcomes*

- `item_id` — STRING
- `markdown_pct` — BIGINT
- `observed_avg_hours` — DOUBLE
- `count` — BIGINT

**Sample row:**
```json
{
 "item_id": "md-deli-tender",
 "markdown_pct": 20,
 "observed_avg_hours": 1.8,
 "count": 5
}
```

### Semantic notes

- `shrink_events.shrink_category` **NULL = awaiting lead review** — this is what populates the app's Needs Review queue; map uncategorized events to NULL.
- `shrink_events.detection`: `calculated` (POS/inventory feed-derived, fresh departments) vs `logged` (Center Store expiration-walk pulls).
- `markdown_config` is a **single row** with `departmentDefaults` and `itemOverrides` nested structures (see `schema.sql` for the exact shape).
- Timestamps are `TIMESTAMP` (ISO-8601).

**Enabled plugins:**
- **Server** -- Express HTTP server with static file serving and Vite dev mode
- **Analytics** -- SQL queries against a bound SQL warehouse (`config/queries/*.sql`)
- **Serving** -- `/api/serving/llm/*` proxy to the `DATABRICKS_SERVING_ENDPOINT_NAME` endpoint

## How the data flows

1. `client/src/store/DeltaData.ts` runs the queries in `config/queries/` and gates
   rendering behind a loading screen (`shrink_events` is split per store to stay
   under the 1 MB analytics event payload cap).
2. `client/src/lib/hydrate.ts` swaps the catalog module's data in place, so all
   downstream consumers (prep, pace, rollup, pages) read Delta-loaded rows
   unchanged.
3. `AppStore` keeps user actions (categorizations, markdowns, alert resolution)
   in session memory, as before.

The original seed generators remain in `client/src/lib/catalog.ts` /
`agentic.ts` as reference for how the synthetic data was shaped (a dump of them
loaded the tables).

## Prerequisites

- Node.js v22+ and npm
- Databricks CLI (for deployment)
- Access to a Databricks workspace

## Databricks Authentication

### Local Development

For local development, configure your environment variables by creating a `.env` file:

```bash
cp .env.example .env
```

Edit `.env` and set the environment variables you need:

```env
DATABRICKS_HOST=https://your-workspace.cloud.databricks.com
DATABRICKS_APP_PORT=8000
# ... other environment variables, depending on the plugins you use
```

### CLI Authentication

The Databricks CLI requires authentication to deploy and manage apps. Configure authentication using one of these methods:

#### OAuth U2M

Interactive browser-based authentication with short-lived tokens:

```bash
databricks auth login --host https://your-workspace.cloud.databricks.com
```

This will open your browser to complete authentication. The CLI saves credentials to `~/.databrickscfg`.

#### Configuration Profiles

Use multiple profiles for different workspaces:

```ini
[DEFAULT]
host = https://dev-workspace.cloud.databricks.com

[production]
host = https://prod-workspace.cloud.databricks.com
client_id = prod-client-id
client_secret = prod-client-secret
```

Deploy using a specific profile:

```bash
databricks bundle deploy --profile production
```

**Note:** Personal Access Tokens (PATs) are legacy authentication. OAuth is strongly recommended for better security.

## Getting Started

### Install Dependencies

```bash
npm install
```

### Development

Run the app in development mode with hot reload:

```bash
npm run dev
```

The app will be available at the URL shown in the console output.

### Build

Build both client and server for production:

```bash
npm run build
```

This creates:

- `dist/server.js` - Compiled server bundle
- `client/dist/` - Bundled client assets

### Production

Run the production build:

```bash
npm start
```

## Code Quality

There are a few commands to help you with code quality:

```bash
# Type checking
npm run typecheck

# Linting
npm run lint
npm run lint:fix

# Formatting
npm run format
npm run format:fix
```

## Deployment with Databricks Asset Bundles

### 1. Configure Bundle

Update `databricks.yml` with your workspace settings:

```yaml
targets:
  default:
    workspace:
      host: https://your-workspace.cloud.databricks.com
```

Make sure to replace all placeholder values in `databricks.yml` with your actual resource IDs.

### 2. Deploy

Deploy and start the app with a single command:

```bash
databricks apps deploy
```

`databricks apps deploy` validates the project, deploys it, starts the app, and prints its URL.

### Deploy to Production

1. Configure the production target in `databricks.yml`
2. Deploy to production:

```bash
databricks apps deploy -t prod
```

> **Restarting a stopped app:** apps stop after a period of inactivity. To start one again without redeploying, run `databricks apps start <APP_NAME>`.

## Project Structure

```
* client/          # React frontend
  * src/           # Source code
  * public/        # Static assets
* server/          # Express backend
  * server.ts      # Server entry point
  * routes/        # Routes
* shared/          # Shared types
* databricks.yml   # Bundle configuration
* app.yaml         # App configuration
* .env.example     # Environment variables example
```

## Tech Stack

- **Backend**: Node.js, Express
- **Frontend**: React.js, TypeScript, Vite, Tailwind CSS, React Router
- **UI Components**: Radix UI, shadcn/ui
- **Databricks**: AppKit SDK
