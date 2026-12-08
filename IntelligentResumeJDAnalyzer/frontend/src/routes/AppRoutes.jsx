import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import HomePage from '../pages/HomePage';
import Login from '../pages/Login';
import Register from '../pages/Register';
import UserDashboard from '../pages/UserDashboard';
import RecruiterDashboard from '../pages/RecruiterDashboard';
import AdminDashboard from '../pages/AdminDashboard';
import Profile from '../pages/Profile';
import ResumesPage from '../pages/ResumesPage';
import JobDescriptionsPage from '../pages/JobDescriptionsPage';
import HistoryPage from '../pages/HistoryPage';
import Unauthorized from '../pages/Unauthorized';
import NotFound from '../pages/NotFound';
import PricingPage from '../pages/PricingPage';
import ProtectedRoute from '../components/ProtectedRoute';
import PublicOnlyRoute from '../components/PublicOnlyRoute';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/"
        element={
          <MainLayout>
            <HomePage />
          </MainLayout>
        }
      />
      <Route
        path="/pricing"
        element={
          <MainLayout>
            <PricingPage />
          </MainLayout>
        }
      />
      <Route
        path="/plans"
        element={
          <MainLayout>
            <PricingPage />
          </MainLayout>
        }
      />
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <MainLayout>
              <Login />
            </MainLayout>
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <MainLayout>
              <Register />
            </MainLayout>
          </PublicOnlyRoute>
        }
      />

      {/* Protected Routes: /dashboard, /profile, /resumes, /job-descriptions */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <MainLayout>
              <UserDashboard />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/analysis"
        element={
          <ProtectedRoute>
            <MainLayout>
              <UserDashboard />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/user"
        element={
          <ProtectedRoute allowedRoles={['USER', 'RECRUITER', 'ADMIN']}>
            <MainLayout>
              <UserDashboard />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/recruiter"
        element={
          <ProtectedRoute allowedRoles={['RECRUITER', 'ADMIN']}>
            <MainLayout>
              <RecruiterDashboard />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <MainLayout>
              <AdminDashboard />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Profile />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/resumes"
        element={
          <ProtectedRoute>
            <MainLayout>
              <ResumesPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/job-descriptions"
        element={
          <ProtectedRoute>
            <MainLayout>
              <JobDescriptionsPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/history"
        element={
          <ProtectedRoute>
            <MainLayout>
              <HistoryPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      {/* 403 Forbidden / Access Denied */}
      <Route
        path="/unauthorized"
        element={
          <MainLayout>
            <Unauthorized />
          </MainLayout>
        }
      />

      {/* 404 Not Found Catch-All */}
      <Route
        path="*"
        element={
          <MainLayout>
            <NotFound />
          </MainLayout>
        }
      />
    </Routes>
  );
};


export default AppRoutes;
