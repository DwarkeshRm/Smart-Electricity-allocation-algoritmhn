import React, { useState } from 'react';

function CriticalSafetyWatch({ criticalSafety, algorithmNames }) {
  const [showDetails, setShowDetails] = useState(false);
  const [selectedAlg, setSelectedAlg] = useState('Demand-Proportional');

  if (!criticalSafety || !criticalSafety.algorithms) return null;

  const { total_critical_areas, total_facilities, total_min_required, algorithms } = criticalSafety;

  return (
    <div className="card shadow-sm border-0 mb-4">
      <div className="card-header bg-white border-bottom d-flex justify-content-between align-items-center py-3">
        <div>
          <h5 className="mb-0 fw-bold text-dark d-flex align-items-center">
            <i className="fa-solid fa-shield-heart text-danger me-2 fs-5"></i>
            Critical Facilities Safety Watch
          </h5>
          <small className="text-muted">
            Monitoring protection of essential life-support infrastructure (Hospitals, ICUs, Oxygen Plants, Water Works)
          </small>
        </div>
        <div className="text-end">
          <span className="badge bg-light text-dark border px-3 py-2">
            <i className="fa-solid fa-hospital text-danger me-1"></i>
            <strong>{total_facilities}</strong> Essential Facilities across <strong>{total_critical_areas}</strong> Zones
          </span>
          <div className="text-muted small mt-1">
            Lifeline Baseline Demand: <strong>{total_min_required} MW</strong>
          </div>
        </div>
      </div>

      <div className="card-body p-3">
        {/* Comparison Grid across 4 Algorithms */}
        <div className="row g-3 mb-3">
          {algorithmNames.map((name) => {
            const algData = algorithms[name];
            if (!algData) return null;
            const isTpfa = name.includes('TPFA');
            const isSafe = algData.is_fully_safe;

            let cardBorder = isSafe ? 'border-success' : 'border-danger';
            let bgTint = isSafe ? 'bg-success-subtle' : 'bg-danger-subtle';
            let icon = isSafe ? 'fa-shield-check text-success' : 'fa-triangle-exclamation text-danger';

            return (
              <div key={name} className="col-12 col-md-6 col-xl-3">
                <div className={`card h-100 border-2 ${cardBorder} shadow-none`}>
                  <div className="card-body p-3 text-center">
                    <div className="small fw-bold text-uppercase text-muted mb-2">
                      {isTpfa ? <strong className="text-primary">{name}</strong> : name}
                    </div>

                    <div className="d-flex justify-content-center align-items-center mb-2">
                      <i className={`fa-solid ${icon} fs-2 me-2`}></i>
                      <div className="text-start">
                        <div className="fw-bold fs-5">
                          {isSafe ? (
                            <span className="text-success">100% Protected</span>
                          ) : (
                            <span className="text-danger">{algData.compromised_count} Compromised</span>
                          )}
                        </div>
                        <div className="small text-muted">
                          {algData.safe_count} of {total_critical_areas} zones safe
                        </div>
                      </div>
                    </div>

                    {isSafe ? (
                      <div className="p-2 rounded bg-success bg-opacity-10 text-success small">
                        <i className="fa-solid fa-check me-1"></i>
                        Zero life-critical deficits. All hospital thresholds fulfilled.
                      </div>
                    ) : (
                      <div className="p-2 rounded bg-danger bg-opacity-10 text-danger small">
                        <i className="fa-solid fa-xmark me-1"></i>
                        Lifeline violated in {algData.compromised_count} zones!
                        <button
                          className="btn btn-link btn-sm text-danger p-0 ms-1 fw-semibold text-decoration-underline"
                          onClick={() => {
                            setSelectedAlg(name);
                            setShowDetails(true);
                          }}
                        >
                          View Shortfalls
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Shortfall Details Toggle Bar */}
        <div className="d-flex justify-content-between align-items-center pt-2 border-top">
          <button
            className="btn btn-sm btn-outline-secondary"
            onClick={() => setShowDetails(!showDetails)}
          >
            <i className={`fa-solid ${showDetails ? 'fa-chevron-up' : 'fa-chevron-down'} me-1`}></i>
            {showDetails ? 'Hide Facility Audit Table' : 'Examine Compromised Facilities Audit Table'}
          </button>
          <span className="small text-muted fst-italic">
            TPFA isolates and locks in minimum survival wattage before any elective power is distributed.
          </span>
        </div>

        {/* Expandable Audit Table */}
        {showDetails && (
          <div className="mt-3 p-3 bg-light rounded border">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="mb-0 fw-bold">
                <i className="fa-solid fa-list-check me-2 text-primary"></i>
                Detailed Lifeline Audit for: <span className="text-primary">{selectedAlg}</span>
              </h6>
              <div className="btn-group btn-group-sm">
                {algorithmNames.map((name) => (
                  <button
                    key={name}
                    className={`btn ${selectedAlg === name ? 'btn-dark' : 'btn-outline-dark'}`}
                    onClick={() => setSelectedAlg(name)}
                  >
                    {name.replace(' Allocation', '').replace(' (Proposed)', '')}
                  </button>
                ))}
              </div>
            </div>

            {algorithms[selectedAlg]?.compromised_count === 0 ? (
              <div className="alert alert-success mb-0 d-flex align-items-center">
                <i className="fa-solid fa-circle-check fs-4 me-2"></i>
                <div>
                  <strong>All Critical Facilities Safeguarded!</strong> Under {selectedAlg}, every hospital and essential municipal service zone received 100% of its minimum operational requirement.
                </div>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm table-bordered bg-white align-middle mb-0">
                  <thead className="table-danger">
                    <tr>
                      <th>Compromised Zone</th>
                      <th>Type</th>
                      <th>Critical Facilities</th>
                      <th>Min Required (MW)</th>
                      <th>Allocated (MW)</th>
                      <th>Shortfall / Deficit (MW)</th>
                      <th>Survival Fulfillment %</th>
                      <th>Risk Impact Assessment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {algorithms[selectedAlg]?.compromised_areas.map((area, idx) => (
                      <tr key={idx}>
                        <td className="fw-semibold text-danger">
                          <i className="fa-solid fa-hospital me-1"></i>
                          {area.area_name}
                        </td>
                        <td>
                          <span className="badge bg-secondary">{area.area_type}</span>
                        </td>
                        <td className="text-center fw-bold">{area.critical_facilities}</td>
                        <td className="text-end fw-semibold">{area.min_required}</td>
                        <td className="text-end text-danger fw-bold">{area.allocated}</td>
                        <td className="text-end text-danger fw-bold">-{area.deficit} MW</td>
                        <td className="text-center">
                          <div className="progress" style={{ height: '18px' }}>
                            <div
                              className="progress-bar bg-danger"
                              style={{ width: `${Math.min(100, area.satisfaction_pct)}%` }}
                            >
                              {area.satisfaction_pct}%
                            </div>
                          </div>
                        </td>
                        <td className="small text-danger">
                          <i className="fa-solid fa-triangle-exclamation me-1"></i>
                          ICUs & emergency circuits underpowered
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default CriticalSafetyWatch;
