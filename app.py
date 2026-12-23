"""
Smart Electricity Allocation – Flask REST API
===============================================
Pure JSON API backend for the React frontend.
All routes return JSON (except file downloads).

Run with:  python app.py
API base:  http://localhost:5000/api
"""

import os
import io
import json
import time

import numpy as np
import pandas as pd
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS

import algorithms
import metrics
import dataset_generator

# -----------------------------------------------------------------------
# App setup
# -----------------------------------------------------------------------
app = Flask(__name__)
CORS(app)  # allow React dev server to call the API

# Simple global state (fine for a single-user academic prototype).
app_state = {}


# -----------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------

def _validate_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Ensure the DataFrame has every column the algorithms need."""
    required = ["area_name", "area_type", "current_demand", "min_required"]
    missing = [c for c in required if c not in df.columns]
    if missing:
        raise ValueError(f"Missing required columns: {', '.join(missing)}")

    if "area_id" not in df.columns:
        df.insert(0, "area_id", range(1, len(df) + 1))
    if "historical_consumption" not in df.columns:
        df["historical_consumption"] = df["current_demand"]
    if "critical_facilities" not in df.columns:
        df["critical_facilities"] = 0
    if "population" not in df.columns:
        df["population"] = 50_000
    if "peak_demand" not in df.columns:
        df["peak_demand"] = (df["current_demand"] * 1.2).round(2)
    if "latitude" not in df.columns:
        df["latitude"] = np.nan
    if "longitude" not in df.columns:
        df["longitude"] = np.nan

    for col in ["current_demand", "min_required", "historical_consumption",
                "peak_demand", "population", "critical_facilities",
                "latitude", "longitude"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    return df


def _process_data(df, total_supply, alpha, beta, gamma):
    """Run all algorithms + metrics and populate app_state."""
    results = algorithms.run_all_algorithms(df, total_supply, alpha, beta, gamma)
    metrics_df = metrics.compare_algorithms(df, results, total_supply)

    app_state.update({
        "df": df,
        "total_supply": total_supply,
        "alpha": alpha,
        "beta": beta,
        "gamma": gamma,
        "results": results,
        "metrics_df": metrics_df,
    })


def _compute_critical_safety(df, results):
    """
    Evaluates how effectively each algorithm safeguards zones with critical facilities.
    Returns counts of safe vs compromised zones and lists of specific shortfalls.
    """
    crit_mask = (df["critical_facilities"] > 0) | (df["min_required"] > 0)
    crit_df = df[crit_mask]
    total_crit_areas = len(crit_df)
    total_facilities = int(df["critical_facilities"].sum())
    total_min_req = float(df["min_required"].sum())

    algorithms_safety = {}

    for name, info in results.items():
        allocs = info["allocations"]
        compromised = []
        safe_count = 0

        for idx, row in crit_df.iterrows():
            alloc_val = float(allocs[idx])
            min_req = float(row["min_required"])
            
            # Check if allocation drops below the non-negotiable lifeline requirement
            if alloc_val >= (min_req - 0.05):
                safe_count += 1
            else:
                deficit = round(min_req - alloc_val, 2)
                compromised.append({
                    "area_name": row["area_name"],
                    "area_type": row["area_type"],
                    "critical_facilities": int(row["critical_facilities"]),
                    "allocated": round(alloc_val, 2),
                    "min_required": round(min_req, 2),
                    "deficit": deficit,
                    "satisfaction_pct": round((alloc_val / min_req * 100), 1) if min_req > 0 else 100.0
                })

        algorithms_safety[name] = {
            "safe_count": safe_count,
            "compromised_count": len(compromised),
            "is_fully_safe": len(compromised) == 0,
            "compromised_areas": compromised
        }

    return {
        "total_critical_areas": total_crit_areas,
        "total_facilities": total_facilities,
        "total_min_required": round(total_min_req, 2),
        "algorithms": algorithms_safety
    }


def _compute_sector_breakdown(df, results):
    """
    Computes aggregated demand, allocation, and satisfaction rates
    grouped by area_type (residential, industrial, commercial).
    """
    sectors = [s for s in ["residential", "industrial", "commercial"] if s in df["area_type"].str.lower().unique()]
    # If other types exist, append them
    for s in df["area_type"].str.lower().unique():
        if s not in sectors:
            sectors.append(s)

    breakdown = {
        "sectors": sectors,
        "counts": {},
        "demands": {},
        "allocations": {},
        "satisfaction_rates": {}
    }

    for s in sectors:
        s_mask = df["area_type"].str.lower() == s
        s_count = int(s_mask.sum())
        s_demand = float(df.loc[s_mask, "current_demand"].sum())

        breakdown["counts"][s] = s_count
        breakdown["demands"][s] = round(s_demand, 2)
        breakdown["allocations"][s] = {}
        breakdown["satisfaction_rates"][s] = {}

        for name, info in results.items():
            s_alloc = float(info["allocations"][s_mask].sum())
            sat = (s_alloc / s_demand * 100) if s_demand > 1e-9 else 100.0
            breakdown["allocations"][s][name] = round(s_alloc, 2)
            breakdown["satisfaction_rates"][s][name] = round(sat, 1)

    return breakdown


def _build_response() -> dict:
    """Build the full JSON response from current app_state."""
    df = app_state["df"]
    total_supply = app_state["total_supply"]
    results = app_state["results"]
    metrics_df = app_state["metrics_df"]

    total_demand = float(df["current_demand"].sum())
    total_min_required = float(df["min_required"].sum())
    deficit = max(total_demand - total_supply, 0)
    deficit_pct = round(deficit / total_demand * 100, 1) if total_demand > 0 else 0

    # Severity status
    if total_supply >= total_demand:
        supply_status = "surplus"
    elif total_supply >= total_min_required:
        supply_status = "deficit"
    else:
        supply_status = "emergency"

    # --- Summary ---
    summary = {
        "total_supply":       round(total_supply, 2),
        "total_demand":       round(total_demand, 2),
        "total_min_required": round(total_min_required, 2),
        "deficit":            round(deficit, 2),
        "deficit_pct":        deficit_pct,
        "n_areas":            len(df),
        "supply_status":      supply_status,
    }

    # --- Metrics table ---
    mdf = metrics_df.reset_index()
    if "Algorithm" in mdf.columns:
        mdf = mdf.rename(columns={"Algorithm": "index"})
    metrics_table = mdf.to_dict("records")
    metrics_columns = metrics_df.columns.tolist()

    # --- Algorithm names ---
    algorithm_names = list(results.keys())

    # --- Allocation table ---
    allocation_table = []
    for idx, row in df.iterrows():
        entry = {
            "area_name":          row["area_name"],
            "area_type":          row["area_type"],
            "current_demand":     round(float(row["current_demand"]), 2),
            "min_required":       round(float(row["min_required"]), 2),
            "critical_facilities": int(row["critical_facilities"]),
        }
        for name, info in results.items():
            entry[name] = round(float(info["allocations"][idx]), 2)
        tpfa = results["TPFA (Proposed)"]["allocations"][idx]
        demand = row["current_demand"]
        entry["tpfa_satisfaction_pct"] = (
            round(float(tpfa / demand * 100), 1) if demand > 1e-9 else 100.0
        )
        allocation_table.append(entry)

    # --- Chart data ---
    areas = df["area_name"].tolist()
    demands = df["current_demand"].tolist()
    min_req = df["min_required"].tolist()

    alloc_data = {}
    sat_data = {}
    for name, info in results.items():
        alloc = info["allocations"]
        alloc_data[name] = [round(float(v), 2) for v in alloc]
        with np.errstate(divide="ignore", invalid="ignore"):
            sat = np.where(
                df["current_demand"].values > 1e-9,
                alloc / df["current_demand"].values * 100,
                100.0,
            )
        sat_data[name] = [round(float(v), 2) for v in sat]

    metrics_comparison = {}
    for col in metrics_df.columns:
        metrics_comparison[col] = {
            alg: round(float(metrics_df.loc[alg, col]), 4)
            for alg in metrics_df.index
        }

    chart_data = {
        "areas": areas,
        "demands": demands,
        "min_required": min_req,
        "allocations": alloc_data,
        "satisfaction_rates": sat_data,
        "metrics_comparison": metrics_comparison,
    }

    # --- Coordinates for client-side Leaflet map ---
    has_coords = (
        "latitude" in df.columns
        and "longitude" in df.columns
        and not df["latitude"].isna().all()
    )
    coordinates = []
    if has_coords:
        tpfa_alloc = results["TPFA (Proposed)"]["allocations"]
        for idx, row in df.iterrows():
            lat, lon = row["latitude"], row["longitude"]
            if pd.isna(lat) or pd.isna(lon):
                continue
            demand = row["current_demand"]
            alloc_val = float(tpfa_alloc[idx])
            sat_val = (alloc_val / demand * 100) if demand > 1e-9 else 100.0
            coordinates.append({
                "area_name":  row["area_name"],
                "area_type":  row["area_type"],
                "lat":        round(float(lat), 6),
                "lon":        round(float(lon), 6),
                "demand":     round(float(demand), 2),
                "allocation": round(alloc_val, 2),
                "satisfaction": round(sat_val, 1),
            })

    # --- Params ---
    params = {
        "alpha": app_state.get("alpha", 0.5),
        "beta":  app_state.get("beta", 0.3),
        "gamma": app_state.get("gamma", 0.2),
    }

    # --- New Advanced Analytics ---
    critical_safety = _compute_critical_safety(df, results)
    sector_breakdown = _compute_sector_breakdown(df, results)

    return {
        "summary":          summary,
        "metrics_table":    metrics_table,
        "metrics_columns":  metrics_columns,
        "algorithm_names":  algorithm_names,
        "allocation_table": allocation_table,
        "chart_data":       chart_data,
        "has_coordinates":  has_coords,
        "coordinates":      coordinates,
        "params":           params,
        "critical_safety":  critical_safety,
        "sector_breakdown": sector_breakdown,
    }


# -----------------------------------------------------------------------
# API Routes
# -----------------------------------------------------------------------

@app.route("/api/upload", methods=["POST"])
def api_upload():
    """Handle CSV upload, run all algorithms, return JSON results."""
    try:
        f = request.files.get("dataset")
        if not f or f.filename == "":
            return jsonify({"error": "No CSV file provided."}), 400

        df = pd.read_csv(f)
        df = _validate_columns(df)

        total_supply = float(request.form.get("total_supply", 0))
        if total_supply <= 0:
            return jsonify({"error": "Total supply must be a positive number."}), 400

        alpha = float(request.form.get("alpha", 0.5))
        beta  = float(request.form.get("beta", 0.3))
        gamma = float(request.form.get("gamma", 0.2))

        _process_data(df, total_supply, alpha, beta, gamma)

        response = _build_response()
        response["message"] = "Dataset uploaded and analysis complete!"
        return jsonify(response)

    except ValueError as e:
        return jsonify({"error": f"Data error: {e}"}), 400
    except Exception as e:
        return jsonify({"error": f"Unexpected error: {e}"}), 500


@app.route("/api/generate", methods=["POST"])
def api_generate():
    """Generate synthetic data, run algorithms, return JSON results."""
    try:
        data = request.get_json(silent=True) or {}
        n_areas = int(data.get("n_areas", 15))
        alpha   = float(data.get("alpha", 0.5))
        beta    = float(data.get("beta", 0.3))
        gamma   = float(data.get("gamma", 0.2))

        df = dataset_generator.generate_synthetic_dataset(n_areas=n_areas)

        supply_val = data.get("total_supply")
        if supply_val and str(supply_val).strip():
            total_supply = float(supply_val)
        else:
            total_supply = dataset_generator.get_default_supply(df)

        _process_data(df, total_supply, alpha, beta, gamma)

        response = _build_response()
        response["message"] = (
            f"Synthetic dataset ({n_areas} areas) generated. "
            f"Supply: {total_supply:.2f} MW."
        )
        return jsonify(response)

    except Exception as e:
        return jsonify({"error": f"Error: {e}"}), 500


@app.route("/api/simulate", methods=["POST"])
def api_simulate():
    """
    Live real-time supply stress-test & recalculation endpoint.
    Recalculates allocations instantly on the active dataset without reloading.
    """
    try:
        if app_state.get("df") is None:
            return jsonify({"error": "No dataset currently loaded to simulate."}), 400

        data = request.get_json(silent=True) or {}
        total_supply = float(data.get("total_supply", app_state["total_supply"]))
        alpha = float(data.get("alpha", app_state.get("alpha", 0.5)))
        beta  = float(data.get("beta", app_state.get("beta", 0.3)))
        gamma = float(data.get("gamma", app_state.get("gamma", 0.2)))

        _process_data(app_state["df"], total_supply, alpha, beta, gamma)

        response = _build_response()
        response["message"] = f"Simulated Grid Supply: {total_supply:.2f} MW"
        return jsonify(response)

    except Exception as e:
        return jsonify({"error": f"Simulation error: {e}"}), 500


@app.route("/api/download-report")
def api_download_report():
    """Download a CSV report with all allocations."""
    if app_state.get("df") is None:
        return jsonify({"error": "No data to download."}), 404

    df = app_state["df"].copy()
    results = app_state["results"]

    for name, info in results.items():
        df[f"{name} (MW)"] = np.round(info["allocations"], 2)

    tpfa = results["TPFA (Proposed)"]["allocations"]
    with np.errstate(divide="ignore", invalid="ignore"):
        df["TPFA Satisfaction (%)"] = np.where(
            df["current_demand"] > 1e-9,
            np.round(tpfa / df["current_demand"] * 100, 1),
            100.0,
        )

    totals = {col: "" for col in df.columns}
    totals["area_name"] = "TOTAL"
    for col in ["current_demand", "min_required", "historical_consumption", "peak_demand"]:
        if col in df.columns:
            totals[col] = round(df[col].sum(), 2)
    for name in results:
        col = f"{name} (MW)"
        totals[col] = round(df[col].sum(), 2)
    df = pd.concat([df, pd.DataFrame([totals])], ignore_index=True)

    buf = io.BytesIO()
    df.to_csv(buf, index=False, encoding="utf-8")
    buf.seek(0)
    return send_file(buf, mimetype="text/csv", as_attachment=True,
                     download_name="allocation_report.csv")


@app.route("/api/download-sample")
def api_download_sample():
    """Download a sample CSV for reference."""
    sample = dataset_generator.generate_synthetic_dataset(n_areas=10, seed=99)
    buf = io.BytesIO()
    sample.to_csv(buf, index=False, encoding="utf-8")
    buf.seek(0)
    return send_file(buf, mimetype="text/csv", as_attachment=True,
                     download_name="sample_dataset.csv")


# -----------------------------------------------------------------------
# Entry point
# -----------------------------------------------------------------------

if __name__ == "__main__":
    print("\n[*] Smart Electricity Allocation API")
    print("    API running at http://localhost:5000/api")
    print("    React frontend at http://localhost:3000\n")
    app.run(debug=True, port=5000)
