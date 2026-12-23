import React from 'react';

function AllocationTable({ allocationTable, algorithmNames }) {
  if (!allocationTable || !algorithmNames) return null;

  // Compute totals for footer
  const totalDemand = allocationTable.reduce(
    (sum, row) => sum + (row.current_demand || 0),
    0
  );
  const totalMinRequired = allocationTable.reduce(
    (sum, row) => sum + (row.min_required || 0),
    0
  );
  const algorithmTotals = {};
  algorithmNames.forEach((name) => {
    algorithmTotals[name] = allocationTable.reduce(
      (sum, row) => sum + (row[name] || 0),
      0
    );
  });

  function getSatisfactionBadge(value) {
    if (value >= 80) {
      return <span className="badge bg-success">{value.toFixed(1)}%</span>;
    } else if (value >= 50) {
      return (
        <span className="badge bg-warning text-dark">{value.toFixed(1)}%</span>
      );
    } else {
      return <span className="badge bg-danger">{value.toFixed(1)}%</span>;
    }
  }

  return (
    <div className="card shadow-sm mb-4">
      <div className="card-header bg-white">
        <h5 className="card-title mb-0">
          <i className="fas fa-table me-2 text-primary"></i>
          Area-wise Allocation Details
        </h5>
      </div>
      <div className="card-body p-0">
        <div className="scrollable-table">
          <div className="table-responsive">
            <table className="table table-hover table-striped mb-0">
              <thead className="table-dark">
                <tr>
                  <th>#</th>
                  <th>Area Name</th>
                  <th>Type</th>
                  <th>Demand (MW)</th>
                  <th>Min Req (MW)</th>
                  <th>Critical Facilities</th>
                  {algorithmNames.map((name) => (
                    <th key={name}>{name}</th>
                  ))}
                  <th>TPFA Satisfaction %</th>
                </tr>
              </thead>
              <tbody>
                {allocationTable.map((row, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td className="fw-semibold">{row.area_name}</td>
                    <td>
                      <span className="badge bg-secondary text-capitalize">
                        {row.area_type}
                      </span>
                    </td>
                    <td>{row.current_demand?.toFixed(2)}</td>
                    <td>{row.min_required?.toFixed(2)}</td>
                    <td>{row.critical_facilities}</td>
                    {algorithmNames.map((name) => (
                      <td key={name}>{row[name]?.toFixed(2)}</td>
                    ))}
                    <td>
                      {row.tpfa_satisfaction_pct != null
                        ? getSatisfactionBadge(row.tpfa_satisfaction_pct)
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="table-secondary fw-bold">
                <tr>
                  <td></td>
                  <td>Total</td>
                  <td></td>
                  <td>{totalDemand.toFixed(2)}</td>
                  <td>{totalMinRequired.toFixed(2)}</td>
                  <td></td>
                  {algorithmNames.map((name) => (
                    <td key={name}>{algorithmTotals[name].toFixed(2)}</td>
                  ))}
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AllocationTable;
