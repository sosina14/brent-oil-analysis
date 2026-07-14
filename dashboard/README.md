# Task 3 — Brent Oil Price Change Point Dashboard

An interactive dashboard for exploring Brent crude price history alongside the
compiled key-events dataset (Task 1) and the Bayesian change point results
(Task 2).

## Structure

```
dashboard/
├── backend/          Flask API
│   ├── app.py
│   └── requirements.txt
└── frontend/         React app
    ├── package.json
    ├── public/index.html
    └── src/
        ├── App.jsx        main dashboard
        ├── App.css
        ├── api.js         backend client
        ├── index.js
        └── index.css      design tokens
```

## 1. Backend setup

```bash
cd dashboard/backend
pip install -r requirements.txt
python app.py
```

Runs on `http://localhost:5000`. Endpoints:

| Endpoint | Description |
|---|---|
| `GET /api/health` | Liveness check |
| `GET /api/prices?start=&end=` | Daily prices, optionally date-filtered, auto-downsampled for large ranges |
| `GET /api/prices/summary?start=&end=` | Mean/min/max price and return volatility for a range |
| `GET /api/events` | The Task 1 event dataset (`data/raw/key_events.csv`) |
| `GET /api/changepoints` | Task 2's detected change point(s) |

The backend reads directly from `data/raw/BrentOilPrices.csv` and
`data/raw/key_events.csv`, so no data copying is needed — just make sure
those files exist in the repo root's `data/raw/` folder.

### Loading your real Task 2 results

`GET /api/changepoints` looks for `data/processed/changepoint_results.json`.
Until that file exists, the API serves a clearly-labeled placeholder (and the
dashboard shows a warning banner saying so).

To generate the real file: open `Task_2_Bayesian_ChangePoint.ipynb`, and after
the section that computes `tau_date`, `mu1_mean`, `mu2_mean`, `pct_change`,
and `prob_increase`, paste in the contents of
`scripts/export_changepoint_results.py` as a new final cell and run it. It
writes `data/processed/changepoint_results.json`, which the dashboard will
pick up automatically on next reload — no backend restart needed.

## 2. Frontend setup

```bash
cd dashboard/frontend
npm install
npm start
```

Runs on `http://localhost:3000` and expects the backend at
`http://localhost:5000` by default. To point at a different backend URL, set:

```bash
REACT_APP_API_URL=http://your-backend-host:5000 npm start
```

## Features

- **Date range filters** — preset buttons (2008 crisis, 2014–16 collapse,
  2020 COVID) plus free-form from/to date pickers.
- **Event highlight** — toggle event reference lines on the price chart;
  clicking an event both highlights its line and opens a detail panel.
- **Drill-down** — clicking any event in the list or on the "core sample"
  strip zooms the chart to a ±1 year window around that event.
- **Category filters** — toggle event categories (Geopolitical Conflict,
  Economic Shock, OPEC Policy, Sanctions, Market Event) on/off.
- **Change point overlay** — the detected break (`tau`) and its 95% credible
  interval are drawn directly on the chart.
- **Core sample strip** — a compact horizontal strip beneath the chart
  showing every event as a colored tick positioned by date, echoing a
  geological drill-core log (a nod to Brent being a physical crude stream).
- Responsive down to mobile (single-column layout below ~780px).

## Screenshots

Take screenshots of the running dashboard (full view, an event drill-down,
and the mobile layout) and drop them in `dashboard/screenshots/` for the
final submission — the brief asks for these as a deliverable.
