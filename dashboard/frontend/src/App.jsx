import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
} from "recharts";
import { fetchPrices, fetchSummary, fetchEvents, fetchChangePoints } from "./api";
import "./App.css";

const CATEGORY_COLORS = {
  "Geopolitical Conflict": "var(--cat-conflict)",
  "Geopolitical Shock": "var(--cat-conflict)",
  "Economic Shock": "var(--cat-economic)",
  "OPEC Policy": "var(--cat-opec)",
  Sanctions: "var(--cat-sanctions)",
  "Market Event": "var(--cat-market)",
};

const PRESETS = [
  { label: "All time", start: "1987-05-20", end: "2022-09-30" },
  { label: "2008 crisis", start: "2007-06-01", end: "2009-12-31" },
  { label: "2014–16 collapse", start: "2014-01-01", end: "2016-12-31" },
  { label: "2020 COVID", start: "2019-10-01", end: "2020-12-31" },
];

function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}

function CoreSampleStrip({ events, minDate, maxDate, activeCategories, onSelect, selectedId, changePoint }) {
  const totalDays = daysBetween(minDate, maxDate) || 1;
  const posPct = (date) => (daysBetween(minDate, date) / totalDays) * 100;

  return (
    <div className="core-strip" aria-label="Event core sample — event density across the selected range">
      <div className="core-strip-track">
        {events
          .filter((e) => activeCategories.has(e.category))
          .map((e) => (
            <button
              key={e.id}
              className={`core-tick ${selectedId === e.id ? "core-tick-active" : ""}`}
              style={{
                left: `${posPct(e.date)}%`,
                background: CATEGORY_COLORS[e.category] || "var(--text-muted)",
              }}
              title={`${e.name} — ${e.date}`}
              onClick={() => onSelect(e)}
            />
          ))}
        {changePoint && (
          <div
            className="core-tick-cp"
            style={{ left: `${posPct(changePoint.tau_date)}%` }}
            title={`Detected change point — ${changePoint.tau_date}`}
          />
        )}
      </div>
      <div className="core-strip-labels">
        <span>{minDate}</span>
        <span>{maxDate}</span>
      </div>
    </div>
  );
}

export default function App() {
  const [range, setRange] = useState(PRESETS[0]);
  const [prices, setPrices] = useState([]);
  const [summary, setSummary] = useState(null);
  const [events, setEvents] = useState([]);
  const [changePoints, setChangePoints] = useState(null);
  const [activeCategories, setActiveCategories] = useState(new Set(Object.keys(CATEGORY_COLORS)));
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showEventLines, setShowEventLines] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvents().then(setEvents).catch(() => setEvents([]));
    fetchChangePoints().then(setChangePoints).catch(() => setChangePoints(null));
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchPrices(range.start, range.end), fetchSummary(range.start, range.end)])
      .then(([p, s]) => {
        setPrices(p);
        setSummary(s);
      })
      .catch(() => {
        setPrices([]);
        setSummary(null);
      })
      .finally(() => setLoading(false));
  }, [range]);

  const toggleCategory = useCallback((cat) => {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      next.has(cat) ? next.delete(cat) : next.add(cat);
      return next;
    });
  }, []);

  const visibleEvents = useMemo(
    () =>
      events.filter(
        (e) =>
          activeCategories.has(e.category) &&
          e.date >= range.start &&
          e.date <= range.end
      ),
    [events, activeCategories, range]
  );

  const changePoint = changePoints?.change_points?.[0];

  const zoomToEvent = (event) => {
    const start = new Date(event.date);
    const end = new Date(event.date);
    start.setDate(start.getDate() - 365);
    end.setDate(end.getDate() + 365);
    setRange({
      label: event.name,
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
    });
    setSelectedEvent(event);
  };

  return (
    <div className="dashboard">
      <header className="header">
        <div>
          <p className="eyebrow">Birhan Energies · Change Point Explorer</p>
          <h1>Brent Crude — Structural Break Explorer</h1>
        </div>
        {changePoints?.is_placeholder && (
          <div className="badge-warning">
            Showing placeholder change point — run <code>scripts/export_changepoint_results.py</code> after Task 2 to load real results.
          </div>
        )}
      </header>

      <section className="summary-bar">
        {summary ? (
          <>
            <Stat label="Range" value={`${summary.start} → ${summary.end}`} />
            <Stat label="Mean price" value={`$${summary.mean_price}`} />
            <Stat label="Min / Max" value={`$${summary.min_price} / $${summary.max_price}`} />
            <Stat label="Daily volatility" value={summary.volatility_daily_return_std} />
          </>
        ) : (
          <span className="text-muted">Loading summary…</span>
        )}
      </section>

      <div className="filters">
        <div className="preset-group">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              className={`preset-btn ${range.label === p.label ? "preset-btn-active" : ""}`}
              onClick={() => {
                setRange(p);
                setSelectedEvent(null);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="date-inputs">
          <label>
            From
            <input
              type="date"
              value={range.start}
              onChange={(e) => setRange({ label: "Custom", start: e.target.value, end: range.end })}
            />
          </label>
          <label>
            To
            <input
              type="date"
              value={range.end}
              onChange={(e) => setRange({ label: "Custom", start: range.start, end: e.target.value })}
            />
          </label>
        </div>
        <label className="checkbox-inline">
          <input type="checkbox" checked={showEventLines} onChange={() => setShowEventLines((v) => !v)} />
          Show event lines on chart
        </label>
      </div>

      <div className="category-legend">
        {Object.entries(CATEGORY_COLORS).map(([cat, color]) => (
          <button
            key={cat}
            className={`legend-chip ${activeCategories.has(cat) ? "" : "legend-chip-off"}`}
            style={{ "--chip-color": color }}
            onClick={() => toggleCategory(cat)}
          >
            <span className="legend-dot" />
            {cat}
          </button>
        ))}
      </div>

      <section className="chart-panel">
        {loading ? (
          <div className="loading">Loading price series…</div>
        ) : (
          <ResponsiveContainer width="100%" height={420}>
            <ComposedChart data={prices} margin={{ top: 10, right: 24, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" />
              <XAxis dataKey="date" tick={{ fill: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: 11 }} minTickGap={60} />
              <YAxis
                tick={{ fill: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: 11 }}
                label={{ value: "USD / barrel", angle: -90, position: "insideLeft", fill: "var(--text-muted)" }}
              />
              <Tooltip
                contentStyle={{ background: "var(--bg-panel-raised)", border: "1px solid var(--border)", fontFamily: "var(--font-mono)" }}
                labelStyle={{ color: "var(--text)" }}
              />
              {changePoint && (
                <ReferenceArea
                  x1={changePoint.credible_interval[0]}
                  x2={changePoint.credible_interval[1]}
                  fill="var(--gold)"
                  fillOpacity={0.08}
                />
              )}
              {changePoint && (
                <ReferenceLine
                  x={changePoint.tau_date}
                  stroke="var(--gold)"
                  strokeDasharray="4 3"
                  label={{ value: "Detected break", fill: "var(--gold)", fontSize: 11, position: "top" }}
                />
              )}
              {showEventLines &&
                visibleEvents.map((e) => (
                  <ReferenceLine
                    key={e.id}
                    x={e.date}
                    stroke={CATEGORY_COLORS[e.category] || "var(--text-muted)"}
                    strokeOpacity={selectedEvent?.id === e.id ? 0.9 : 0.35}
                    strokeWidth={selectedEvent?.id === e.id ? 2 : 1}
                  />
                ))}
              <Line type="monotone" dataKey="price" stroke="var(--price-line)" dot={false} strokeWidth={1.5} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        )}

        <CoreSampleStrip
          events={events}
          minDate={range.start}
          maxDate={range.end}
          activeCategories={activeCategories}
          onSelect={zoomToEvent}
          selectedId={selectedEvent?.id}
          changePoint={changePoint}
        />
      </section>

      <section className="lower-grid">
        <div className="panel">
          <h2>Events in view ({visibleEvents.length})</h2>
          <ul className="event-list">
            {visibleEvents.map((e) => (
              <li key={e.id} className={selectedEvent?.id === e.id ? "event-row-active" : ""}>
                <button className="event-row" onClick={() => zoomToEvent(e)}>
                  <span className="event-dot" style={{ background: CATEGORY_COLORS[e.category] }} />
                  <div>
                    <div className="event-name">{e.name}</div>
                    <div className="event-meta">
                      {e.date} · {e.category}
                    </div>
                  </div>
                </button>
              </li>
            ))}
            {visibleEvents.length === 0 && <p className="text-muted">No events in this range/category selection.</p>}
          </ul>
        </div>

        <div className="panel">
          <h2>{selectedEvent ? "Event detail" : "Detected change point"}</h2>
          {selectedEvent ? (
            <div className="detail-card">
              <p className="detail-title">{selectedEvent.name}</p>
              <p className="text-muted">
                {selectedEvent.date} · {selectedEvent.category}
              </p>
              <p>{selectedEvent.description}</p>
              <p className="text-muted">Expected direction: {selectedEvent.expected_direction}</p>
              <button className="preset-btn" onClick={() => setSelectedEvent(null)}>
                Clear selection
              </button>
            </div>
          ) : changePoint ? (
            <div className="detail-card">
              <p className="detail-title">Tau ≈ {changePoint.tau_date}</p>
              <p className="text-muted">
                95% credible interval: {changePoint.credible_interval[0]} → {changePoint.credible_interval[1]}
              </p>
              <p>
                Mean price shifted from <strong>${changePoint.mu_before}</strong> to{" "}
                <strong>${changePoint.mu_after}</strong> ({changePoint.pct_change > 0 ? "+" : ""}
                {changePoint.pct_change}%).
              </p>
              <p className="text-muted">P(increase) = {changePoint.prob_increase}</p>
            </div>
          ) : (
            <p className="text-muted">No change point results loaded yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  );
}
