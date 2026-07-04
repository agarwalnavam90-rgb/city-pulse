-- Table schema for the automated ticket log
CREATE TABLE `PROJECT_ID.city_pulse.incident_tickets` (
  ticket_id STRING,
  created_at TIMESTAMP,
  source_table STRING,
  borough STRING,
  issue_summary STRING,
  metric_value FLOAT64,
  baseline_value FLOAT64,
  pct_deviation FLOAT64,
  status STRING
);

-- ============================================================
-- Verified queries used by the BigQuery Conversational Analytics agent
-- ============================================================

-- "What complaint types are most common?"
SELECT
  complaint_type,
  COUNT(*) AS complaint_count
FROM `PROJECT_ID.city_pulse.complaints_log`
GROUP BY complaint_type
ORDER BY complaint_count DESC
LIMIT 10;

-- "Which borough has the most traffic incidents?"
SELECT
  borough,
  COUNT(*) AS incident_count
FROM `PROJECT_ID.city_pulse.transit_data`
WHERE borough != 'UNKNOWN'
GROUP BY borough
ORDER BY incident_count DESC;

-- "How does air quality compare across boroughs?"
SELECT
  borough,
  pollutant,
  ROUND(AVG(value), 2) AS avg_value
FROM `PROJECT_ID.city_pulse.air_quality_borough_trends`
WHERE geo_type = 'Borough'
GROUP BY borough, pollutant
ORDER BY pollutant, avg_value DESC;

-- "Show me open incident tickets"
SELECT
  ticket_id, borough, issue_summary, pct_deviation, created_at
FROM `PROJECT_ID.city_pulse.incident_tickets`
WHERE status = 'OPEN'
ORDER BY created_at DESC;
