import { useState } from 'react'

function HomePage({ onResults, onError }) {
  const [loading, setLoading] = useState(false)

  // Upload form state
  const [file, setFile] = useState(null)
  const [uploadSupply, setUploadSupply] = useState('')
  const [uploadAlpha, setUploadAlpha] = useState(0.5)
  const [uploadBeta, setUploadBeta] = useState(0.3)
  const [uploadGamma, setUploadGamma] = useState(0.2)
  const [showUploadAdvanced, setShowUploadAdvanced] = useState(false)

  // Generate form state
  const [nAreas, setNAreas] = useState(15)
  const [genSupply, setGenSupply] = useState('')
  const [genAlpha, setGenAlpha] = useState(0.5)
  const [genBeta, setGenBeta] = useState(0.3)
  const [genGamma, setGenGamma] = useState(0.2)
  const [showGenAdvanced, setShowGenAdvanced] = useState(false)

  const paramSumWarning = (a, b, g) => {
    const sum = parseFloat(a) + parseFloat(b) + parseFloat(g)
    return Math.abs(sum - 1.0) > 0.01
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) {
      onError('Please select a CSV file to upload.')
      return
    }
    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('dataset', file)
      formData.append('total_supply', uploadSupply)
      formData.append('alpha', uploadAlpha)
      formData.append('beta', uploadBeta)
      formData.append('gamma', uploadGamma)

      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || `Server error (${res.status})`)
      }
      const data = await res.json()
      onResults(data)
    } catch (err) {
      onError(err.message || 'Upload failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const body = {
        n_areas: parseInt(nAreas),
        total_supply: genSupply ? parseFloat(genSupply) : undefined,
        alpha: parseFloat(genAlpha),
        beta: parseFloat(genBeta),
        gamma: parseFloat(genGamma),
      }
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || `Server error (${res.status})`)
      }
      const data = await res.json()
      onResults(data)
    } catch (err) {
      onError(err.message || 'Generation failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Hero Section */}
      <div className="hero-section">
        <h1 className="display-5 fw-bold mb-3">
          <i className="fa-solid fa-bolt me-2"></i>
          Smart Electricity Allocation System
        </h1>
        <p className="lead mb-0 opacity-75">
          Optimizing power distribution using the Three-Phase Fair Allocation (TPFA) algorithm
        </p>
      </div>

      {/* Two-column forms */}
      <div className="row g-4 mb-4">
        {/* Upload Dataset */}
        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-header bg-white py-3">
              <h5 className="mb-0">
                <i className="fa-solid fa-file-arrow-up me-2 text-primary"></i>
                Upload Dataset
              </h5>
            </div>
            <div className="card-body">
              <form onSubmit={handleUpload}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Dataset File (CSV)</label>
                  <input
                    type="file"
                    className="form-control"
                    accept=".csv"
                    onChange={(e) => setFile(e.target.files[0])}
                    required
                  />
                  <div className="form-text">Upload a CSV file with area electricity data</div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Total Available Supply (MW)</label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="e.g. 1200"
                    step="any"
                    value={uploadSupply}
                    onChange={(e) => setUploadSupply(e.target.value)}
                    required
                  />
                </div>

                <div className="mb-3">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setShowUploadAdvanced(!showUploadAdvanced)}
                  >
                    <i className={`fa-solid ${showUploadAdvanced ? 'fa-chevron-up' : 'fa-chevron-down'} me-1`}></i>
                    Advanced Parameters
                  </button>
                </div>

                {showUploadAdvanced && (
                  <div className="border rounded p-3 mb-3 bg-light">
                    <div className="row g-2">
                      <div className="col-4">
                        <label className="form-label small">Alpha (α)</label>
                        <input type="number" className="form-control form-control-sm" step="0.01" min="0" max="1"
                          value={uploadAlpha} onChange={(e) => setUploadAlpha(e.target.value)} />
                      </div>
                      <div className="col-4">
                        <label className="form-label small">Beta (β)</label>
                        <input type="number" className="form-control form-control-sm" step="0.01" min="0" max="1"
                          value={uploadBeta} onChange={(e) => setUploadBeta(e.target.value)} />
                      </div>
                      <div className="col-4">
                        <label className="form-label small">Gamma (γ)</label>
                        <input type="number" className="form-control form-control-sm" step="0.01" min="0" max="1"
                          value={uploadGamma} onChange={(e) => setUploadGamma(e.target.value)} />
                      </div>
                    </div>
                    {paramSumWarning(uploadAlpha, uploadBeta, uploadGamma) && (
                      <div className="mt-2">
                        <span className="badge bg-warning text-dark">
                          <i className="fa-solid fa-exclamation-triangle me-1"></i>
                          α + β + γ should equal 1.0
                        </span>
                      </div>
                    )}
                    <div className="form-text mt-2">
                      <strong>α</strong> = Critical facility weight, <strong>β</strong> = Area type weight, <strong>γ</strong> = Population density weight
                    </div>
                  </div>
                )}

                <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                  {loading ? (
                    <><span className="spinner-border spinner-border-sm me-2"></span>Analyzing...</>
                  ) : (
                    <><i className="fa-solid fa-upload me-2"></i>Upload &amp; Analyze</>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Generate Synthetic Data */}
        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-header bg-white py-3">
              <h5 className="mb-0">
                <i className="fa-solid fa-wand-magic-sparkles me-2 text-secondary"></i>
                Generate Synthetic Data
              </h5>
            </div>
            <div className="card-body">
              <form onSubmit={handleGenerate}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Number of Areas</label>
                  <input
                    type="number"
                    className="form-control"
                    min="3"
                    max="50"
                    value={nAreas}
                    onChange={(e) => setNAreas(e.target.value)}
                    required
                  />
                  <div className="form-text">Generate between 3 and 50 areas</div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Total Available Supply (MW) <span className="text-muted">(optional)</span></label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="Auto-calculated if empty"
                    step="any"
                    value={genSupply}
                    onChange={(e) => setGenSupply(e.target.value)}
                  />
                </div>

                <div className="mb-3">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setShowGenAdvanced(!showGenAdvanced)}
                  >
                    <i className={`fa-solid ${showGenAdvanced ? 'fa-chevron-up' : 'fa-chevron-down'} me-1`}></i>
                    Advanced Parameters
                  </button>
                </div>

                {showGenAdvanced && (
                  <div className="border rounded p-3 mb-3 bg-light">
                    <div className="row g-2">
                      <div className="col-4">
                        <label className="form-label small">Alpha (α)</label>
                        <input type="number" className="form-control form-control-sm" step="0.01" min="0" max="1"
                          value={genAlpha} onChange={(e) => setGenAlpha(e.target.value)} />
                      </div>
                      <div className="col-4">
                        <label className="form-label small">Beta (β)</label>
                        <input type="number" className="form-control form-control-sm" step="0.01" min="0" max="1"
                          value={genBeta} onChange={(e) => setGenBeta(e.target.value)} />
                      </div>
                      <div className="col-4">
                        <label className="form-label small">Gamma (γ)</label>
                        <input type="number" className="form-control form-control-sm" step="0.01" min="0" max="1"
                          value={genGamma} onChange={(e) => setGenGamma(e.target.value)} />
                      </div>
                    </div>
                    {paramSumWarning(genAlpha, genBeta, genGamma) && (
                      <div className="mt-2">
                        <span className="badge bg-warning text-dark">
                          <i className="fa-solid fa-exclamation-triangle me-1"></i>
                          α + β + γ should equal 1.0
                        </span>
                      </div>
                    )}
                    <div className="form-text mt-2">
                      <strong>α</strong> = Critical facility weight, <strong>β</strong> = Area type weight, <strong>γ</strong> = Population density weight
                    </div>
                  </div>
                )}

                <button type="submit" className="btn btn-secondary w-100" disabled={loading}>
                  {loading ? (
                    <><span className="spinner-border spinner-border-sm me-2"></span>Generating...</>
                  ) : (
                    <><i className="fa-solid fa-wand-magic-sparkles me-2"></i>Generate &amp; Analyze</>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Dataset Format Reference */}
      <div className="card mb-4">
        <div className="card-header bg-white py-3">
          <h5 className="mb-0">
            <i className="fa-solid fa-table me-2 text-info"></i>
            Dataset Format Reference
          </h5>
        </div>
        <div className="card-body">
          <p className="text-muted mb-3">Your CSV file should contain the following columns:</p>
          <div className="table-responsive">
            <table className="table table-bordered table-hover mb-0">
              <thead>
                <tr>
                  <th>Column Name</th>
                  <th>Type</th>
                  <th>Required</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>area_name</code></td>
                  <td>String</td>
                  <td><span className="badge bg-success">Yes</span></td>
                  <td>Name of the area/zone</td>
                </tr>
                <tr>
                  <td><code>area_type</code></td>
                  <td>String</td>
                  <td><span className="badge bg-success">Yes</span></td>
                  <td>Type: residential, commercial, industrial, mixed</td>
                </tr>
                <tr>
                  <td><code>current_demand</code></td>
                  <td>Number</td>
                  <td><span className="badge bg-success">Yes</span></td>
                  <td>Current electricity demand in MW</td>
                </tr>
                <tr>
                  <td><code>min_required</code></td>
                  <td>Number</td>
                  <td><span className="badge bg-success">Yes</span></td>
                  <td>Minimum required supply in MW</td>
                </tr>
                <tr>
                  <td><code>critical_facilities</code></td>
                  <td>Integer</td>
                  <td><span className="badge bg-success">Yes</span></td>
                  <td>Number of critical facilities (hospitals, etc.)</td>
                </tr>
                <tr>
                  <td><code>population_density</code></td>
                  <td>Number</td>
                  <td><span className="badge bg-warning text-dark">Optional</span></td>
                  <td>Population density of the area</td>
                </tr>
                <tr>
                  <td><code>historical_usage</code></td>
                  <td>Number</td>
                  <td><span className="badge bg-warning text-dark">Optional</span></td>
                  <td>Historical average usage in MW</td>
                </tr>
                <tr>
                  <td><code>lat</code></td>
                  <td>Number</td>
                  <td><span className="badge bg-warning text-dark">Optional</span></td>
                  <td>Latitude for map visualization</td>
                </tr>
                <tr>
                  <td><code>lon</code></td>
                  <td>Number</td>
                  <td><span className="badge bg-warning text-dark">Optional</span></td>
                  <td>Longitude for map visualization</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-3">
            <a href="/api/download-sample" className="btn btn-outline-primary btn-sm">
              <i className="fa-solid fa-download me-1"></i>
              Download Sample CSV
            </a>
          </div>
        </div>
      </div>
    </>
  )
}

export default HomePage
