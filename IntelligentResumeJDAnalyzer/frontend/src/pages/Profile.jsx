import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import authService from '../services/authService';

const Profile = () => {
  const { user, refreshUser, hasRole } = useAuth();

  const [profileData, setProfileData] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    location: user?.location || '',
  });

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const fetchProfile = async () => {
    try {
      setFetching(true);
      const res = await authService.getProfile();
      if (res && res.success && res.data) {
        setProfileData({
          fullName: res.data.fullName || '',
          email: res.data.email || '',
          phone: res.data.phone || '',
          location: res.data.location || '',
        });
      }
    } catch (err) {
      console.warn('Could not load profile details:', err.message);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
    if (errorMessage) setErrorMessage('');
  };

  const validate = () => {
    const errors = {};
    const name = (profileData.fullName || '').trim();
    if (!name) {
      errors.fullName = 'Full name cannot be empty.';
    } else if (name.length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    } else if (name.length > 150) {
      errors.fullName = 'Full name cannot exceed 150 characters.';
    }

    const email = (profileData.email || '').trim();
    if (!email) {
      errors.email = 'Email address cannot be empty.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please provide a valid email address.';
    }

    const phone = (profileData.phone || '').trim();
    if (phone && !/^[+\d\s().-]{7,30}$/.test(phone)) {
      errors.phone = 'Please provide a valid phone number (digits, +, hyphens allowed).';
    }

    return errors;
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setFormErrors({});

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setErrorMessage('Please fix the validation errors below.');
      return;
    }

    try {
      setLoading(true);
      const payload = {
        fullName: profileData.fullName.trim(),
        email: profileData.email.trim(),
        phone: profileData.phone.trim() || undefined,
        location: profileData.location.trim() || undefined,
      };

      const res = await authService.updateProfile(payload);
      if (res && res.success) {
        setSuccessMessage('Profile updated successfully!');
        setIsEditing(false);
        if (res.data) {
          setProfileData({
            fullName: res.data.fullName || '',
            email: res.data.email || '',
            phone: res.data.phone || '',
            location: res.data.location || '',
          });
        }
        if (refreshUser) {
          await refreshUser();
        }
      } else {
        setErrorMessage(res?.message || 'Failed to update profile.');
      }
    } catch (err) {
      if (err.validationErrors && typeof err.validationErrors === 'object') {
        setFormErrors(err.validationErrors);
      }
      setErrorMessage(err.customMessage || err.message || 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getRoleBadge = () => {
    if (hasRole('ADMIN')) return <span className="badge badge-admin">Administrator</span>;
    if (hasRole('RECRUITER')) return <span className="badge badge-recruiter">Recruiter</span>;
    return <span className="badge badge-user">Candidate</span>;
  };

  return (
    <div className="dashboard-container" id="profile-page-container">
      {/* Page Header */}
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">User Profile</h1>
          <p className="dashboard-subtitle">
            Manage your personal information, contact details, and account settings
          </p>
        </div>
        <div className="dashboard-actions">
          <button
            onClick={() => {
              setIsEditing(!isEditing);
              setErrorMessage('');
              setSuccessMessage('');
            }}
            className="btn btn-outline"
            id="toggle-edit-profile-btn"
          >
            {isEditing ? 'Cancel Edit' : 'Edit Profile'}
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="alert alert-success" id="profile-success-alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-error" id="profile-error-alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 2fr' }}>
        {/* Profile Card Sidebar */}
        <div className="dashboard-card" style={{ textAlign: 'center' }}>
          <div
            style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: 'var(--primary-soft)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem auto',
              fontSize: '2rem',
              fontWeight: '700',
            }}
          >
            {(profileData.fullName || user?.fullName || 'U').charAt(0).toUpperCase()}
          </div>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>
            {profileData.fullName || user?.fullName || 'User'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>
            {profileData.email || user?.email}
          </p>
          <div style={{ marginBottom: '1.5rem' }}>{getRoleBadge()}</div>

          <div
            style={{
              borderTop: '1px solid var(--border-color)',
              paddingTop: '1rem',
              textAlign: 'left',
              fontSize: '0.875rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Account Status:</span>
              <span style={{ fontWeight: '500', color: 'var(--success)' }}>Active</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Location:</span>
              <span style={{ fontWeight: '500' }}>{profileData.location || 'Not specified'}</span>
            </div>
          </div>
        </div>

        {/* Profile Details & Edit Form */}
        <div className="dashboard-card">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Account Information</h2>

          {fetching ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <div className="spinner"></div>
              <p style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>Loading profile data...</p>
            </div>
          ) : isEditing ? (
            <form onSubmit={handleUpdate} id="profile-edit-form">
              <div className="form-group">
                <label htmlFor="profile-name-input" className="form-label">
                  Full Name *
                </label>
                <input
                  type="text"
                  id="profile-name-input"
                  name="fullName"
                  className={`form-control ${formErrors.fullName ? 'is-invalid' : ''}`}
                  value={profileData.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  required
                />
                {formErrors.fullName && (
                  <span className="field-error" id="name-error">
                    {formErrors.fullName}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="profile-email-input" className="form-label">
                  Email Address *
                </label>
                <input
                  type="email"
                  id="profile-email-input"
                  name="email"
                  className={`form-control ${formErrors.email ? 'is-invalid' : ''}`}
                  value={profileData.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  required
                />
                {formErrors.email && (
                  <span className="field-error" id="email-error">
                    {formErrors.email}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="profile-phone-input" className="form-label">
                  Phone Number
                </label>
                <input
                  type="text"
                  id="profile-phone-input"
                  name="phone"
                  className={`form-control ${formErrors.phone ? 'is-invalid' : ''}`}
                  value={profileData.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                />
                {formErrors.phone && (
                  <span className="field-error" id="phone-error">
                    {formErrors.phone}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="profile-location-input" className="form-label">
                  Location
                </label>
                <input
                  type="text"
                  id="profile-location-input"
                  name="location"
                  className={`form-control ${formErrors.location ? 'is-invalid' : ''}`}
                  value={profileData.location}
                  onChange={handleChange}
                  placeholder="City, Country"
                />
                {formErrors.location && (
                  <span className="field-error" id="location-error">
                    {formErrors.location}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  id="profile-save-btn"
                  disabled={loading}
                >
                  {loading ? 'Saving Changes...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  Full Name
                </div>
                <div style={{ fontSize: '1rem', fontWeight: '500' }}>{profileData.fullName || '—'}</div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  Email Address
                </div>
                <div style={{ fontSize: '1rem', fontWeight: '500' }}>{profileData.email || '—'}</div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  Phone Number
                </div>
                <div style={{ fontSize: '1rem', fontWeight: '500' }}>{profileData.phone || '—'}</div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  Location
                </div>
                <div style={{ fontSize: '1rem', fontWeight: '500' }}>{profileData.location || '—'}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
