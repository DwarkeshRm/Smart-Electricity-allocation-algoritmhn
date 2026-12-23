import React, { useState, useEffect } from 'react';

function SupplyStressSlider({ summary, params, onUpdateData }) {
  const [supplyValue, setSupplyValue] = useState(summary.total_supply);
  const [isSimulating, setIsSimulating] = useState(false);

  // Sync state if summary changes from external source
  useEffect(() => {
    setSupplyValue(summary.total_supply);
  }, [summary.total_supply]);

  const totalDemand = summary.total_demand || 1;
  const minRequired = summary.total_min_required || totalDemand * 0.3;
  const sliderMin = Math.round(minRequired * 0.6); // Can test below survival lifeline
  const sliderMax = Math.round(totalDemand * 1.2);  // Up to 120% surplus

  const currentDeficit = Math.max(0, totalDemand - supplyValue);
  const currentDeficitPct = Math.round((currentDeficit / totalDemand) * 100);

  // Status determination
  let statusBadge = { bg: 'bg-success', text: 'Surplus (Adequate)', icon: 'fa-circle-check' };
  if (supplyValue < minRequired) {
    statusBadge = { bg: 'bg-danger', text: 'CRITICAL EMERGENCY (Below Lifeline!)', icon: 'fa-triangle-exclamation' };
  } else if (currentDeficit > 0) {
    if (currentDeficitPct > 40) {
      statusBadge = { bg: 'bg-danger', text: `Severe Deficit (-${currentDeficitPct}%)`, icon: 'fa-triangle-exclamation' };
    } else {
      statusBadge = { bg: 'bg-warning text-dark', text: `Moderate Deficit (-${currentDeficitPct}%)`, icon: 'fa-circle-exclamation' };
    }
  }

  // Handle simulation API call
  const triggerSimulation = async (targetSupply) => {
    setIsSimulating(true);
    try {
      const response = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          total_supply: targetSupply,
          alpha: params?.alpha ?? 0.5,
          beta: params?.beta ?? 0.3,
          gamma: params?.gamma ?? 0.2,
        }),
      });
      if (response.ok) {
        const updatedData = await response.json();
        onUpdateData(updatedData);
      }
    } catch (err) {
      console.error('Simulation error:', err);
    } finally {
      setIsSimulating(false);
    }
  };

  // Preset scenarios
  const applyPreset = (multiplier) => {
    const newSupply = Math.round(totalDemand * multiplier * 100) / 100;
    setSupplyValue(newSupply);
    triggerSimulation(newSupply);
  };

  return (
    <div className="card shadow-sm border-0 mb-4 bg-white">
      <div className="card-header bg-dark text-white d-flex justify-content-between align-items-center py-2">
        <span className="fw-semibold small text-uppercase tracking-wider">
          <i className="fa-solid fa-sliders text-warning me-2"></i>
          Live Real-Time Grid Supply Stress Simulator
        </span>
        <div className="d-flex align-items-center gap-2">
          {isSimulating && (
            <span className="badge bg-primary text-white small animate-pulse">
              <i className="fa-solid fa-spinner fa-spin me-1"></i> Recalculating...
            </span>
          )}
          <span className={`badge ${statusBadge.bg}`}>
            <i className={`fa-solid ${statusBadge.icon} me-1`}></i>
            {statusBadge.text}
          </span>
        </div>
      </div>

      <div className="card-body p-3">
        {/* Readout and Slider Row */}
        <div className="row align-items-center mb-3">
          <div className="col-lg-7 mb-2 mb-lg-0">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label htmlFor="supply-slider" className="form-label small fw-semibold text-muted mb-0">
                DRAG TO ADJUST AVAILABLE GENERATION / SUPPLY:
              </label>
              <span className="fw-bold fs-5 text-primary">
                {Number(supplyValue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <small className="fs-6 text-muted">MW</small>
                <span className="text-muted fw-normal ms-2 small">
                  ({Math.round((supplyValue / totalDemand) * 100)}% of Demand)
                </span>
              </span>
            </div>

            <input
              type="range"
              className="form-range"
              id="supply-slider"
              min={sliderMin}
              max={sliderMax}
              step={10}
              value={supplyValue}
              onChange={(e) => setSupplyValue(parseFloat(e.target.value))}
              onMouseUp={() => triggerSimulation(supplyValue)}
              onTouchEnd={() => triggerSimulation(supplyValue)}
            />

            <div className="d-flex justify-content-between text-muted" style={{ fontSize: '0.75rem' }}>
              <span>Min Test: {sliderMin} MW</span>
              <span className="text-danger fw-semibold">
                Lifeline Threshold: {Math.round(minRequired)} MW
              </span>
              <span>100% Demand: {Math.round(totalDemand)} MW</span>
              <span>Max Capacity: {sliderMax} MW</span>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="col-lg-5 ps-lg-4 border-start-lg">
            <div className="small fw-semibold text-muted mb-2 text-uppercase">
              <i className="fa-solid fa-bolt me-1 text-primary"></i> Quick Test Scenarios:
            </div>
            <div className="d-flex flex-wrap gap-1">
              <button
                type="button"
                className="btn btn-sm btn-outline-success flex-fill"
                onClick={() => applyPreset(1.05)}
                disabled={isSimulating}
              >
                Surplus (105%)
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-primary flex-fill"
                onClick={() => applyPreset(0.85)}
                disabled={isSimulating}
              >
                Mild (-15%)
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-warning flex-fill"
                onClick={() => applyPreset(0.70)}
                disabled={isSimulating}
              >
                Severe (-30%)
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger flex-fill"
                onClick={() => applyPreset(0.25)}
                disabled={isSimulating}
              >
                Emergency (&lt;Min)
              </button>
            </div>
          </div>
        </div>

        <div className="p-2 rounded bg-light border d-flex justify-content-between align-items-center" style={{ fontSize: '0.85rem' }}>
          <div>
            <i className="fa-solid fa-info-circle text-info me-1"></i>
            <span>
              Total Demand: <strong>{totalDemand.toFixed(2)} MW</strong> | Deficit:{' '}
              <strong className={currentDeficit > 0 ? 'text-danger' : 'text-success'}>
                {currentDeficit.toFixed(2)} MW ({currentDeficitPct}%)
              </strong>
            </span>
          </div>
          <span className="text-muted fst-italic">
            Adjusting supply recalculates all 4 algorithms instantly in real-time.
          </span>
        </div>
      </div>
    </div>
  );
}

export default SupplyStressSlider;
