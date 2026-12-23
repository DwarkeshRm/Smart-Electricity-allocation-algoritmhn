import React from 'react';

function SummaryCards({ summary, params }) {
  if (!summary || !params) return null;

  const cards = [
    {
      label: 'TOTAL SUPPLY',
      value: summary.total_supply,
      unit: 'MW',
      subtitle: 'Available grid capacity',
      color: '#2563eb',
      icon: 'fa-plug',
    },
    {
      label: 'TOTAL DEMAND',
      value: summary.total_demand,
      unit: 'MW',
      subtitle: 'Combined area demand',
      color: '#6366f1',
      icon: 'fa-chart-line',
    },
    {
      label: 'DEFICIT',
      value: summary.deficit,
      unit: 'MW',
      subtitle: null,
      color: summary.deficit > 0 ? '#ef4444' : '#10b981',
      icon: 'fa-exclamation-triangle',
      badge: `${summary.deficit_pct}%`,
    },
    {
      label: 'AREAS',
      value: summary.n_areas,
      unit: '',
      subtitle: 'Distribution zones',
      color: '#14b8a6',
      icon: 'fa-map-marker-alt',
    },
    {
      label: 'PARAMETERS',
      value: null,
      unit: '',
      subtitle: null,
      color: '#8b5cf6',
      icon: 'fa-sliders-h',
      params: true,
    },
  ];

  return (
    <div className="row g-3 mb-4">
      {cards.map((card, idx) => (
        <div className="col-12 col-sm-6 col-xl" key={idx}>
          <div
            className="card summary-card border-0 shadow-sm h-100"
            style={{ borderLeft: `4px solid ${card.color}` }}
          >
            <div className="card-body">
              <div className="d-flex align-items-center mb-2">
                <i
                  className={`fas ${card.icon} me-2`}
                  style={{ color: card.color }}
                ></i>
                <span className="stat-label text-uppercase text-muted small fw-semibold">
                  {card.label}
                </span>
              </div>
              {card.params ? (
                <div className="stat-value" style={{ color: card.color }}>
                  <span className="d-block">α = {params.alpha}</span>
                  <span className="d-block">β = {params.beta}</span>
                  <span className="d-block">γ = {params.gamma}</span>
                </div>
              ) : (
                <>
                  <div className="stat-value" style={{ color: card.color }}>
                    {typeof card.value === 'number'
                      ? card.value.toFixed(2)
                      : card.value}
                    {card.unit && (
                      <span className="fs-6 text-muted ms-1">{card.unit}</span>
                    )}
                    {card.badge && (
                      <span
                        className="badge ms-2"
                        style={{
                          backgroundColor: card.color,
                          fontSize: '0.6em',
                        }}
                      >
                        {card.badge}
                      </span>
                    )}
                  </div>
                  {card.subtitle && (
                    <small className="text-muted">{card.subtitle}</small>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default SummaryCards;
