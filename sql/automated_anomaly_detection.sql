-- Scheduled query (runs daily) that detects statistical anomalies in
-- transit_data and automatically writes an incident ticket for any
-- new anomaly found. This is the "automated action" layer of City Pulse.

INSERT INTO `PROJECT_ID.city_pulse.incident_tickets`
  (ticket_id, created_at, source_table, borough, issue_summary, metric_value, baseline_value, pct_deviation, status)

WITH daily_counts AS (
  SELECT
    crash_date AS event_date,
    borough,
    COUNT(*) AS incident_count
  FROM `PROJECT_ID.city_pulse.transit_data`
  WHERE borough != 'UNKNOWN'
  GROUP BY event_date, borough
),
with_trend AS (
  SELECT
    event_date,
    borough,
    incident_count,
    AVG(incident_count) OVER (
      PARTITION BY borough
      ORDER BY event_date
      ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING
    ) AS trailing_avg
  FROM daily_counts
),
anomalies AS (
  SELECT
    event_date,
    borough,
    incident_count,
    trailing_avg,
    SAFE_DIVIDE(incident_count - trailing_avg, trailing_avg) * 100 AS pct_deviation
  FROM with_trend
  WHERE trailing_avg IS NOT NULL
    AND ABS(SAFE_DIVIDE(incident_count - trailing_avg, trailing_avg)) > 0.25
)
SELECT
  GENERATE_UUID() AS ticket_id,
  CURRENT_TIMESTAMP() AS created_at,
  'transit_data' AS source_table,
  a.borough,
  CONCAT(
    'Traffic incident spike in ', a.borough, ' on ', CAST(a.event_date AS STRING),
    ': ', CAST(a.incident_count AS INT64), ' incidents (',
    CAST(ROUND(a.pct_deviation, 1) AS STRING), '% vs trailing average)'
  ) AS issue_summary,
  a.incident_count AS metric_value,
  a.trailing_avg AS baseline_value,
  a.pct_deviation,
  'OPEN' AS status
FROM anomalies a
WHERE NOT EXISTS (
  SELECT 1 FROM `PROJECT_ID.city_pulse.incident_tickets` t
  WHERE t.borough = a.borough
    AND t.source_table = 'transit_data'
    AND t.issue_summary LIKE CONCAT('%', CAST(a.event_date AS STRING), '%')
)
