import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Route wrapper for public-only auth routes (e.g., /login, /register).
 * Redirects authenticated users to their designated role dashboard.
 */
const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading, getPrimaryDashboardPath } = useAuth();

  if (loading) {
    return (
      <div className="auth-loading-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={getPrimaryDashboardPath()} replace />;
  }

  return children;
};

export default PublicOnlyRoute;
