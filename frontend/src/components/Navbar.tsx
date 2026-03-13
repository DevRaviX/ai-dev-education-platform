import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Navbar: React.FC = () => {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-logo">
        <div className="navbar-logo-icon">⚡</div>
        <span className="gradient-text">DevAI</span>
        <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '0.9rem' }}>platform</span>
      </Link>

      <div className="navbar-links">
        <Link to="/" className={`navbar-link${isActive('/') ? ' active' : ''}`}>
          Dashboard
        </Link>
        <Link to="/profile" className={`navbar-link${isActive('/profile') ? ' active' : ''}`}>
          Profile
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;
