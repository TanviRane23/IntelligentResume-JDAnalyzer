import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Unauthorized = () => {
  const { isAuthenticated, getPrimaryDashboardPath } = useAuth();

  return (
    <div className="error-page">
      <div className="error-card">
        <div className="error-icon-wrapper">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>
        <h1 className="error-code">403</h1>
        <h2 className="error-title">Access Denied</h2>
        <p className="error-desc">
          You do not have the required permissions or role privileges to view this page.
        </p>

        <div className="error-actions">
          {isAuthenticated ? (
            <Link to={getPrimaryDashboardPath()} className="btn btn-primary" id="return-dashboard-btn">
              Return to My Dashboard
            </Link>
          ) : (
            <Link to="/login" className="btn btn-primary" id="login-redirect-btn">
              Sign In to Your Account
            </Link>
          )}
          <Link to="/" className="btn btn-outline" id="go-home-btn">
            Go to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Unauthorized;
