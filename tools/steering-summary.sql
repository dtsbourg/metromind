-- Private, descriptive aggregates. Exclude events without a previous budget.
-- Read only the current opt-in records. Never export game rows or individual notes.
WITH observations AS (
  SELECT g.id, e->>'scenario' AS scenario, e->>'priority' AS priority,
         (e->'after'->>'completed')::numeric - (e->'before'->>'completed')::numeric AS completed_change,
         (e->'after'->>'denied')::numeric - (e->'before'->>'denied')::numeric AS denied_change,
         (e->'after'->>'debt')::numeric - (e->'before'->>'debt')::numeric AS debt_change
  FROM games AS g
  CROSS JOIN LATERAL jsonb_array_elements(g.result::jsonb->'research'->'events') AS x(e)
  WHERE g.result::jsonb->'research'->>'version'='steering-1'
    AND jsonb_typeof(e->'before')='object'
)
SELECT scenario, priority, COUNT(DISTINCT id) AS runs, COUNT(*) AS observations,
       ROUND(AVG(completed_change),1) AS mean_completed_change,
       ROUND(AVG(denied_change),1) AS mean_denied_change,
       ROUND(AVG(debt_change),3) AS mean_debt_change_eur_m
FROM observations GROUP BY scenario,priority
HAVING COUNT(DISTINCT id)>=5
ORDER BY scenario,priority;
