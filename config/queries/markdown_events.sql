-- ShrinkSmart markdown event ledger, all stores (~215 KB, under the 1 MB analytics event cap)
SELECT *
FROM pub_demos.shrinksmart.markdown_events
ORDER BY timestamp
