const {BigQuery} = require('@google-cloud/bigquery');
const {VertexAI} = require('@google-cloud/vertexai');
const functions = require('@google-cloud/functions-framework');
const bigquery = new BigQuery();

// ---- EDIT THESE TWO LINES ----
const PROJECT_ID = 'YOUR_PROJECT_ID';
const DATASET = 'city_pulse';
// -------------------------------

const vertexAI = new VertexAI({project: PROJECT_ID, location: 'us-central1'});
const model = vertexAI.getGenerativeModel({model: 'gemini-2.0-flash-001'});

function setCors(res) {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
}

// Ask Gemini to classify the question into a real intent category
async function classifyIntent(question) {
  const prompt = `You are the router for "City Pulse", a civic data assistant covering
NYC traffic crashes, 311 complaints, air quality, and health trends.

Classify the user's message into EXACTLY ONE of these categories:
- forecast (asking to predict or forecast future trends, e.g. crashes or complaints)
- anomaly (asking about anomalies, spikes, unusual activity, or open tickets)
- air_quality (asking about air quality, pollution, or specific pollutants)
- complaints (asking about 311 complaints or complaint types)
- general (greetings, small talk, thanks, or anything unrelated to city data)

User message: "${question}"

Respond with ONLY the single category word, nothing else.`;

  const result = await model.generateContent(prompt);
  const text = result.response.candidates[0].content.parts[0].text.trim().toLowerCase();
  const valid = ['forecast', 'anomaly', 'air_quality', 'complaints', 'general'];
  return valid.find((v) => text.includes(v)) || 'general';
}

// For greetings / off-topic messages, let Gemini respond naturally instead of forcing a data query
async function generalReply(question) {
  const prompt = `You are "City Pulse", a friendly civic data assistant for NYC covering
traffic crashes, 311 complaints, air quality, and health trends. The user said something
that isn't a data question (a greeting, thanks, or small talk). Reply warmly in 1-2 short
sentences, and briefly mention you can help with traffic, complaints, air quality, or
anomaly questions. Do not make up any statistics.

User message: "${question}"`;

  const result = await model.generateContent(prompt);
  return result.response.candidates[0].content.parts[0].text.trim();
}

functions.http('askCityPulse', async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') { res.status(204).send(''); return; }

  const question = req.body.question || '';

  try {
    const intent = await classifyIntent(question);

    if (intent === 'general') {
      const reply = await generalReply(question);
      res.status(200).json({ type: 'text', text: reply, source: 'Gemini · conversational' });
      return;
    }

    let sql, type, source;

    if (intent === 'forecast') {
      sql = `
        SELECT crash_date AS d, COUNT(*) AS v
        FROM \`${PROJECT_ID}.${DATASET}.transit_data\`
        WHERE borough != 'UNKNOWN'
        GROUP BY d ORDER BY d`;
      type = 'forecast';
      source = 'transit_data · Jan–Apr 2026';
    } else if (intent === 'anomaly') {
      sql = `
        SELECT ticket_id, borough, issue_summary, pct_deviation, created_at
        FROM \`${PROJECT_ID}.${DATASET}.incident_tickets\`
        WHERE status = 'OPEN'
        ORDER BY created_at DESC LIMIT 5`;
      type = 'anomaly';
      source = 'incident_tickets · auto-generated';
    } else if (intent === 'air_quality') {
      sql = `
        SELECT borough, pollutant, ROUND(AVG(value),2) AS avg_value
        FROM \`${PROJECT_ID}.${DATASET}.air_quality_borough_trends\`
        WHERE geo_type = 'Borough'
        GROUP BY borough, pollutant ORDER BY pollutant, avg_value DESC`;
      type = 'text';
      source = 'air_quality_borough_trends';
    } else {
      sql = `
        SELECT complaint_type, COUNT(*) AS complaint_count
        FROM \`${PROJECT_ID}.${DATASET}.complaints_log\`
        GROUP BY complaint_type ORDER BY complaint_count DESC LIMIT 5`;
      type = 'text';
      source = 'complaints_log';
    }

    const [rows] = await bigquery.query({query: sql});

    res.status(200).json({
      type,
      text: summarize(type, rows),
      source,
      rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({error: true, message: 'Query failed', detail: String(err)});
  }
});

function summarize(type, rows) {
  if (!rows || rows.length === 0) return 'No data found for that question.';
  if (type === 'anomaly') {
    return `${rows.length} open anomaly ticket(s): ` +
      rows.map(r => `${r.borough} (${Number(r.pct_deviation).toFixed(1)}% deviation)`).join(', ');
  }
  if (type === 'forecast') {
    const last = rows[rows.length - 1];
    const lastDate = last.d && last.d.value ? last.d.value : last.d;
    return `${rows.length} days of history through ${lastDate}, latest daily volume: ${last.v}.`;
  }
  return rows.slice(0, 4).map(r => Object.values(r).join(': ')).join('  ·  ');
}

functions.http('createTicket', async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') { res.status(204).send(''); return; }

  const {
    borough = 'UNKNOWN',
    issue_summary = 'Manually created from dashboard',
    metric_value = 0,
    baseline_value = 0,
    pct_deviation = 0
  } = req.body;

  try {
    const query = `
      INSERT INTO \`${PROJECT_ID}.${DATASET}.incident_tickets\`
        (ticket_id, created_at, source_table, borough, issue_summary, metric_value, baseline_value, pct_deviation, status)
      VALUES
        (GENERATE_UUID(), CURRENT_TIMESTAMP(), 'manual_ui', @borough, @issue_summary, @metric_value, @baseline_value, @pct_deviation, 'OPEN')`;

    await bigquery.query({
      query,
      params: {borough, issue_summary, metric_value, baseline_value, pct_deviation}
    });

    res.status(200).json({success: true});
  } catch (err) {
    console.error(err);
    res.status(500).json({success: false, detail: String(err)});
  }
});
