-- ShrinkSmart shrink events, Publix #1288 (~430 KB; split per store to stay
-- under the 1 MB analytics event payload cap)
SELECT *
FROM pub_demos.shrinksmart.shrink_events
WHERE store_id = 'store-1288'
ORDER BY timestamp
