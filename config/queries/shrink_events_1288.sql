-- ShrinkSmart shrink events, store-1288 (~430 KB; split per store to stay
-- under the 1 MB analytics event payload cap)
-- @param target_schema STRING = cchang_demo.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.shrink_events')
WHERE store_id = 'store-1288'
ORDER BY timestamp
