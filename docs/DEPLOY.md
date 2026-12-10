# Deploying ShrinkSmart in your own workspace

ShrinkSmart is a standard AppKit app with no environment-specific state: point it
at your catalog/schema, deploy, and every screen reads your data. The reference
deployment (`cchang_demo.shrinksmart` on our demo workspace) exists only to show
the app running end-to-end with synthetic data.

## Prerequisites

- A Databricks workspace with **Databricks Apps** enabled and a **SQL warehouse**
  (Pro or Serverless; 2X-Small is plenty for this app's query load)
- **Databricks CLI** v1.x authenticated to that workspace
- Node.js 22+ (the app platform builds the app from source)
- Unity Catalog: a catalog + schema where you will create the tables
- For the AI chat panel: a model-serving endpoint (the default is the Foundation
  Model API endpoint `databricks-claude-sonnet-4-5`). Without one, see
  "Removing the chat panel" below.

## Step 1 — Create the tables and load your data

Run [`schema/schema.sql`](./schema.sql), substituting your target:

```sql
-- e.g. with catalog `grocery_demo` and schema `shrink`:
CREATE TABLE IF NOT EXISTS grocery_demo.shrink.shrink_events ( ... );
```

- `schema/README.md` is the data contract — column names and types are
  load-bearing (the app queries these tables by name).
- Semantic notes that drive app behavior:
  - `shrink_events.shrink_category IS NULL` → populates the "Needs Review" queue.
    Map your uncategorized events to NULL rather than a placeholder string.
  - `detection` = `calculated` (feed-derived, fresh departments) vs `logged`
    (Center Store expiration-walk).
  - `markdown_config` is a **single row** holding per-department markdown tiers
    and per-item overrides. If absent, the app falls back to compiled-in
    defaults, but loading it makes the Markdown Settings page reflect reality.
  - Timestamps are `TIMESTAMP` (ISO-8601).

## Step 2 — Select your catalog and schema (one value)

Every query resolves its table through `IDENTIFIER(:target_schema || '.<table>')`
bound from a single constant. Open `client/src/config.ts` and set yours:

```ts
export const TARGET_SCHEMA = 'your_catalog.your_schema';
```

No SQL files need editing. Commit the change in your fork/copy of the repo.

> Note: the `-- @param target_schema STRING = cchang_demo.shrinksmart` sample
> values in `config/queries/*.sql` only steer build-time type generation and
> can stay as-is — if they don't resolve in your workspace, types degrade
> gracefully and the build still succeeds (runtime binding uses your
> `TARGET_SCHEMA`).

## Step 3 — Configure the app

`databricks.yml` (repo root):

- `variables.sql_warehouse_id` → your SQL warehouse **ID** (from
  **SQL Warehouses → your warehouse → Connection details**) — or override at
  deploy time without editing the file:
  `databricks apps deploy --var="sql_warehouse_id=<your-warehouse-id>"`
- `resources.apps.app.name` → your app name (lowercase, ≤26 chars)

`app.yaml`:

- `DATABRICKS_SERVING_ENDPOINT_NAME` → your serving endpoint (or see below)

## Step 4 — Deploy

```bash
pnpm install
databricks apps deploy --var="sql_warehouse_id=<your-warehouse-id>"
```

This runs the full pipeline: type generation against your warehouse → typecheck
→ build → app creation/start. The app's service principal gets `CAN_USE` on the
SQL warehouse automatically via the `sql-warehouse` resource binding.

## Step 5 — Grant the app read access to your tables

The app's queries run as **the app's service principal**. Grant it traversal +
read on your data (run as the catalog/schema owner):

```sql
GRANT USE CATALOG ON CATALOG <your_catalog> TO `<app-sp-client-id>`;
GRANT USE SCHEMA ON SCHEMA <your_catalog>.<your_schema> TO `<app-sp-client-id>`;
GRANT SELECT ON SCHEMA <your_catalog>.<your_schema> TO `<app-sp-client-id>`;
```

Find the SP client ID with `databricks apps get <app-name>` (`service_principal_client_id`),
or after first deploy via the app's detail page. **Grant before first open** —
the build itself runs `DESCRIBE` on the queries as the SP, so without `USE
CATALOG`/`USE SCHEMA` the deployment build fails with `INSUFFICIENT_PERMISSIONS`.

## Step 6 — Verify

```bash
databricks apps get <app-name>        # state: RUNNING
databricks apps logs <app-name>       # no SQL errors on load
```

Open the app URL: the Home KPIs should reflect your data. If you see the
"Couldn't load store data" screen, the message names the failing query — almost
always a grants issue (Step 5) or a schema mismatch (Step 2).

## Removing the chat panel (optional)

The AI Action Center chat calls a model-serving endpoint on behalf of the signed-in
user. To deploy without it:

1. `server/server.ts` — remove the `serving({...})` plugin entry
2. `app.yaml` — remove the `DATABRICKS_SERVING_ENDPOINT_NAME` env block
3. `databricks.yml` — remove the `user_api_scopes` block
4. Redeploy

The rest of the app is unaffected.
