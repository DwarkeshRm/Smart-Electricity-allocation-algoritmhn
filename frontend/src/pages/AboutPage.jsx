import { useEffect } from 'react'

function AboutPage() {
  useEffect(() => {
    const script = document.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js'
    script.async = true
    script.onload = () => {
      window.MathJax?.typeset?.()
    }
    document.head.appendChild(script)
    return () => {
      document.head.removeChild(script)
    }
  }, [])

  return (
    <>
      {/* Project Overview */}
      <div className="hero-section mb-4">
        <h1 className="display-5 fw-bold mb-3">
          <i className="fa-solid fa-circle-info me-2"></i>
          About This Project
        </h1>
        <p className="lead mb-0 opacity-75">
          Understanding the Smart Electricity Allocation System
        </p>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-8 mx-auto">
          {/* Overview Card */}
          <div className="card mb-4">
            <div className="card-body">
              <h4 className="card-title mb-3">
                <i className="fa-solid fa-lightbulb me-2 text-warning"></i>
                Project Overview
              </h4>
              <p>
                The <strong>Smart Electricity Allocation System</strong> addresses the critical challenge
                of distributing limited electrical power across multiple urban areas during supply-deficit
                scenarios. Traditional allocation methods often fail to account for the varying needs of
                different areas, leading to inequitable power distribution.
              </p>
              <p>
                This project implements and compares four distinct allocation algorithms, culminating in our
                proposed <strong>Three-Phase Fair Allocation (TPFA)</strong> algorithm, which aims to balance
                efficiency, fairness, and criticality in power distribution.
              </p>
            </div>
          </div>

          {/* Algorithm Explanations */}
          <div className="card mb-4">
            <div className="card-body">
              <h4 className="card-title mb-3">
                <i className="fa-solid fa-gears me-2 text-primary"></i>
                Allocation Algorithms
              </h4>

              <div className="accordion" id="algorithmAccordion">
                {/* Equal Allocation */}
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button className="accordion-button collapsed" type="button"
                      data-bs-toggle="collapse" data-bs-target="#collapseEqual">
                      <i className="fa-solid fa-equals me-2 text-info"></i>
                      Equal Allocation
                    </button>
                  </h2>
                  <div id="collapseEqual" className="accordion-collapse collapse" data-bs-parent="#algorithmAccordion">
                    <div className="accordion-body">
                      <p>The simplest approach — divides total available supply equally among all areas regardless of their actual demand or characteristics.</p>
                      <div className="bg-light p-3 rounded">
                        <code>{"Allocation_i = Total_Supply / N"}</code>
                      </div>
                      <p className="mt-2 text-muted small">
                        <strong>Pros:</strong> Simple and transparent. <br />
                        <strong>Cons:</strong> Ignores actual demand differences and area criticality.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Demand-Proportional */}
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button className="accordion-button collapsed" type="button"
                      data-bs-toggle="collapse" data-bs-target="#collapseDemand">
                      <i className="fa-solid fa-chart-pie me-2 text-success"></i>
                      Demand-Proportional Allocation
                    </button>
                  </h2>
                  <div id="collapseDemand" className="accordion-collapse collapse" data-bs-parent="#algorithmAccordion">
                    <div className="accordion-body">
                      <p>Allocates power proportionally based on each area's current demand relative to total demand.</p>
                      <div className="bg-light p-3 rounded">
                        <code>{"Allocation_i = Total_Supply × (Demand_i / Total_Demand)"}</code>
                      </div>
                      <p className="mt-2 text-muted small">
                        <strong>Pros:</strong> Considers actual demand levels. <br />
                        <strong>Cons:</strong> Doesn't account for critical infrastructure or area type priorities.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Historical-Proportional */}
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button className="accordion-button collapsed" type="button"
                      data-bs-toggle="collapse" data-bs-target="#collapseHistorical">
                      <i className="fa-solid fa-clock-rotate-left me-2 text-warning"></i>
                      Historical-Proportional Allocation
                    </button>
                  </h2>
                  <div id="collapseHistorical" className="accordion-collapse collapse" data-bs-parent="#algorithmAccordion">
                    <div className="accordion-body">
                      <p>Uses historical usage patterns to inform allocation, distributing power based on past consumption data.</p>
                      <div className="bg-light p-3 rounded">
                        <code>{"Allocation_i = Total_Supply × (Historical_Usage_i / Total_Historical)"}</code>
                      </div>
                      <p className="mt-2 text-muted small">
                        <strong>Pros:</strong> Leverages historical patterns for stability. <br />
                        <strong>Cons:</strong> May perpetuate existing inequities; slow to adapt to changes.
                      </p>
                    </div>
                  </div>
                </div>

                {/* TPFA */}
                <div className="accordion-item">
                  <h2 className="accordion-header">
                    <button className="accordion-button" type="button"
                      data-bs-toggle="collapse" data-bs-target="#collapseTPFA">
                      <i className="fa-solid fa-star me-2 text-danger"></i>
                      TPFA — Three-Phase Fair Allocation (Proposed)
                    </button>
                  </h2>
                  <div id="collapseTPFA" className="accordion-collapse collapse show" data-bs-parent="#algorithmAccordion">
                    <div className="accordion-body">
                      <p>Our proposed algorithm operates in three distinct phases to ensure fair and efficient allocation:</p>

                      <h6 className="fw-bold mt-3">Phase 1: Minimum Guarantee</h6>
                      <p>Ensures every area receives at least its minimum required power supply to maintain essential services.</p>

                      <h6 className="fw-bold mt-3">Phase 2: Priority-Weighted Distribution</h6>
                      <p>Distributes remaining supply based on a composite priority weight:</p>
                      <div className="bg-light p-3 rounded mb-2">
                        <p className="mb-1">{"\\( w_i = \\alpha \\cdot \\text{CriticalScore}_i + \\beta \\cdot \\text{AreaTypeWeight}_i + \\gamma \\cdot \\text{PopDensity}_i \\)"}</p>
                      </div>
                      <p className="small text-muted">
                        Where <strong>α</strong> (alpha) weights critical facility importance,{' '}
                        <strong>β</strong> (beta) weights area type priority, and{' '}
                        <strong>γ</strong> (gamma) weights population density.
                      </p>

                      <h6 className="fw-bold mt-3">Phase 3: Fairness Adjustment</h6>
                      <p>Applies iterative adjustments to maximize Jain's Fairness Index while respecting demand caps:</p>
                      <div className="bg-light p-3 rounded mb-2">
                        <p className="mb-1">{"\\[ J(x_1, x_2, \\ldots, x_n) = \\frac{\\left(\\sum_{i=1}^{n} x_i\\right)^2}{n \\cdot \\sum_{i=1}^{n} x_i^2} \\]"}</p>
                      </div>
                      <p className="small text-muted">
                        Where <em>x<sub>i</sub></em> is the satisfaction ratio (allocation/demand) for area <em>i</em>.
                      </p>

                      <div className="alert alert-info mt-3 mb-0">
                        <i className="fa-solid fa-info-circle me-2"></i>
                        TPFA is designed to outperform other methods on critical satisfaction rate and fairness metrics
                        while maintaining high utilization of available supply.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Evaluation Metrics */}
          <div className="card mb-4">
            <div className="card-body">
              <h4 className="card-title mb-3">
                <i className="fa-solid fa-ruler-combined me-2 text-secondary"></i>
                Evaluation Metrics
              </h4>
              <div className="table-responsive">
                <table className="table table-bordered table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th>Description</th>
                      <th>Ideal Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>Total Unmet Demand</strong></td>
                      <td>Sum of demand that remains unmet after allocation (MW)</td>
                      <td>Lowest possible</td>
                    </tr>
                    <tr>
                      <td><strong>Critical Satisfaction Rate</strong></td>
                      <td>Percentage of areas with critical facilities meeting minimum requirements</td>
                      <td>100%</td>
                    </tr>
                    <tr>
                      <td><strong>Jain's Fairness Index</strong></td>
                      <td>Measures equality of satisfaction ratios across areas (0 to 1)</td>
                      <td>Closest to 1.0</td>
                    </tr>
                    <tr>
                      <td><strong>Utilization Rate</strong></td>
                      <td>Percentage of total supply actually allocated</td>
                      <td>100%</td>
                    </tr>
                    <tr>
                      <td><strong>Max Shortage Ratio</strong></td>
                      <td>Highest shortage experienced by any single area</td>
                      <td>Lowest possible</td>
                    </tr>
                    <tr>
                      <td><strong>Execution Time</strong></td>
                      <td>Time taken to compute the allocation (ms)</td>
                      <td>Fastest</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Academic Disclaimer */}
          <div className="alert alert-warning mb-4">
            <div className="d-flex align-items-start">
              <i className="fa-solid fa-graduation-cap me-3 fs-4 mt-1"></i>
              <div>
                <h5 className="alert-heading mb-1">Academic Project Disclaimer</h5>
                <p className="mb-0">
                  This system is developed as an academic project to demonstrate smart electricity allocation
                  concepts. The algorithms and results are intended for educational and research purposes only
                  and should not be used for actual power grid management without proper validation and
                  regulatory compliance.
                </p>
              </div>
            </div>
          </div>

          {/* Project Credits */}
          <div className="card mb-4">
            <div className="card-body text-center">
              <h4 className="card-title mb-3">
                <i className="fa-solid fa-users me-2 text-primary"></i>
                Project Credits
              </h4>
              <p className="text-muted">
                Developed as part of academic research on fair resource allocation in power distribution systems.
              </p>
              <div className="d-flex justify-content-center gap-3 flex-wrap">
                <span className="badge bg-primary px-3 py-2">
                  <i className="fa-solid fa-code me-1"></i> Python / Flask
                </span>
                <span className="badge bg-info px-3 py-2">
                  <i className="fa-brands fa-react me-1"></i> React / Vite
                </span>
                <span className="badge bg-success px-3 py-2">
                  <i className="fa-solid fa-chart-bar me-1"></i> Plotly.js
                </span>
                <span className="badge bg-warning text-dark px-3 py-2">
                  <i className="fa-solid fa-map me-1"></i> Leaflet
                </span>
                <span className="badge bg-secondary px-3 py-2">
                  <i className="fa-brands fa-bootstrap me-1"></i> Bootstrap 5
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default AboutPage
