import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import subscriptionService from '../services/subscriptionService';
import PlanBadge from './PlanBadge';

const Navbar = () => {
  const { isAuthenticated, user, logout, getPrimaryDashboardPath, hasRole } = useAuth();
  const navigate = useNavigate();
  const [subscription, setSubscription] = useState(null);

  useEffect(() => {
    let isCancelled = false;
    const fetchSub = async () => {
      if (!isAuthenticated) {
        setSubscription(null);
        return;
      }
      try {
        const res = await subscriptionService.getMySubscription();
        if (!isCancelled && res?.success) {
          setSubscription(res.data);
        }
      } catch (e) {
        // Safe silent fallback
      }
    };

    fetchSub();

    const handleSync = () => fetchSub();
    window.addEventListener('subscription:updated', handleSync);
    return () => {
      isCancelled = true;
      window.removeEventListener('subscription:updated', handleSync);
    };
  }, [isAuthenticated, user?.id]);

  const isPremium = subscription?.planType === 'PREMIUM' && subscription?.status === 'ACTIVE';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getRoleBadge = () => {
    if (hasRole('ADMIN')) return <span className="badge badge-admin">Admin</span>;
    if (hasRole('RECRUITER')) return <span className="badge badge-recruiter">Recruiter</span>;
    return <span className="badge badge-user">Candidate</span>;
  };

  return (
    <header className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          <div className="brand-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
          </div>
          <span className="brand-text">Resume<span>AI</span></span>
        </Link>

        <nav className="navbar-nav">
          <Link to="/" className="nav-link" id="nav-home-link">Home</Link>
          <Link to="/pricing" className="nav-link" id="nav-pricing-link">
            {isPremium ? '👑 Premium Plan' : 'Plans'}
          </Link>
          {isAuthenticated && (
            <>
              <Link to="/dashboard" className="nav-link" id="nav-dashboard-link">
                Dashboard
              </Link>
              <Link to="/history" className="nav-link" id="nav-history-link">
                History
              </Link>
              <Link to="/resumes" className="nav-link" id="nav-resumes-link">
                Resumes
              </Link>
              <Link to="/job-descriptions" className="nav-link" id="nav-jds-link">
                Job Descriptions
              </Link>
              <Link to="/profile" className="nav-link" id="nav-profile-link">
                Profile
              </Link>
              {hasRole('ADMIN') && (
                <Link to="/dashboard/admin" className="nav-link" id="nav-admin-link" style={{ color: 'var(--primary)' }}>
                  Admin
                </Link>
              )}
              {hasRole('RECRUITER') && (
                <Link to="/dashboard/recruiter" className="nav-link" id="nav-recruiter-link" style={{ color: 'var(--primary)' }}>
                  Recruiter
                </Link>
              )}
            </>
          )}
        </nav>

        <div className="navbar-actions">
          {isAuthenticated ? (
            <div className="user-profile-menu">
              <Link to="/profile" className="user-info" style={{ textDecoration: 'none', cursor: 'pointer' }} id="nav-user-info-link">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="user-name">{user?.fullName || user?.email}</span>
                  <PlanBadge planType={subscription?.planType || 'FREE'} status={subscription?.status} size="sm" />
                </div>
                {getRoleBadge()}
              </Link>
              <button onClick={handleLogout} className="btn btn-outline btn-sm" id="logout-btn">
                Logout
              </button>
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn btn-ghost btn-sm" id="nav-login-btn">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" id="nav-register-btn">
                Get Started
              </Link>
            </div>
          )}
        </div>

      </div>
    </header>
  );
};

export default Navbar;
