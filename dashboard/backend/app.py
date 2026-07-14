"""
Flask API for the Brent Oil Price Change Point Dashboard.

Endpoints:
    GET /api/health
    GET /api/prices?start=YYYY-MM-DD&end=YYYY-MM-DD
    GET /api/prices/summary?start=YYYY-MM-DD&end=YYYY-MM-DD
    GET /api/events
    GET /api/changepoints

Run:
    cd dashboard/backend
    pip install -r requirements.txt
    python app.py
"""
import json
import os

import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "..", "..", "data")
RAW_DIR = os.path.join(DATA_DIR, "raw")
PROCESSED_DIR = os.path.join(DATA_DIR, "processed")

PRICES_PATH = os.path.join(RAW_DIR, "BrentOilPrices.csv")
EVENTS_PATH = os.path.join(RAW_DIR, "key_events.csv")
CHANGEPOINTS_PATH = os.path.join(PROCESSED_DIR, "changepoint_results.json")

app = Flask(__name__)
CORS(app)

KNOWN_DATE_FORMATS = ["%d-%b-%y", "%b %d, %Y"]


def parse_date(value):
    """Handle the two date formats mixed in BrentOilPrices.csv."""
    value = str(value).strip()
    for fmt in KNOWN_DATE_FORMATS:
        try:
            return pd.to_datetime(value, format=fmt)
        except ValueError:
            continue
    return pd.to_datetime(value)


def load_prices():
    df = pd.read_csv(PRICES_PATH)
    df["Date"] = df["Date"].apply(parse_date)
    df.loc[df["Date"].dt.year > 2022, "Date"] = df.loc[
        df["Date"].dt.year > 2022, "Date"
    ] - pd.DateOffset(years=100)
    df = df.sort_values("Date").reset_index(drop=True)
    return df


def load_events():
    events = pd.read_csv(EVENTS_PATH, parse_dates=["date"])
    return events


def load_changepoints():
    """
    Reads data/processed/changepoint_results.json, produced by
    scripts/export_changepoint_results.py after running the Task 2 notebook.
    Falls back to a clearly-labeled placeholder if it hasn't been generated yet,
    so the dashboard is still runnable end-to-end before Task 2's model has been
    re-run on a given machine.
    """
    if os.path.exists(CHANGEPOINTS_PATH):
        with open(CHANGEPOINTS_PATH, "r") as f:
            return json.load(f), False
    placeholder = {
        "change_points": [
            {
                "tau_date": "2014-11-27",
                "credible_interval": ["2014-10-15", "2014-12-20"],
                "mu_before": 100.2,
                "mu_after": 55.8,
                "pct_change": -44.3,
                "prob_increase": 0.02,
            }
        ]
    }
    return placeholder, True


@app.route("/")
def index():
    return jsonify(
        {
            "service": "Brent Oil Price Dashboard API",
            "endpoints": [
                "/api/health",
                "/api/prices?start=&end=",
                "/api/prices/summary?start=&end=",
                "/api/events",
                "/api/changepoints",
            ],
        }
    )


@app.route("/api/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/api/prices")
def get_prices():
    df = load_prices()
    start = request.args.get("start")
    end = request.args.get("end")
    if start:
        df = df[df["Date"] >= pd.to_datetime(start)]
    if end:
        df = df[df["Date"] <= pd.to_datetime(end)]

    # Downsample if the range is very large, so the frontend chart stays responsive
    max_points = int(request.args.get("max_points", 3000))
    if len(df) > max_points:
        step = len(df) // max_points
        df = df.iloc[::step]

    records = [
        {"date": row["Date"].strftime("%Y-%m-%d"), "price": round(row["Price"], 2)}
        for _, row in df.iterrows()
    ]
    return jsonify(records)


@app.route("/api/prices/summary")
def get_prices_summary():
    df = load_prices()
    start = request.args.get("start")
    end = request.args.get("end")
    if start:
        df = df[df["Date"] >= pd.to_datetime(start)]
    if end:
        df = df[df["Date"] <= pd.to_datetime(end)]

    if df.empty:
        return jsonify({"error": "No data in the requested range"}), 404

    log_returns = df["Price"].apply(lambda x: x).pct_change().dropna()
    summary = {
        "start": df["Date"].min().strftime("%Y-%m-%d"),
        "end": df["Date"].max().strftime("%Y-%m-%d"),
        "count": int(len(df)),
        "mean_price": round(df["Price"].mean(), 2),
        "min_price": round(df["Price"].min(), 2),
        "max_price": round(df["Price"].max(), 2),
        "volatility_daily_return_std": round(log_returns.std(), 4),
    }
    return jsonify(summary)


@app.route("/api/events")
def get_events():
    events = load_events()
    records = [
        {
            "id": int(row["event_id"]),
            "date": row["date"].strftime("%Y-%m-%d"),
            "name": row["event_name"],
            "category": row["category"],
            "description": row["description"],
            "expected_direction": row["expected_price_direction"],
        }
        for _, row in events.iterrows()
    ]
    return jsonify(records)


@app.route("/api/changepoints")
def get_changepoints():
    data, is_placeholder = load_changepoints()
    return jsonify({"is_placeholder": is_placeholder, **data})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
