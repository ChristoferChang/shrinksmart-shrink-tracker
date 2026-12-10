import { analytics, createApp, server, serving } from '@databricks/appkit';

createApp({
  plugins: [
    server(),
    // Analytics queries against the cchang_demo.shrinksmart Delta tables run
    // through the SQL warehouse bound as the app's `sql-warehouse` resource.
    analytics({}),
    // ShrinkChat routes requests to an LLM serving endpoint on-behalf-of the
    // signed-in user. The alias `llm` is exposed at /api/serving/llm/*.
    serving({
      endpoints: {
        llm: { env: 'DATABRICKS_SERVING_ENDPOINT_NAME' },
      },
      timeout: 120000,
    }),
  ],
}).catch(console.error);
