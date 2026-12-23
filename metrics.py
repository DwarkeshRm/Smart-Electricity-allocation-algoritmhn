"""
Smart Electricity Allocation – Performance Metrics
====================================================
Functions to evaluate and compare the quality of different allocation
strategies.  All accept numpy arrays and return scalar values or a
summary DataFrame.
"""

import numpy as np
import pandas as pd


def total_unmet_demand(demands: np.ndarray, allocations: np.ndarray) -> float:
    """Sum of (demand − allocation) across all areas where demand > allocation."""
    return float(np.maximum(demands - allocations, 0).sum())


def critical_satisfaction_rate(allocations: np.ndarray,
                               min_required: np.ndarray) -> float:
    """
    Percentage of total minimum (lifeline) requirements that are met.

    CSR = Σ min(x_i, M_i) / Σ M_i × 100

    Returns 100.0 if total min_required is zero (no critical needs).
    """
    m_total = min_required.sum()
    if m_total < 1e-9:
        return 100.0
    satisfied = np.minimum(allocations, min_required).sum()
    return float(satisfied / m_total * 100)


def jain_fairness_index(demands: np.ndarray,
                        allocations: np.ndarray) -> float:
    """
    Jain's Fairness Index computed on per-area satisfaction ratios.

    F_i = x_i / D_i  (1.0 if D_i == 0)
    J   = (Σ F_i)² / (n · Σ F_i²)

    Returns a value in [1/n, 1] where 1 is perfectly fair.
    """
    n = len(demands)
    if n == 0:
        return 1.0
    with np.errstate(divide="ignore", invalid="ignore"):
        f = np.where(demands > 1e-9, allocations / demands, 1.0)
    sum_f = f.sum()
    sum_f2 = (f ** 2).sum()
    if sum_f2 < 1e-12:
        return 1.0
    return float((sum_f ** 2) / (n * sum_f2))


def utilization_rate(allocations: np.ndarray, total_supply: float) -> float:
    """Percentage of total available supply actually allocated."""
    if total_supply < 1e-9:
        return 0.0
    return float(allocations.sum() / total_supply * 100)


def max_shortage_ratio(demands: np.ndarray,
                       allocations: np.ndarray) -> float:
    """
    Worst-case shortage for any single area as a fraction of its demand.

    max( (D_i − x_i) / D_i )  —  0.0 means no area has a shortage.
    """
    with np.errstate(divide="ignore", invalid="ignore"):
        ratios = np.where(demands > 1e-9,
                          (demands - allocations) / demands,
                          0.0)
    return float(np.clip(ratios, 0, 1).max()) if len(ratios) > 0 else 0.0


# ---------------------------------------------------------------------------
# Aggregate helper
# ---------------------------------------------------------------------------

def compute_all_metrics(df: pd.DataFrame,
                        allocations: np.ndarray,
                        total_supply: float) -> dict:
    """
    Compute every metric for one algorithm's output.

    Returns
    -------
    dict with human-readable metric names as keys.
    """
    demands = df["current_demand"].values.astype(float)
    min_req = df["min_required"].values.astype(float)
    return {
        "Total Unmet Demand (MW)":      round(total_unmet_demand(demands, allocations), 2),
        "Critical Satisfaction Rate (%)": round(critical_satisfaction_rate(allocations, min_req), 2),
        "Jain's Fairness Index":         round(jain_fairness_index(demands, allocations), 4),
        "Utilization Rate (%)":          round(utilization_rate(allocations, total_supply), 2),
        "Max Shortage Ratio":            round(max_shortage_ratio(demands, allocations), 4),
    }


# ---------------------------------------------------------------------------
# Cross-algorithm comparison table
# ---------------------------------------------------------------------------

def compare_algorithms(df: pd.DataFrame,
                       results_dict: dict,
                       total_supply: float) -> pd.DataFrame:
    """
    Build a comparison DataFrame from the output of
    ``algorithms.run_all_algorithms()``.

    Parameters
    ----------
    df : the input dataset.
    results_dict : {alg_name: {'allocations': np.ndarray, 'time_ms': float}}
    total_supply : total available supply in MW.

    Returns
    -------
    pd.DataFrame with algorithm names as the index and metrics as columns.
    """
    rows = []
    for name, info in results_dict.items():
        m = compute_all_metrics(df, info["allocations"], total_supply)
        m["Execution Time (ms)"] = round(info["time_ms"], 4)
        rows.append({"Algorithm": name, **m})

    cmp = pd.DataFrame(rows).set_index("Algorithm")
    return cmp
