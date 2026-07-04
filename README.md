# City Pulse — AI Decision Intelligence Platform

City Pulse is an AI-powered decision intelligence platform for urban data. It unifies real NYC traffic, 311 complaint, air quality, and public health data into a single BigQuery warehouse, then layers a Gemini-powered conversational interface on top — so users can ask plain-English questions and get live, data-backed answers, forecasts, and automatically detected anomalies. When the system finds a problem, it autonomously creates and routes an incident ticket, closing the loop from insight to action.

**Live demo:** https://city-pulse-81870332996.asia-southeast1.run.app

**Demo video:** https://drive.google.com/file/d/1OUWOTtCoe867JDdE5EjQAtnR7g_i0tBK/view?usp=sharing

---

## Architecture

```
5 NYC datasets → BigQuery (warehouse + AI.FORECAST + scheduled anomaly jobs)
                     ↓
        Gemini (intent classification) + Automation layer (ticket creation)
                     ↓
              Cloud Functions (serverless API layer)
                     ↓
         Custom Chat UI (Cloud Run)  +  Data Studio Dashboard
```

Every question is classified by Gemini into an intent (forecast / anomaly / air quality / complaints / general conversation), routed to the correct BigQuery query, and returned live — no keyword matching involved. Detected anomalies automatically trigger a scheduled BigQuery job that writes an incident ticket, and an Apps Script + Gmail integration sends an email alert.

## Repository structure

```
├── frontend/
│   └── city-pulse-prototype.jsx   # React chat UI (dependency-free: no external chart/icon libs)
├── backend/
│   └── cloud-function/
│       ├── index.js               # Cloud Function: askCityPulse + createTicket endpoints
│       └── package.json
├── sql/
│   ├── automated_anomaly_detection.sql   # Scheduled query that detects anomalies + writes tickets
│   └── schema_and_verified_queries.sql   # Table schema + Conversational Analytics verified queries
└── data/
    ├── transit_data.csv                  # NYC traffic crash records (Jan–Apr 2026)
    ├── complaints_log.csv                # NYC 311 service requests
    ├── air_quality_sensors.csv           # Hourly PM2.5 sensor readings
    ├── air_quality_borough_trends.csv    # NYCCAS seasonal air quality survey, by borough
    └── healthcare_capacity.csv           # Daily health metrics by borough
```

## Tech stack

- **BigQuery** — unified data warehouse; native `AI.FORECAST` (TimesFM) for time-series forecasting; scheduled queries for automated anomaly detection
- **Gemini (Vertex AI)** — natural-language intent classification and conversational responses
- **Cloud Functions** — serverless orchestration layer between the frontend, BigQuery, and Gemini
- **Cloud Run** — hosting for the deployed frontend
- **Google AI Studio** — used to build and deploy the custom React frontend
- **Data Studio** (formerly Looker Studio) — companion analytics dashboard
- **Apps Script + Gmail** — automated email alerts when a new incident ticket is created

## How it works

1. **Ask** — a user asks a plain-English question through the chat UI
2. **Classify** — a Gemini prompt classifies the question into an intent (see `backend/cloud-function/index.js`)
3. **Query / Forecast** — the Cloud Function runs the matching parameterized BigQuery query, including native forecasting via `AI.FORECAST`
4. **Detect** — a scheduled BigQuery job (`sql/automated_anomaly_detection.sql`) continuously checks for statistical anomalies (>25% deviation from a 7-day trailing average)
5. **Act** — detected anomalies automatically create a row in `incident_tickets`, which triggers an email alert and appears live in the UI's ticket log

## Setup

This project depends on a BigQuery project with a `city_pulse` dataset containing the five source tables (schema inferred from the CSVs in `data/`). Replace `PROJECT_ID` in the SQL files and in `backend/cloud-function/index.js` with your own Google Cloud project ID before deploying.

1. Upload the CSVs in `data/` into BigQuery tables named to match the SQL files
2. Run `sql/schema_and_verified_queries.sql` to create the `incident_tickets` table
3. Set up the Conversational Analytics agent in BigQuery Studio using the verified queries in the same file
4. Deploy `backend/cloud-function/index.js` as two Cloud Functions (`askCityPulse` and `createTicket`) — see `package.json` for dependencies
5. Schedule `sql/automated_anomaly_detection.sql` to run daily in BigQuery
6. Deploy `frontend/city-pulse-prototype.jsx` (built for Google AI Studio → Cloud Run; edit the `ASK_ENDPOINT` and `CREATE_TICKET_ENDPOINT` constants at the top of the file with your deployed Cloud Function URLs)

## Notes

- The frontend intentionally avoids external chart/icon libraries (no `recharts`, no `lucide-react`) for maximum deployment portability.
- `air_quality_sensors.csv` reflects a single real-time monitoring location; `air_quality_borough_trends.csv` provides the borough-level comparison using NYC's official NYCCAS air quality survey data.

---

Built for the Gen AI Academy APAC Edition hackathon.
