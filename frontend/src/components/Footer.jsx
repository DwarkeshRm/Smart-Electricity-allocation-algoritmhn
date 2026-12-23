function Footer() {
  return (
    <footer className="app-footer">
      <p className="mb-1">
        <i className="fa-solid fa-bolt me-1"></i>
        Smart Electricity Allocation System
      </p>
      <small>
        Academic Project &mdash; Three-Phase Fair Allocation (TPFA) Algorithm
        &copy; {new Date().getFullYear()}
      </small>
    </footer>
  )
}

export default Footer
