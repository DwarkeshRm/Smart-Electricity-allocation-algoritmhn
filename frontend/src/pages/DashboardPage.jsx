import { Link } from 'react-router-dom';
import SummaryCards from '../components/SummaryCards';
import MetricsTable from '../components/MetricsTable';
import Charts from '../components/Charts';
import AllocationTable from '../components/AllocationTable';
import CityMap from '../components/CityMap';
import SupplyStressSlider from '../components/SupplyStressSlider';
import CriticalSafetyWatch from '../components/CriticalSafetyWatch';

function DashboardPage({ data, onUpdateData }) {
  if (!data) {
    return (
      <div className="row justify-content-center mt-5">
        <div className="col-md-6">
          <div className="card text-center py-5 shadow-sm border-0">
            <div className="card-body">
              <i className="fa-solid fa-chart-bar fa-3x text-muted mb-3"></i>
              <h4 className="text-dark fw-bold">No Data Loaded</h4>
              <p className="text-muted">Upload a dataset or generate synthetic data to view the analysis dashboard.</p>
              <Link to="/" className="btn btn-primary px-4">
                <i className="fa-solid fa-arrow-left me-2"></i>Go to Home &amp; Upload
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4">
        <div>
          <h3 className="mb-1 fw-bold text-dark d-flex align-items-center">
            <i className="fa-solid fa-bolt-lightning text-primary me-2"></i>
            Allocation Analysis &amp; Grid Stress Dashboard
          </h3>
          <p className="text-muted small mb-0">
            Real-time evaluation and simulation across multi-tier allocation models under resource constraints.
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap mt-2 mt-md-0">
          <a href="/api/download-report" className="btn btn-outline-success btn-sm">
            <i className="fa-solid fa-file-csv me-1"></i>Download Report
          </a>
          <button className="btn btn-outline-secondary btn-sm" onClick={() => window.print()}>
            <i className="fa-solid fa-print me-1"></i>Print
          </button>
          <Link to="/" className="btn btn-outline-primary btn-sm">
            <i className="fa-solid fa-plus me-1"></i>New Analysis
          </Link>
        </div>
      </div>

      {/* Grid Supply Stress-Test Simulator Slider */}
      <SupplyStressSlider
        summary={data.summary}
        params={data.params}
        onUpdateData={onUpdateData}
      />

      {/* Summary Cards */}
      <SummaryCards summary={data.summary} params={data.params} />

      {/* Critical Facilities Safety Watch */}
      {data.critical_safety && (
        <CriticalSafetyWatch
          criticalSafety={data.critical_safety}
          algorithmNames={data.algorithm_names}
        />
      )}

      {/* Algorithm Performance Comparison Table */}
      <MetricsTable
        metricsTable={data.metrics_table}
        metricsColumns={data.metrics_columns}
        algorithmNames={data.algorithm_names}
      />

      {/* Multi-Tab Interactive Charts */}
      <Charts
        chartData={data.chart_data}
        algorithmNames={data.algorithm_names}
      />

      {/* Area-wise Detailed Allocation Table */}
      <AllocationTable
        allocationTable={data.allocation_table}
        algorithmNames={data.algorithm_names}
      />

      {/* City Map */}
      {data.has_coordinates && (
        <CityMap coordinates={data.coordinates} />
      )}
    </>
  );
}

export default DashboardPage;
