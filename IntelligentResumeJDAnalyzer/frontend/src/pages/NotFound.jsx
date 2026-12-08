import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div className="error-page">
      <div className="error-card">
        <div className="error-icon-wrapper text-muted">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
        </div>
        <h1 className="error-code">404</h1>
        <h2 className="error-title">Page Not Found</h2>
        <p className="error-desc">
          The page you are looking for doesn't exist or has been moved.
        </p>

        <div className="error-actions">
          <Link to="/" className="btn btn-primary" id="not-found-home-btn">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
