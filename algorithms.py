"""
Smart Electricity Allocation – Core Algorithms
================================================
Implements four allocation strategies:
  1. Equal Allocation
  2. Demand-Proportional Allocation
  3. Historical-Consumption Allocation
  4. TPFA – Tiered Priority Fair-Share Allocation (Proposed)

Each public allocation function accepts a pandas DataFrame and a total
available supply (MW) and returns a numpy array of allocations (MW),
one entry per area, in the same order as the DataFrame rows.
"""

import time
import numpy as np
import pandas as pd


# ---------------------------------------------------------------------------
# Helper: Priority-weight calculation for TPFA
# ---------------------------------------------------------------------------

def calculate_priority_weights(df: pd.DataFrame,
                               alpha: float = 0.5,
                               beta: float = 0.3,
                               gamma: float = 0.2) -> np.ndarray:
    """
    Compute a composite priority weight for each area.

    Parameters
    ----------
    df : DataFrame with columns 'critical_facilities', 'area_type', 'population'.
    alpha : weight for critical-service score   (default 0.5)
    beta  : weight for area-type importance     (default 0.3)
    gamma : weight for population density       (default 0.2)

    Returns
    -------
    np.ndarray of priority weights, one per row.
    """
    # --- Critical-service score (min-max normalised to [0, 1]) ---
    cf = df["critical_facilities"].values.astype(float)
    cf_min, cf_max = cf.min(), cf.max()
    if cf_max - cf_min > 0:
        critical_score = (cf - cf_min) / (cf_max - cf_min)
    else:
        critical_score = np.full(len(cf), 0.5)

    # --- Area-type weight ---
    type_map = {"residential": 1.2, "industrial": 1.0, "commercial": 0.8}
    area_type_raw = df["area_type"].str.lower().map(type_map).fillna(1.0).values
    area_type_score = area_type_raw / 1.2          # normalise to [0, 1]

    # --- Population score (min-max normalised to [0, 1]) ---
    pop = df["population"].values.astype(float)
    pop_min, pop_max = pop.min(), pop.max()
    if pop_max - pop_min > 0:
        pop_score = (pop - pop_min) / (pop_max - pop_min)
    else:
        pop_score = np.full(len(pop), 0.5)

    weights = alpha * critical_score + beta * area_type_score + gamma * pop_score
    weights = np.maximum(weights, 0.1)             # floor at 0.1
    return weights


# ---------------------------------------------------------------------------
# 1. Equal Allocation
# ---------------------------------------------------------------------------

def equal_allocation(df: pd.DataFrame, total_supply: float) -> np.ndarray:
    """
    Divide *total_supply* equally among all areas, capping each at its
    current demand and iteratively redistributing the surplus.

    Returns
    -------
    np.ndarray – allocation in MW per area.
    """
    n = len(df)
    demands = df["current_demand"].values.astype(float)
    alloc = np.zeros(n)
    remaining = total_supply
    active = np.ones(n, dtype=bool)

    for _ in range(100):                              # safety cap
        n_active = active.sum()
        if n_active == 0 or remaining < 1e-9:
            break
        share = remaining / n_active
        surplus = 0.0
        for i in range(n):
            if not active[i]:
                continue
            give = min(share, demands[i] - alloc[i])
            alloc[i] += give
            remaining -= give
            if alloc[i] >= demands[i] - 1e-9:
                active[i] = False
                surplus += share - give
        remaining += 0                                # nothing extra needed
        if surplus < 1e-9:
            break

    return np.round(alloc, 4)


# ---------------------------------------------------------------------------
# 2. Demand-Proportional Allocation
# ---------------------------------------------------------------------------

def proportional_allocation(df: pd.DataFrame, total_supply: float) -> np.ndarray:
    """
    Allocate electricity proportionally to each area's current demand,
    capping at demand and redistributing surplus.

    Returns
    -------
    np.ndarray – allocation in MW per area.
    """
    demands = df["current_demand"].values.astype(float)
    alloc = np.zeros(len(demands))
    remaining = total_supply
    active = np.ones(len(demands), dtype=bool)

    for _ in range(100):
        d_active = demands[active]
        if d_active.sum() < 1e-9 or remaining < 1e-9:
            break
        shares = remaining * (d_active / d_active.sum())
        surplus = 0.0
        idx = np.where(active)[0]
        for j, i in enumerate(idx):
            give = min(shares[j], demands[i] - alloc[i])
            alloc[i] += give
            surplus += shares[j] - give
            if alloc[i] >= demands[i] - 1e-9:
                active[i] = False
        remaining = surplus
        if surplus < 1e-9:
            break

    return np.round(alloc, 4)


# ---------------------------------------------------------------------------
# 3. Historical-Consumption Allocation
# ---------------------------------------------------------------------------

def historical_allocation(df: pd.DataFrame, total_supply: float) -> np.ndarray:
    """
    Allocate proportionally to historical consumption, capping at current
    demand and redistributing surplus.  Falls back to demand-proportional
    if the column is missing or all zeros.

    Returns
    -------
    np.ndarray – allocation in MW per area.
    """
    if "historical_consumption" not in df.columns:
        return proportional_allocation(df, total_supply)

    hist = df["historical_consumption"].values.astype(float)
    if hist.sum() < 1e-9:
        return proportional_allocation(df, total_supply)

    demands = df["current_demand"].values.astype(float)
    alloc = np.zeros(len(demands))
    remaining = total_supply
    active = np.ones(len(demands), dtype=bool)

    for _ in range(100):
        h_active = hist[active]
        if h_active.sum() < 1e-9 or remaining < 1e-9:
            break
        shares = remaining * (h_active / h_active.sum())
        surplus = 0.0
        idx = np.where(active)[0]
        for j, i in enumerate(idx):
            give = min(shares[j], demands[i] - alloc[i])
            alloc[i] += give
            surplus += shares[j] - give
            if alloc[i] >= demands[i] - 1e-9:
                active[i] = False
        remaining = surplus
        if surplus < 1e-9:
            break

    return np.round(alloc, 4)


# ---------------------------------------------------------------------------
# 4. TPFA – Tiered Priority Fair-Share Allocation  (Proposed)
# ---------------------------------------------------------------------------

def tpfa_allocation(df: pd.DataFrame,
                    total_supply: float,
                    alpha: float = 0.5,
                    beta: float = 0.3,
                    gamma: float = 0.2) -> np.ndarray:
    """
    Tiered Priority Fair-Share Allocation.

    Phase logic
    -----------
    * **Scenario A** (surplus):  S >= D_total  → give everyone full demand.
    * **Scenario B** (standard shortage): M_total <= S < D_total
        - Tier 1: guarantee every area its min_required.
        - Tier 2: distribute remaining supply proportionally to
          priority-weighted remaining demand.
        - Cap & Redistribute loop.
    * **Scenario C** (extreme emergency): S < M_total
        - Weighted lifeline proration: x_i = S × (w_i·M_i) / Σ(w_k·M_k),
          capped at demand.

    Parameters
    ----------
    df : DataFrame with 'current_demand', 'min_required',
         'critical_facilities', 'area_type', 'population'.
    total_supply : available electricity in MW.
    alpha, beta, gamma : TPFA weight parameters (should sum to 1.0).

    Returns
    -------
    np.ndarray – allocation in MW per area.
    """
    n = len(df)
    demands = df["current_demand"].values.astype(float)
    min_req = df["min_required"].values.astype(float)
    weights = calculate_priority_weights(df, alpha, beta, gamma)

    D_total = demands.sum()
    M_total = min_req.sum()

    # ---------- Scenario A: Surplus / Exact ----------
    if total_supply >= D_total:
        return np.round(demands.copy(), 4)

    alloc = np.zeros(n)

    # ---------- Scenario C: Extreme Emergency ----------
    if total_supply < M_total:
        weighted_min = weights * min_req
        wm_sum = weighted_min.sum()
        if wm_sum < 1e-9:
            # Fallback: equal split
            return equal_allocation(df, total_supply)
        alloc = total_supply * (weighted_min / wm_sum)
        alloc = np.minimum(alloc, demands)
        return np.round(alloc, 4)

    # ---------- Scenario B: Standard Shortage ----------
    # Tier 1 – Lifeline allocation
    alloc = min_req.copy()
    remaining_supply = total_supply - M_total

    # Tier 2 – Priority-weighted fair share of the remainder
    rem_demand = demands - min_req                 # remaining unfulfilled demand
    active = rem_demand > 1e-9

    for _ in range(50):                            # cap-and-redistribute loop
        wd_active = (weights * rem_demand)[active]
        wd_sum = wd_active.sum()
        if wd_sum < 1e-9 or remaining_supply < 1e-9:
            break

        idx = np.where(active)[0]
        shares = remaining_supply * ((weights * rem_demand)[active] / wd_sum)

        surplus = 0.0
        for j, i in enumerate(idx):
            headroom = demands[i] - alloc[i]
            give = min(shares[j], headroom)
            alloc[i] += give
            surplus += shares[j] - give
            if alloc[i] >= demands[i] - 1e-9:
                active[i] = False
                rem_demand[i] = 0.0

        remaining_supply = surplus
        if surplus < 1e-9:
            break

    return np.round(alloc, 4)


# ---------------------------------------------------------------------------
# Convenience: run all four algorithms and record timing
# ---------------------------------------------------------------------------

def run_all_algorithms(df: pd.DataFrame,
                       total_supply: float,
                       alpha: float = 0.5,
                       beta: float = 0.3,
                       gamma: float = 0.2) -> dict:
    """
    Execute all four allocation algorithms on the same inputs.

    Returns
    -------
    dict – keys are algorithm display names; values are dicts with
           'allocations' (np.ndarray) and 'time_ms' (float).
    """
    results = {}

    algos = [
        ("Equal Allocation",        lambda: equal_allocation(df, total_supply)),
        ("Demand-Proportional",     lambda: proportional_allocation(df, total_supply)),
        ("Historical-Proportional", lambda: historical_allocation(df, total_supply)),
        ("TPFA (Proposed)",         lambda: tpfa_allocation(df, total_supply, alpha, beta, gamma)),
    ]

    for name, fn in algos:
        t0 = time.perf_counter()
        alloc = fn()
        t1 = time.perf_counter()
        results[name] = {
            "allocations": alloc,
            "time_ms": round((t1 - t0) * 1000, 4),
        }

    return results
