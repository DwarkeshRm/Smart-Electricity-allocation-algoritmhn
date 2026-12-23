"""
Smart Electricity Allocation – Synthetic Dataset Generator
============================================================
Creates realistic city-level electricity data for testing.  All generated
data is clearly labelled as **SYNTHETIC** and is not based on real-world
measurements.

Geographic coordinates are centred on Hyderabad, India.
"""

import numpy as np
import pandas as pd


# Realistic zone names (Hyderabad / Bangalore style)
_ZONE_NAMES = [
    "Koramangala", "Whitefield", "Electronic City", "Banjara Hills",
    "Jubilee Hills", "Gachibowli", "HITEC City", "Madhapur",
    "Kukatpally", "Ameerpet", "Secunderabad", "Begumpet",
    "Miyapur", "Kondapur", "Manikonda", "Tolichowki",
    "LB Nagar", "Dilsukhnagar", "Charminar", "Mehdipatnam",
    "Uppal", "Nacharam", "Malakpet", "Abids", "Nampally",
    "Somajiguda", "Lingampally", "Shamshabad", "Rajendranagar",
    "Malkajgiri",
]


def generate_synthetic_dataset(n_areas: int = 15,
                                seed: int = 42) -> pd.DataFrame:
    """
    Generate a realistic synthetic electricity-demand dataset.

    Parameters
    ----------
    n_areas : number of city zones to create (3–50).
    seed    : random seed for reproducibility.

    Returns
    -------
    pd.DataFrame with columns:
        area_id, area_name, area_type, historical_consumption,
        current_demand, peak_demand, population, critical_facilities,
        min_required, latitude, longitude
    """
    rng = np.random.default_rng(seed)
    n_areas = max(3, min(n_areas, 50))

    # --- Zone names ---
    names = list(_ZONE_NAMES[:n_areas])
    while len(names) < n_areas:
        names.append(f"Zone_{len(names) + 1}")

    # --- Area types (~50 % residential, ~25 % industrial, ~25 % commercial) ---
    type_probs = [0.50, 0.25, 0.25]
    types = rng.choice(["residential", "industrial", "commercial"],
                       size=n_areas, p=type_probs)

    # --- Current demand (MW) ---
    demand_ranges = {
        "residential": (50, 300),
        "industrial":  (100, 500),
        "commercial":  (30, 200),
    }
    current_demand = np.array([
        rng.uniform(*demand_ranges[t]) for t in types
    ])

    # --- Derived columns ---
    historical_consumption = current_demand * rng.uniform(0.85, 1.15, n_areas)
    peak_demand = current_demand * rng.uniform(1.10, 1.40, n_areas)

    # --- Population ---
    pop_ranges = {
        "residential": (50_000, 500_000),
        "industrial":  (10_000, 100_000),
        "commercial":  (20_000, 200_000),
    }
    population = np.array([
        rng.integers(*pop_ranges[t]) for t in types
    ])

    # --- Critical facilities ---
    cf_ranges = {
        "residential": (0, 6),   # upper exclusive in rng.integers
        "industrial":  (0, 4),
        "commercial":  (0, 3),
    }
    critical_facilities = np.array([
        rng.integers(*cf_ranges[t]) for t in types
    ])

    # --- Minimum required electricity ---
    #  Base 20 % of demand + 5 % per critical facility, capped at demand
    min_required = current_demand * (0.20 + 0.05 * critical_facilities)
    min_required = np.minimum(min_required, current_demand)

    # --- Coordinates (centred on Hyderabad: 17.385°N, 78.4867°E) ---
    lat_centre, lon_centre = 17.385, 78.4867
    latitudes  = lat_centre + rng.uniform(-0.10, 0.10, n_areas)
    longitudes = lon_centre + rng.uniform(-0.10, 0.10, n_areas)

    # --- Assemble DataFrame ---
    df = pd.DataFrame({
        "area_id":                 np.arange(1, n_areas + 1),
        "area_name":               names,
        "area_type":               types,
        "historical_consumption":  np.round(historical_consumption, 2),
        "current_demand":          np.round(current_demand, 2),
        "peak_demand":             np.round(peak_demand, 2),
        "population":              population,
        "critical_facilities":     critical_facilities,
        "min_required":            np.round(min_required, 2),
        "latitude":                np.round(latitudes, 6),
        "longitude":               np.round(longitudes, 6),
    })

    return df


def get_default_supply(df: pd.DataFrame) -> float:
    """
    Suggest a default constrained supply ≈ 70 % of total current demand.

    This creates a meaningful shortage scenario for testing.
    """
    return round(df["current_demand"].sum() * 0.70, 2)
