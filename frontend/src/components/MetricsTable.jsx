import React from 'react';

const LOWER_IS_BETTER = [
  'Total Unmet Demand (MW)',
  'Max Shortage Ratio',
  'Execution Time (ms)',
];

function formatValue(metric, value) {
  if (typeof value !== 'number') return value;
  if (metric === "Jain's Fairness Index") return value.toFixed(4);
  return value.toFixed(2);
}

function MetricsTable({ metricsTable, metricsColumns, algorithmNames }) {
  if (!metricsTable || !metricsColumns || !algorithmNames) return null;

  return (
    <div className="card shadow-sm mb-4">
      <div className="card-header bg-white">
        <h5 className="card-title mb-0">
          <i className="fas fa-chart-bar me-2 text-primary"></i>
          Algorithm Performance Comparison
        </h5>
      </div>
      <div className="card-body p-0">
        <div className="table-responsive">
          <table className="table table-hover table-striped mb-0">
            <thead className="table-dark">
              <tr>
                <th>Metric</th>
                {algorithmNames.map((name) => (
                  <th key={name}>{name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metricsColumns.map((metric) => {
                // Extract values for this metric from each algorithm row
                const values = algorithmNames.map((algoName) => {
                  const row = metricsTable.find((r) => r.index === algoName);
                  return row ? row[metric] : null;
                });

                // Determine best value
                const numericValues = values.filter(
                  (v) => typeof v === 'number'
                );
                let bestValue = null;
                if (numericValues.length > 0) {
                  if (LOWER_IS_BETTER.includes(metric)) {
                    bestValue = Math.min(...numericValues);
                  } else {
                    bestValue = Math.max(...numericValues);
                  }
                }

                return (
                  <tr key={metric}>
                    <td className="fw-semibold">{metric}</td>
                    {values.map((val, i) => (
                      <td
                        key={algorithmNames[i]}
                        className={
                          typeof val === 'number' && val === bestValue
                            ? 'highlight-best'
                            : ''
                        }
                      >
                        {formatValue(metric, val)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default MetricsTable;
