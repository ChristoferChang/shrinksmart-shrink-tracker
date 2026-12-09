-- ShrinkSmart cut/replenishment schedules (pub_demos.shrinksmart on FEVM)
SELECT *
FROM pub_demos.shrinksmart.schedules
ORDER BY department_id, readyByHour
