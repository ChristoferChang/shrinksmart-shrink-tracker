# ShrinkSmart

Shrink tracker demo for grocery retail, built on [AppKit](https://developers.databricks.com/docs/appkit/v0/): React, TypeScript, Tailwind CSS, and an on-behalf-of LLM chat panel.

**Data:** every screen reads from Delta tables via the AppKit analytics plugin —
no compiled-in demo data at runtime. The reference deployment uses
`pub_demos.shrinksmart` on our demo workspace with synthetic data.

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
