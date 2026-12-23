import React from 'react';

function SectorBreakdown({ sectorBreakdown }) {
  if (!sectorBreakdown || !sectorBreakdown.sectors) return null;

  const { sectors, counts, demands, satisfaction_rates } = sectorBreakdown;

  // Icons and descriptions for sectors
  const sectorMeta = {
    residential: {
      icon: 'fa-house-user',
      title: 'Residential Sector',
      badge: 'bg-primary',
      desc: 'Homes, domestic lighting, food refrigeration & citizen welfare',
    },
    industrial: {
      icon: 'fa-industry',
      title: 'Industrial Sector',
      badge: 'bg-warning text-dark',
      desc: 'Textile mills, foundries, pumps & manufacturing infrastructure',
    },
    commercial: {
      icon: 'fa-building-columns',
      title: 'Commercial Sector',
      badge: 'bg-info text-dark',
      desc: 'Malls, retail, office tech hubs & advertising signage',
    },
  };

  return (
    <div className="card shadow-sm border-0 mb-4">
      <div className="card-header bg-white border-bottom d-flex justify-content-between align-items-center py-3">
        <div>
          <h5 className="mb-0 fw-bold text-dark d-flex align-items-center">
            <i className="fa-solid fa-chart-pie text-primary me-2 fs-5"></i>
            Sector-Wise Power Breakdown
          </h5>
          <small className="text-muted">
            Evaluation of power distribution across Residential, Industrial, and Commercial segments
          </small>
        </div>
        <span className="badge bg-light text-dark border">
          <i className="fa-solid fa-layer-group me-1 text-primary"></i>
          {sectors.length} Functional Sectors Analyzed
        </span>
      </div>

      <div className="card-body p-3">
        {/* Sector Summary Cards */}
        <div className="row g-3">
          {sectors.map((sec) => {
            const meta = sectorMeta[sec] || {
              icon: 'fa-city',
              title: sec.charAt(0).toUpperCase() + sec.slice(1),
              badge: 'bg-secondary',
              desc: 'Urban distribution sector',
            };

            const demandVal = demands[sec] || 0;
            const countVal = counts[sec] || 0;
            const tpfaSat = satisfaction_rates[sec]?.['TPFA (Proposed)'] ?? 0;
            const propSat = satisfaction_rates[sec]?.['Demand-Proportional'] ?? 0;

            return (
              <div key={sec} className="col-12 col-md-4">
                <div className="card h-100 border shadow-none bg-light bg-opacity-50">
                  <div className="card-body p-3">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div className="d-flex align-items-center">
                        <i className={`fa-solid ${meta.icon} text-primary fs-4 me-2`}></i>
                        <div>
                          <h6 className="mb-0 fw-bold">{meta.title}</h6>
                          <small className="text-muted">{countVal} Zones</small>
                        </div>
                      </div>
                      <span className={`badge ${meta.badge}`}>
                        Demand: {demandVal.toFixed(1)} MW
                      </span>
                    </div>

                    <p className="small text-muted mb-3" style={{ fontSize: '0.8rem', minHeight: '36px' }}>
                      {meta.desc}
                    </p>

                    <div className="p-2 rounded bg-white border">
                      <div className="d-flex justify-content-between align-items-center mb-1 small">
                        <span>TPFA (Proposed):</span>
                        <strong className="text-primary">{tpfaSat}% Satisfied</strong>
                      </div>
                      <div className="progress mb-2" style={{ height: '8px' }}>
                        <div
                          className="progress-bar bg-primary"
                          style={{ width: `${Math.min(100, tpfaSat)}%` }}
                        ></div>
                      </div>

                      <div className="d-flex justify-content-between align-items-center small text-muted">
                        <span>Demand-Proportional:</span>
                        <span>{propSat}%</span>
                      </div>
                      <div className="progress" style={{ height: '6px' }}>
                        <div
                          className="progress-bar bg-secondary"
                          style={{ width: `${Math.min(100, propSat)}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default SectorBreakdown;
