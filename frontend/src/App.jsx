import { useState } from 'react'
import { Routes, Route, useNavigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import HomePage from './pages/HomePage'
import DashboardPage from './pages/DashboardPage'
import AboutPage from './pages/AboutPage'

function App() {
  const [dashboardData, setDashboardData] = useState(null)
  const [alertMsg, setAlertMsg] = useState(null)
  const navigate = useNavigate()

  const handleResults = (data) => {
    setDashboardData(data)
    setAlertMsg({ type: 'success', text: data.message || 'Analysis complete!' })
    navigate('/dashboard')
  }

  const handleError = (msg) => {
    setAlertMsg({ type: 'danger', text: msg })
  }

  const dismissAlert = () => setAlertMsg(null)

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <div className="container-fluid px-lg-4 mt-3">
        {alertMsg && (
          <div className={`alert alert-${alertMsg.type} alert-dismissible fade show shadow-sm`} role="alert">
            <div className="d-flex align-items-center">
              <i className={`fa-solid ${alertMsg.type === 'success' ? 'fa-circle-check' : alertMsg.type === 'danger' ? 'fa-triangle-exclamation' : 'fa-circle-exclamation'} me-2 fs-5`}></i>
              <div>{alertMsg.text}</div>
            </div>
            <button type="button" className="btn-close" onClick={dismissAlert}></button>
          </div>
        )}
      </div>
      <main className="container-fluid py-4 px-lg-4 flex-grow-1">
        <Routes>
          <Route path="/" element={<HomePage onResults={handleResults} onError={handleError} />} />
          <Route path="/dashboard" element={<DashboardPage data={dashboardData} onUpdateData={setDashboardData} />} />
          <Route path="/about" element={<AboutPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App
