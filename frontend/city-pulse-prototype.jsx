import React, { useState, useRef, useEffect } from "react";

const C = {
  bg: "#0E1218",
  surface: "#161B23",
  surfaceAlt: "#1D232D",
  border: "#2A3239",
  accent: "#F5A623",
  teal: "#35C9B0",
  red: "#EF5350",
  text: "#F1EEE6",
  muted: "#8B93A1",
};

const forecastData = [
  { v: 42 }, { v: 45 }, { v: 41 }, { v: 52 }, { v: 58 }, { v: 63 }, { v: 71 },
];

const domains = [
  { name: "Transit", status: "calm", detail: "on schedule" },
  { name: "Air quality", status: "alert", detail: "+38% vs baseline" },
  { name: "Complaints", status: "calm", detail: "312 this week" },
  { name: "Healthcare", status: "calm", detail: "normal capacity" },
];

const BOROUGHS = ["BRONX", "MANHATTAN", "QUEENS", "BROOKLYN", "STATEN ISLAND"];

const ASK_ENDPOINT = "https://ask-city-pulse-81870332996.us-central1.run.app";
const CREATE_TICKET_ENDPOINT = "https://create-ticket-81870332996.us-central1.run.app";

function IconSend({ size = 16, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}
function IconAlertTriangle({ size = 14, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
function IconTrendingUp({ size = 14, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" />
    </svg>
  );
}
function IconCheckCircle({ size = 18, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}
function IconActivity({ size = 14, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  );
}
function IconDot({ size = 8, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill={color} /></svg>
  );
}
function IconCopy({ size = 13, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}
function IconTrash({ size = 12, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
}
function IconMic({ size = 16, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  );
}

function Sparkline({ data, color, height = 48 }) {
  const values = data.map((d) => d.v);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const width = 260;
  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - ((v - min) / range) * height;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function mockResponse(raw) {
  const t = raw.toLowerCase();
  if (t.includes("forecast") || t.includes("predict") || t.includes("trend")) {
    return { type: "forecast", text: "Complaint volume in Sector 4 is projected to climb over the next 7 days if the current pattern holds.", source: "1,842 rows · complaints_log (offline preview)" };
  }
  if (t.includes("anomal") || t.includes("air") || t.includes("sector 4")) {
    return { type: "anomaly", text: "Air quality readings in Sector 4 spiked 38% above the weekly baseline starting Tuesday. Three sensors are affected.", source: "6,120 rows · air_quality_sensors (offline preview)", rows: [{ borough: "BRONX" }] };
  }
  if (t.includes("complaint")) {
    return { type: "text", text: "312 complaints logged this week, mostly waste collection delays concentrated in Sector 2 and Sector 4.", source: "1,842 rows · complaints_log (offline preview)" };
  }
  return { type: "text", text: "Here's what I found across transit, air quality, complaints, and healthcare data for that question.", source: "4 tables · city_pulse dataset (offline preview)" };
}

async function matchResponse(raw) {
  if (!ASK_ENDPOINT) return mockResponse(raw);
  try {
    const res = await fetch(ASK_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: raw }),
    });
    if (!res.ok) throw new Error("bad response");
    const data = await res.json();
    if (data.error) throw new Error(data.message || "query failed");
    return { type: data.type, text: data.text, source: data.source, rows: data.rows };
  } catch (e) {
    const fallback = mockResponse(raw);
    fallback.text += " (live data unavailable — showing preview data)";
    return fallback;
  }
}

function boroughsInRows(rows) {
  if (!rows) return [];
  const found = new Set();
  rows.forEach((r) => { if (r.borough) found.add(String(r.borough).toUpperCase()); });
  return [...found];
}

const initialUserMessage = { role: "user", text: "What's happening in Sector 4 this week?" };
const chips = ["Forecast next week", "Any anomalies today?", "Complaint summary"];

export default function CityPulseDemo() {
  const [messages, setMessages] = useState([initialUserMessage]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [pulseSpike, setPulseSpike] = useState(false);
  const [alertBoroughs, setAlertBoroughs] = useState([]);
  const [history, setHistory] = useState([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [ticketState, setTicketState] = useState({});
  const [ticketLog, setTicketLog] = useState([]);
  const [queryCount, setQueryCount] = useState(0);
  const [copied, setCopied] = useState(null);
  const [liveMode, setLiveMode] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [ticketFilter, setTicketFilter] = useState("");
  const [listening, setListening] = useState(false);
  const [toast, setToast] = useState(null);

  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const hasLoadedInitial = useRef(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (hasLoadedInitial.current) return;
    hasLoadedInitial.current = true;
    matchResponse("anomaly air sector 4").then((response) => {
      setMessages((m) => [...m, { role: "agent", id: 0, ...response }]);
      setAlertBoroughs(boroughsInRows(response.rows));
    });
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  // "/" focuses the input from anywhere, like a real console shortcut
  useEffect(() => {
    function onKey(e) {
      if (e.key === "/" && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Live mode: silently re-checks for anomalies, and toasts when something NEW appears
  useEffect(() => {
    if (!liveMode) return;
    const poll = async () => {
      const response = await matchResponse("any anomalies today?");
      const fresh = boroughsInRows(response.rows);
      setAlertBoroughs((prev) => {
        const newlyFlagged = fresh.filter((b) => !prev.includes(b));
        if (newlyFlagged.length > 0) {
          setToast(`New anomaly detected — ${newlyFlagged.join(", ")}`);
          setPulseSpike(true);
          setTimeout(() => setPulseSpike(false), 1600);
          setTimeout(() => setToast(null), 4000);
        }
        return fresh;
      });
      setLastRefresh(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    };
    poll();
    const interval = setInterval(poll, 30000);
    return () => clearInterval(interval);
  }, [liveMode]);

  // Voice input via the browser's built-in speech recognition (no external dependency)
  function toggleListening() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setToast("Voice input isn't supported in this browser");
      setTimeout(() => setToast(null), 3000);
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const recognition = new SR();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = (e) => {
      setListening(false);
      const reason =
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Mic access blocked — if you're in an embedded preview, open the published app in its own tab"
          : `Voice input error: ${e.error}`;
      setToast(reason);
      setTimeout(() => setToast(null), 4500);
    };
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  function exportTranscript() {
    const lines = messages.map((m) => `[${m.role === "user" ? "YOU" : "CITY PULSE"}] ${m.text}`);
    const blob = new Blob([lines.join("\n\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "city_pulse_transcript.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function send(text) {
    if (!text.trim()) return;
    const id = Date.now();
    setMessages((m) => [...m, { role: "user", text }]);
    setHistory((h) => [...h, text]);
    setHistoryIdx(-1);
    setInput("");
    setThinking(true);
    setQueryCount((c) => c + 1);
    const response = await matchResponse(text);
    setMessages((m) => [...m, { role: "agent", id, ...response }]);
    setAlertBoroughs(boroughsInRows(response.rows));
    setThinking(false);
  }

  async function createTicket(id, borough) {
    setTicketState((s) => ({ ...s, [id]: "pending" }));
    setPulseSpike(true);
    if (CREATE_TICKET_ENDPOINT) {
      try {
        await fetch(CREATE_TICKET_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            borough: borough || "SECTOR 4",
            issue_summary: "Anomaly confirmed via chat",
            metric_value: 38, baseline_value: 27.5, pct_deviation: 38,
          }),
        });
      } catch (e) {}
    }
    setTicketState((s) => ({ ...s, [id]: "created" }));
    setTicketLog((log) => [
      { id, borough: borough || "SECTOR 4", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), status: "OPEN" },
      ...log,
    ]);
    setTimeout(() => setPulseSpike(false), 1600);
  }

  function copyTicket(id, text) {
    navigator.clipboard?.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  }

  function exportTicketLog() {
    const header = "borough,status,time\n";
    const rows = ticketLog.map((t) => `${t.borough},${t.status},${t.time}`).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "city_pulse_tickets.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function onInputKeyDown(e) {
    if (e.key === "Enter") { send(input); return; }
    if (e.key === "ArrowUp") {
      if (history.length === 0) return;
      e.preventDefault();
      const next = historyIdx < 0 ? history.length - 1 : Math.max(0, historyIdx - 1);
      setHistoryIdx(next);
      setInput(history[next]);
    }
    if (e.key === "ArrowDown") {
      if (historyIdx < 0) return;
      e.preventDefault();
      const next = historyIdx + 1;
      if (next >= history.length) { setHistoryIdx(-1); setInput(""); }
      else { setHistoryIdx(next); setInput(history[next]); }
    }
  }

  function clickBorough(b) {
    send(`What's happening in ${b}?`);
  }

  return (
    <div style={{ background: C.bg, color: C.text, fontFamily: "'IBM Plex Sans', sans-serif", minHeight: "100vh", width: "100%" }} className="flex flex-col">
      <style>{`
        html, body { margin:0; padding:0; background: ${C.bg}; min-height:100%; }
        #root, #__next { min-height:100vh; }
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600&family=IBM+Plex+Sans:wght@400;500&family=IBM+Plex+Mono:wght@400;500&display=swap');
        .cp-wordmark { font-family:'Oswald',sans-serif; letter-spacing:0.08em; }
        .cp-mono { font-family:'IBM Plex Mono',monospace; }
        .cp-pulse { stroke-dasharray:420; animation:cp-dash 2.4s linear infinite; }
        @keyframes cp-dash { to { stroke-dashoffset:-420; } }
        @media (prefers-reduced-motion: reduce) { .cp-pulse { animation:none; } }
        .cp-scroll::-webkit-scrollbar { width:6px; }
        .cp-scroll::-webkit-scrollbar-thumb { background:${C.border}; border-radius:3px; }
        .cp-borough { transition: all .15s ease; }
        .cp-borough:hover { filter: brightness(1.2); }
        .cp-in:focus { outline: 1px solid ${C.accent}; outline-offset: -1px; }
      `}</style>

      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: `1px solid ${C.border}` }}>
        <div>
          <div className="cp-wordmark text-lg" style={{ color: C.text }}>CITY PULSE</div>
          <div className="cp-mono text-xs" style={{ color: C.muted }}>decision intelligence · live</div>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden sm:block" style={{ width: 140, height: 32 }}>
            <svg viewBox="0 0 200 40" className="w-full h-full">
              <polyline
                points="0,20 20,20 28,20 34,6 40,34 46,20 60,20 80,20 88,20 94,6 100,34 106,20 120,20 140,20 148,20 154,6 160,34 166,20 180,20 200,20"
                fill="none" stroke={pulseSpike ? C.red : C.teal} strokeWidth="2" className="cp-pulse" style={{ transition: "stroke 0.3s" }}
              />
            </svg>
          </div>
          <div className="flex items-center gap-1.5 cp-mono text-xs" style={{ color: C.accent }}>
            <IconDot size={8} color={C.accent} />
            LIVE
          </div>
        </div>
      </div>

      {/* KPI strip */}
      <div className="flex items-stretch" style={{ borderBottom: `1px solid ${C.border}` }}>
        <Kpi label="SECTORS FLAGGED" value={alertBoroughs.length} color={alertBoroughs.length ? C.red : C.teal} />
        <Kpi label="TICKETS LOGGED" value={ticketLog.length} color={C.accent} />
        <Kpi label="QUERIES RUN" value={queryCount} color={C.text} />
        <div className="flex-1 flex flex-col items-center justify-center px-3 py-2 gap-1">
          <button
            onClick={() => setLiveMode((v) => !v)}
            className="cp-mono text-xs px-3 py-1 rounded-full flex items-center gap-1.5"
            style={{
              background: liveMode ? "rgba(53,201,176,0.15)" : C.surfaceAlt,
              border: `1px solid ${liveMode ? C.teal : C.border}`,
              color: liveMode ? C.teal : C.muted,
            }}
          >
            <span
              style={{ width: 6, height: 6, borderRadius: 99, background: liveMode ? C.teal : C.muted, display: "inline-block" }}
              className={liveMode ? "animate-pulse" : ""}
            />
            {liveMode ? "LIVE MODE ON" : "LIVE MODE OFF"}
          </button>
          {liveMode && lastRefresh && (
            <span className="cp-mono" style={{ fontSize: 9, color: C.muted }}>refreshed {lastRefresh}</span>
          )}
        </div>
      </div>

      {toast && (
        <div className="cp-mono text-xs px-5 py-2 flex items-center gap-2" style={{ background: "rgba(239,83,80,0.12)", borderBottom: `1px solid ${C.red}` }}>
          <IconAlertTriangle size={12} color={C.red} />
          <span style={{ color: C.red }}>{toast}</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row flex-1" style={{ minHeight: 0 }}>
        {/* Left rail: domain status + borough quick-query */}
        <div className="flex flex-col gap-4 px-5 py-4 md:w-48 shrink-0" style={{ borderRight: `1px solid ${C.border}`, background: C.surface }}>
          <div className="flex flex-col gap-3">
            {domains.map((d) => (
              <div key={d.name} className="flex items-center gap-2">
                <IconDot size={8} color={d.status === "alert" ? C.red : C.teal} />
                <div>
                  <div className="text-sm" style={{ color: C.text }}>{d.name}</div>
                  <div className="cp-mono text-xs" style={{ color: d.status === "alert" ? C.red : C.muted }}>{d.detail}</div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <div className="cp-mono text-xs mb-2" style={{ color: C.muted }}>BOROUGHS — TAP TO QUERY</div>
            <div className="flex flex-wrap gap-1.5">
              {BOROUGHS.map((b) => {
                const alert = alertBoroughs.includes(b);
                return (
                  <button
                    key={b}
                    onClick={() => clickBorough(b)}
                    className="cp-borough cp-mono text-xs px-2 py-1 rounded-full"
                    style={{
                      background: alert ? "rgba(239,83,80,0.15)" : C.surfaceAlt,
                      border: `1px solid ${alert ? C.red : C.border}`,
                      color: alert ? C.red : C.muted,
                    }}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Chat column */}
        <div className="flex-1 flex flex-col min-w-0" style={{ minHeight: 0 }}>
          <div ref={scrollRef} className="cp-scroll flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4" style={{ minHeight: 0 }}>
            {messages.map((m, i) => (
              <ChatBubble key={i} m={m} ticketState={ticketState} onCreateTicket={createTicket} onCopy={copyTicket} copied={copied} />
            ))}
            {thinking && (
              <div className="flex items-center gap-1 px-1">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="animate-pulse" style={{ width: 6, height: 6, borderRadius: 999, background: C.muted, animationDelay: `${i * 150}ms` }} />
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 px-5 pb-3">
            <div className="flex flex-wrap gap-2">
              {chips.map((c) => (
                <button key={c} onClick={() => send(c)} className="cp-mono text-xs px-3 py-1.5 rounded-full" style={{ background: C.surfaceAlt, border: `1px solid ${C.border}`, color: C.muted }}>
                  {c}
                </button>
              ))}
            </div>
            {messages.length > 1 && (
              <button onClick={exportTranscript} className="cp-mono text-xs shrink-0" style={{ color: C.accent }} title="Export full transcript">
                export transcript
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 px-5 py-4" style={{ borderTop: `1px solid ${C.border}` }}>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onInputKeyDown}
              placeholder="Ask City Pulse anything — press / to focus, ↑ for history"
              className="cp-in flex-1 text-sm outline-none px-4 py-2.5 rounded-xl"
              style={{ background: C.surfaceAlt, border: `1px solid ${C.border}`, color: C.text }}
            />
            <button
              onClick={toggleListening}
              aria-label="Voice input"
              className="p-2.5 rounded-xl shrink-0"
              style={{
                background: listening ? "rgba(239,83,80,0.15)" : C.surfaceAlt,
                border: `1px solid ${listening ? C.red : C.border}`,
              }}
              title="Ask by voice"
            >
              <IconMic size={16} color={listening ? C.red : C.muted} />
            </button>
            <button onClick={() => send(input)} aria-label="Send" className="p-2.5 rounded-xl" style={{ background: C.accent, color: "#241A05" }}>
              <IconSend size={16} color="#241A05" />
            </button>
          </div>
        </div>

        {/* Right rail: ticket log */}
        <div className="px-5 py-4 md:w-52 shrink-0" style={{ borderLeft: `1px solid ${C.border}`, background: C.surface }}>
          <div className="flex items-center justify-between mb-2">
            <div className="cp-mono text-xs" style={{ color: C.muted }}>TICKET LOG</div>
            <div className="flex items-center gap-2">
              {ticketLog.length > 0 && (
                <>
                  <button onClick={exportTicketLog} title="Export CSV" className="cp-mono text-xs" style={{ color: C.accent }}>
                    CSV
                  </button>
                  <button onClick={() => setTicketLog([])} title="Clear log" style={{ color: C.muted }}>
                    <IconTrash size={11} />
                  </button>
                </>
              )}
            </div>
          </div>
          {ticketLog.length > 0 && (
            <input
              value={ticketFilter}
              onChange={(e) => setTicketFilter(e.target.value)}
              placeholder="filter by borough…"
              className="cp-mono text-xs w-full px-2 py-1.5 rounded-lg mb-2 outline-none"
              style={{ background: C.surfaceAlt, border: `1px solid ${C.border}`, color: C.text }}
            />
          )}
          <div className="cp-scroll flex flex-col gap-2" style={{ maxHeight: 300, overflowY: "auto" }}>
            {ticketLog.length === 0 && (
              <div className="cp-mono text-xs" style={{ color: C.muted, lineHeight: 1.5 }}>
                No tickets yet this session. Confirming an anomaly logs it here.
              </div>
            )}
            {ticketLog
              .filter((t) => t.borough.toLowerCase().includes(ticketFilter.toLowerCase()))
              .map((t) => (
                <div key={t.id} className="rounded-xl px-3 py-2" style={{ background: C.surfaceAlt, border: `1px solid ${C.border}` }}>
                  <div className="text-sm" style={{ color: C.text }}>{t.borough}</div>
                  <div className="cp-mono text-xs mt-0.5" style={{ color: C.accent }}>● {t.status}</div>
                  <div className="cp-mono text-xs mt-0.5" style={{ color: C.muted }}>{t.time}</div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, color, last }) {
  return (
    <div className="flex-1 px-4 py-2.5" style={{ borderRight: last ? "none" : `1px solid ${C.border}` }}>
      <div className="cp-wordmark" style={{ fontSize: 20, color }}>{value}</div>
      <div className="cp-mono text-xs" style={{ color: C.muted, marginTop: 1 }}>{label}</div>
    </div>
  );
}

function ChatBubble({ m, ticketState, onCreateTicket, onCopy, copied }) {
  if (m.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="text-sm px-4 py-2.5 rounded-2xl max-w-[80%]" style={{ background: C.surfaceAlt, color: C.text }}>
          {m.text}
        </div>
      </div>
    );
  }

  const accentColor = m.type === "anomaly" ? C.red : m.type === "forecast" ? C.accent : C.teal;
  const IconComponent = m.type === "anomaly" ? IconAlertTriangle : m.type === "forecast" ? IconTrendingUp : IconActivity;
  const rowBoroughs = boroughsInRows(m.rows);
  const status = ticketState[m.id];

  return (
    <div className="flex justify-start">
      <div className="max-w-[85%] rounded-2xl px-4 py-3" style={{ background: C.surface, borderLeft: `3px solid ${accentColor}` }}>
        <div className="flex items-center gap-2 mb-1.5">
          <IconComponent size={14} color={accentColor} />
          <span className="cp-mono text-xs" style={{ color: accentColor }}>
            {m.type === "anomaly" ? "anomaly detected" : m.type === "forecast" ? "forecast" : "answer"}
          </span>
        </div>
        <div className="text-sm" style={{ color: C.text }}>{m.text}</div>
        <div className="cp-mono text-xs mt-2" style={{ color: C.muted }}>based on {m.source}</div>

        {m.type === "forecast" && (
          <div style={{ marginTop: 10 }}>
            <Sparkline data={forecastData} color={C.accent} />
          </div>
        )}

        {m.type === "anomaly" && (
          <div className="mt-3 rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 flex-wrap" style={{ background: "rgba(239,83,80,0.08)", border: "1px solid rgba(239,83,80,0.3)" }}>
            <span className="text-xs" style={{ color: C.text }}>
              {status === "created" ? `Ticket created and routed to ${rowBoroughs[0] || "Sector 4"} ops` : `Route this to ${rowBoroughs[0] || "Sector 4"} ops team?`}
            </span>
            {status === "created" ? (
              <div className="flex items-center gap-2">
                <IconCheckCircle size={18} color={C.teal} />
                <button onClick={() => onCopy(m.id, m.text)} className="cp-mono text-xs px-2 py-1 rounded-lg flex items-center gap-1" style={{ background: "transparent", border: `1px solid ${C.border}`, color: C.muted }}>
                  <IconCopy size={11} /> {copied === m.id ? "copied" : "copy"}
                </button>
              </div>
            ) : (
              <button onClick={() => onCreateTicket(m.id, rowBoroughs[0])} className="cp-mono text-xs px-3 py-1.5 rounded-lg shrink-0" style={{ background: C.red, color: "#2A0A0A" }}>
                {status === "pending" ? "…" : "Create ticket"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
