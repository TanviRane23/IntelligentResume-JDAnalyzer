import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { checkBackendHealth } from '../services/api';

const HomePage = () => {
  const { isAuthenticated, user, getPrimaryDashboardPath } = useAuth();
  const [backendStatus, setBackendStatus] = useState('idle');
  const [backendData, setBackendData] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const testConnection = async () => {
    setBackendStatus('loading');
    setErrorMessage('');
    try {
      const data = await checkBackendHealth();
      setBackendData(data);
      setBackendStatus('success');
    } catch (err) {
      console.error('Backend connection check failed:', err);
      setBackendStatus('error');
      setErrorMessage(
        err.customMessage || 'Failed to connect to backend at ' + (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api')
      );
    }
  };

  useEffect(() => {
    testConnection();
  }, []);

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-container">
          <div className="hero-pill">
            <span className="pill-dot"></span> Phase 5 &bull; Authentication &amp; Role-Based UI
          </div>
          <h1 className="hero-heading">
            AI-Powered Resume &amp; <br />
            <span className="text-gradient">Job Description Analyzer</span>
          </h1>
          <p className="hero-lead">
            Bridge the gap between candidate resumes and job requisitions. Authenticate securely as a Candidate or Recruiter with role-protected dashboards.
          </p>

          <div className="hero-cta-group">
            {isAuthenticated ? (
              <Link to={getPrimaryDashboardPath()} className="btn btn-primary btn-lg" id="hero-dashboard-btn">
                Enter Your Dashboard ({user?.fullName || 'User'}) &rarr;
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary btn-lg" id="hero-register-btn">
                  Get Started Free &rarr;
                </Link>
                <Link to="/login" className="btn btn-outline btn-lg" id="hero-login-btn">
                  Sign In to Account
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="features-section">
        <div className="app-container">
          <div className="features-grid">
            {/* Candidate Role Card */}
            <div className="feature-card">
              <div className="feature-icon bg-blue-soft">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </div>
              <span className="badge badge-user mb-2">Candidate Portal</span>
              <h3 className="feature-title">For Job Seekers</h3>
              <p className="feature-desc">
                Securely register to parse resumes, match your skills against target job descriptions, and view personalized ATS compatibility scores.
              </p>
              {!isAuthenticated && (
                <Link to="/register" className="feature-link">
                  Register as Candidate &rarr;
                </Link>
              )}
            </div>

            {/* Recruiter Role Card */}
            <div className="feature-card">
              <div className="feature-icon bg-purple-soft">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                  <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                </svg>
              </div>
              <span className="badge badge-recruiter mb-2">Recruiter Portal</span>
              <h3 className="feature-title">For Employers</h3>
              <p className="feature-desc">
                Dedicated recruiter access to post job requisitions, screen applicant pools, and rank candidates using skill taxonomy matching.
              </p>
              {!isAuthenticated && (
                <Link to="/register" className="feature-link">
                  Register as Recruiter &rarr;
                </Link>
              )}
            </div>

            {/* Security Architecture Card */}
            <div className="feature-card">
              <div className="feature-icon bg-emerald-soft">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
              </div>
              <span className="badge badge-admin mb-2">Security &amp; RBAC</span>
              <h3 className="feature-title">Enterprise Security</h3>
              <p className="feature-desc">
                Stateless JWT tokens, BCrypt password hashing, role-based route guards, and server-side data ownership enforcement.
              </p>
              <div className="status-indicator">
                <span className="status-dot"></span>
                <span className="text-xs">
                  {backendStatus === 'success' ? 'Spring Boot 3.3 Connected' : 'Checking Backend...'}
                </span>
              </div>
            </div>
          </div>

          {/* Backend Connectivity Status Box */}
          <div className="card mt-4">
            <div className="status-box-header">
              <div>
                <h4 className="font-semibold">Backend Live Diagnostics</h4>
                <p className="text-sm text-secondary">
                  Target API: <code>{import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'}</code>
                </p>
              </div>
              <button
                className="btn btn-outline btn-sm"
                onClick={testConnection}
                disabled={backendStatus === 'loading'}
                id="test-backend-btn"
              >
                {backendStatus === 'loading' ? 'Checking...' : 'Re-test API'}
              </button>
            </div>

            <div className="code-display">
              {backendStatus === 'loading' && <span>Pinging backend health endpoint (/api/test)...</span>}
              {backendStatus === 'success' && (
                <pre>{JSON.stringify(backendData, null, 2)}</pre>
              )}
              {backendStatus === 'error' && (
                <div className="text-error font-medium">
                  {errorMessage} (Ensure Spring Boot is running on port 8080)
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
