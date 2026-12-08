import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import jobDescriptionService from '../services/jobDescriptionService';

const JobDescriptionsPage = () => {
  const navigate = useNavigate();

  // Data state
  const [jds, setJds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Messages & Alerts
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Form toggle & expanded details
  const [isCreating, setIsCreating] = useState(false);
  const [showOptionalFields, setShowOptionalFields] = useState(false);

  // Form input state
  const [formData, setFormData] = useState({
    jobTitle: '',
    company: '',
    description: '',
    educationRequirement: '',
    experienceRequirement: '',
    responsibilities: '',
    qualifications: '',
  });

  // Client validation errors
  const [formErrors, setFormErrors] = useState({});

  // Active / Selected JD for analysis
  const [selectedJdId, setSelectedJdId] = useState(() => {
    return localStorage.getItem('selectedJobDescriptionId') || null;
  });

  // Modals state
  const [viewingJd, setViewingJd] = useState(null);
  const [jdToDelete, setJdToDelete] = useState(null);

  // Fetch job descriptions
  const fetchJds = async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const res = await jobDescriptionService.getMyJobDescriptions();
      if (res && res.success) {
        setJds(res.data || []);
      } else {
        setErrorMessage(res.message || 'Failed to load job descriptions.');
      }
    } catch (err) {
      setErrorMessage(err.customMessage || 'Failed to retrieve job descriptions from server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJds();
  }, []);

  // Form input handler
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear validation error when user types
    if (formErrors[name]) {
      setFormErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
    if (errorMessage) setErrorMessage('');
  };

  // Validation function
  const validateForm = () => {
    const errors = {};
    if (!formData.jobTitle || !formData.jobTitle.trim()) {
      errors.jobTitle = 'Job title is required and cannot be empty.';
    } else if (formData.jobTitle.trim().length > 200) {
      errors.jobTitle = 'Job title cannot exceed 200 characters.';
    }

    if (formData.company && formData.company.trim().length > 200) {
      errors.company = 'Company name cannot exceed 200 characters.';
    }

    if (!formData.description || !formData.description.trim()) {
      errors.description = 'Job description text is required and cannot be empty.';
    }

    return errors;
  };

  // Create JD handler
  const handleCreateJd = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      setErrorMessage('Please fix the validation errors before submitting.');
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        jobTitle: formData.jobTitle.trim(),
        company: formData.company.trim() || undefined,
        description: formData.description.trim(),
        educationRequirement: formData.educationRequirement.trim() || undefined,
        experienceRequirement: formData.experienceRequirement.trim() || undefined,
        responsibilities: formData.responsibilities.trim() || undefined,
        qualifications: formData.qualifications.trim() || undefined,
      };

      const res = await jobDescriptionService.createJobDescription(payload);

      if (res && res.success) {
        const skillsCount = res.data?.requiredSkills?.length || 0;
        setSuccessMessage(
          `Job description "${res.data?.jobTitle || formData.jobTitle}" created and parsed successfully! ${skillsCount} skill${skillsCount === 1 ? '' : 's'} identified.`
        );

        // Reset form
        setFormData({
          jobTitle: '',
          company: '',
          description: '',
          educationRequirement: '',
          experienceRequirement: '',
          responsibilities: '',
          qualifications: '',
        });
        setFormErrors({});
        setIsCreating(false);
        setShowOptionalFields(false);

        // Auto-select newly created JD if none selected
        if (!selectedJdId && res.data) {
          handleSelectJd(res.data, false);
        }

        fetchJds();
      } else {
        setErrorMessage(res.message || 'Failed to create job description.');
      }
    } catch (err) {
      if (err.validationErrors && typeof err.validationErrors === 'object') {
        setFormErrors(err.validationErrors);
      }
      setErrorMessage(err.customMessage || 'Failed to create job description.');
    } finally {
      setSubmitting(false);
    }
  };

  // Select JD for Analysis
  const handleSelectJd = (jd, showNotification = true) => {
    try {
      localStorage.setItem('selectedJobDescription', JSON.stringify(jd));
      localStorage.setItem('selectedJobDescriptionId', String(jd.id));
      setSelectedJdId(String(jd.id));

      if (showNotification) {
        setSuccessMessage(
          `Selected "${jd.jobTitle}" for analysis! You can now analyze resumes against this job description.`
        );
      }
    } catch (e) {
      console.error('Error saving selected JD to localStorage', e);
    }
  };

  // Confirm delete handler
  const confirmDelete = async () => {
    if (!jdToDelete) return;

    try {
      setDeletingId(jdToDelete.id);
      setErrorMessage('');

      const res = await jobDescriptionService.deleteJobDescription(jdToDelete.id);

      if (res && res.success) {
        setSuccessMessage(`Job description "${jdToDelete.jobTitle}" was deleted successfully.`);

        // Clear selection if deleted
        if (selectedJdId === String(jdToDelete.id)) {
          localStorage.removeItem('selectedJobDescription');
          localStorage.removeItem('selectedJobDescriptionId');
          setSelectedJdId(null);
        }

        // Close modal and refresh list
        setJdToDelete(null);
        setJds((prev) => prev.filter((item) => item.id !== jdToDelete.id));
      } else {
        setErrorMessage(res.message || 'Failed to delete job description.');
      }
    } catch (err) {
      setErrorMessage(err.customMessage || 'Failed to delete job description.');
    } finally {
      setDeletingId(null);
      setJdToDelete(null);
    }
  };

  return (
    <div className="dashboard-container" id="job-descriptions-page-container">
      {/* 1. Header */}
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Job Descriptions</h1>
          <p className="dashboard-subtitle">
            Create, paste, and manage targeted job descriptions for resume matching and skill gap analysis
          </p>
        </div>
        <div className="dashboard-actions">
          <button
            onClick={() => {
              setIsCreating(!isCreating);
              setErrorMessage('');
              setFormErrors({});
            }}
            className="btn btn-primary"
            id="toggle-create-jd-btn"
          >
            {isCreating ? 'Cancel' : '+ Create Job Description'}
          </button>
        </div>
      </div>

      {/* 2. Notifications & Status Alerts */}
      {successMessage && (
        <div className="alert alert-success" id="jd-success-alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span>{successMessage}</span>
            {selectedJdId && (
              <button
                onClick={() => navigate('/dashboard')}
                className="btn btn-primary btn-sm"
                id="go-to-dashboard-btn"
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}
              >
                Go to Analysis Dashboard →
              </button>
            )}
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-error" id="jd-error-alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>{errorMessage}</span>
            <button
              onClick={() => {
                setErrorMessage('');
                fetchJds();
              }}
              className="btn btn-ghost btn-sm"
              style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', color: '#991b1b' }}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* 3. Create / Paste JD Form Card */}
      {isCreating && (
        <div className="dashboard-card" id="create-jd-card" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: '600' }}>New Job Description</h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setIsCreating(false)}
            >
              Close
            </button>
          </div>

          <form onSubmit={handleCreateJd} id="jd-create-form">
            <div className="form-row-2" style={{ marginBottom: '1.25rem' }}>
              {/* Job Title */}
              <div className="form-group">
                <label htmlFor="jd-title-input" className="form-label">
                  Job Title *
                </label>
                <input
                  type="text"
                  id="jd-title-input"
                  name="jobTitle"
                  className={`form-control ${formErrors.jobTitle ? 'is-invalid' : ''}`}
                  placeholder="e.g. Senior Java Backend Developer"
                  value={formData.jobTitle}
                  onChange={handleInputChange}
                  disabled={submitting}
                  maxLength={200}
                />
                {formErrors.jobTitle && (
                  <span className="field-error" id="title-error">
                    {formErrors.jobTitle}
                  </span>
                )}
              </div>

              {/* Company */}
              <div className="form-group">
                <label htmlFor="jd-company-input" className="form-label">
                  Company Name (Optional)
                </label>
                <input
                  type="text"
                  id="jd-company-input"
                  name="company"
                  className={`form-control ${formErrors.company ? 'is-invalid' : ''}`}
                  placeholder="e.g. Acme Innovations Inc."
                  value={formData.company}
                  onChange={handleInputChange}
                  disabled={submitting}
                  maxLength={200}
                />
                {formErrors.company && (
                  <span className="field-error" id="company-error">
                    {formErrors.company}
                  </span>
                )}
              </div>
            </div>

            {/* Paste JD Text */}
            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <div className="label-row">
                <label htmlFor="jd-description-input" className="form-label">
                  Paste Job Description Text *
                </label>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Skills, experience, and education will be automatically detected
                </span>
              </div>
              <textarea
                id="jd-description-input"
                name="description"
                className={`form-control ${formErrors.description ? 'is-invalid' : ''}`}
                rows="7"
                placeholder="Paste the full job posting text here including requirements, responsibilities, technical stacks, and qualifications..."
                value={formData.description}
                onChange={handleInputChange}
                disabled={submitting}
              ></textarea>
              {formErrors.description && (
                <span className="field-error" id="description-error">
                  {formErrors.description}
                </span>
              )}
            </div>

            {/* Optional Structured Breakdown Toggle */}
            <div style={{ marginBottom: '1.25rem' }}>
              <button
                type="button"
                className="jd-optional-toggle"
                id="toggle-breakdown-btn"
                onClick={() => setShowOptionalFields(!showOptionalFields)}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  style={{
                    transform: showOptionalFields ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s ease',
                  }}
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
                {showOptionalFields
                  ? 'Hide Detailed Breakdown'
                  : 'Explicitly Specify Requirements, Responsibilities & Qualifications (Optional)'}
              </button>

              {showOptionalFields && (
                <div className="jd-optional-fields" id="optional-fields-container">
                  <div className="form-row-2">
                    {/* Education Requirement */}
                    <div className="form-group">
                      <label htmlFor="jd-education-input" className="form-label">
                        Education Requirement
                      </label>
                      <input
                        type="text"
                        id="jd-education-input"
                        name="educationRequirement"
                        className="form-control"
                        placeholder="e.g. Bachelor's or Master's degree in Computer Science"
                        value={formData.educationRequirement}
                        onChange={handleInputChange}
                        disabled={submitting}
                      />
                    </div>

                    {/* Experience Requirement */}
                    <div className="form-group">
                      <label htmlFor="jd-experience-input" className="form-label">
                        Experience Requirement
                      </label>
                      <input
                        type="text"
                        id="jd-experience-input"
                        name="experienceRequirement"
                        className="form-control"
                        placeholder="e.g. 3-5 years of hands-on Spring Boot & microservices"
                        value={formData.experienceRequirement}
                        onChange={handleInputChange}
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  {/* Responsibilities */}
                  <div className="form-group">
                    <label htmlFor="jd-responsibilities-input" className="form-label">
                      Core Responsibilities
                    </label>
                    <textarea
                      id="jd-responsibilities-input"
                      name="responsibilities"
                      className="form-control"
                      rows="3"
                      placeholder="e.g. Architect scalable backend APIs, lead code reviews, mentor junior engineers..."
                      value={formData.responsibilities}
                      onChange={handleInputChange}
                      disabled={submitting}
                    ></textarea>
                  </div>

                  {/* Qualifications */}
                  <div className="form-group">
                    <label htmlFor="jd-qualifications-input" className="form-label">
                      Key Qualifications & Skillsets
                    </label>
                    <textarea
                      id="jd-qualifications-input"
                      name="qualifications"
                      className="form-control"
                      rows="3"
                      placeholder="e.g. Java 17+, Spring Boot, Docker, Kubernetes, MySQL, RESTful APIs, Git..."
                      value={formData.qualifications}
                      onChange={handleInputChange}
                      disabled={submitting}
                    ></textarea>
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setIsCreating(false);
                  setFormErrors({});
                }}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                id="submit-jd-btn"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <div className="spinner-sm" style={{ marginRight: '0.5rem' }}></div>
                    Parsing & Saving JD...
                  </>
                ) : (
                  'Save & Parse Job Description'
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. Saved Job Descriptions List Card */}
      <div className="dashboard-card" id="saved-jds-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: '600' }}>Saved Job Descriptions</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {jds.length} {jds.length === 1 ? 'target job description' : 'target job descriptions'} available for analysis
            </p>
          </div>
          <button
            onClick={fetchJds}
            className="btn btn-ghost btn-sm"
            id="refresh-jds-btn"
            title="Reload job descriptions"
          >
            Refresh List
          </button>
        </div>

        {/* Loading State */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem' }} id="jds-loading-state">
            <div className="spinner" style={{ margin: '0 auto' }}></div>
            <p style={{ marginTop: '0.75rem', color: 'var(--text-muted)' }}>Loading job descriptions...</p>
          </div>
        ) : jds.length === 0 ? (
          /* Empty State */
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem' }} id="jds-empty-state">
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'var(--primary-light)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.25rem auto',
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
              </svg>
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: '600', marginBottom: '0.5rem' }}>
              No Job Descriptions Saved Yet
            </h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '440px', margin: '0 auto 1.5rem auto' }}>
              Create or paste a job posting to automatically extract required skills and compare against uploaded resumes.
            </p>
            <button
              onClick={() => {
                setIsCreating(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="btn btn-primary"
              id="empty-create-jd-btn"
            >
              + Create Your First Job Description
            </button>
          </div>
        ) : (
          /* Table of Saved JDs */
          <div className="table-responsive">
            <table className="data-table" id="job-descriptions-table">
              <thead>
                <tr>
                  <th>Job Title & Company</th>
                  <th>Extracted Skills</th>
                  <th>Source</th>
                  <th>Created Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {jds.map((jd) => {
                  const isSelected = selectedJdId === String(jd.id);
                  const skills = jd.requiredSkills || [];

                  return (
                    <tr key={jd.id} className={isSelected ? 'selected-row' : ''} id={`jd-row-${jd.id}`}>
                      {/* Job Title & Company */}
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                              {jd.jobTitle}
                            </span>
                            {isSelected && (
                              <span className="badge badge-selected" id={`badge-selected-${jd.id}`}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                  <polyline points="20 6 9 17 4 12"></polyline>
                                </svg>
                                Selected for Analysis
                              </span>
                            )}
                          </div>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            {jd.company ? `🏢 ${jd.company}` : '🏢 Unspecified Company'}
                          </span>
                        </div>
                      </td>

                      {/* Extracted Skills */}
                      <td style={{ maxWidth: '320px' }}>
                        {skills.length > 0 ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                            {skills.slice(0, 4).map((s, idx) => {
                              const skillName = s.skillName || s.name;
                              const isRequired = (s.requirementType || 'REQUIRED').toUpperCase() === 'REQUIRED';
                              return (
                                <span
                                  key={idx}
                                  className={isRequired ? 'badge badge-required' : 'badge badge-preferred'}
                                  title={`${skillName} (${s.requirementType || 'REQUIRED'})`}
                                >
                                  {skillName}
                                </span>
                              );
                            })}
                            {skills.length > 4 && (
                              <span
                                className="badge badge-subtle"
                                title={skills.slice(4).map((s) => s.skillName || s.name).join(', ')}
                              >
                                +{skills.length - 4} more
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                            None identified
                          </span>
                        )}
                      </td>

                      {/* Source */}
                      <td>
                        <span className="badge badge-subtle" style={{ fontSize: '0.75rem' }}>
                          {jd.sourceType || 'TEXT'}
                        </span>
                      </td>

                      {/* Created Date */}
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {jd.createdAt ? new Date(jd.createdAt).toLocaleDateString() : '—'}
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center' }}>
                          {/* Select for Analysis Button */}
                          <button
                            onClick={() => handleSelectJd(jd)}
                            className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                            id={`select-jd-btn-${jd.id}`}
                            title="Select this Job Description for matching analysis"
                          >
                            {isSelected ? 'Selected' : 'Select for Analysis'}
                          </button>

                          {/* View Details Button */}
                          <button
                            onClick={() => setViewingJd(jd)}
                            className="btn btn-ghost btn-sm"
                            id={`view-jd-btn-${jd.id}`}
                            title="Inspect details & extracted skills"
                          >
                            View
                          </button>

                          {/* Delete Button */}
                          <button
                            onClick={() => setJdToDelete(jd)}
                            className="btn-outline-danger btn btn-sm"
                            id={`delete-jd-btn-${jd.id}`}
                            title="Delete this job description"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. View Details Modal */}
      {viewingJd && (
        <div className="modal-overlay" onClick={() => setViewingJd(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} id="view-jd-modal">
            {/* Modal Header */}
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700' }}>{viewingJd.jobTitle}</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                  {viewingJd.company ? `🏢 ${viewingJd.company}` : '🏢 Unspecified Company'} • Source: {viewingJd.sourceType || 'TEXT'}
                </p>
              </div>
              <button
                type="button"
                className="clear-file-btn"
                onClick={() => setViewingJd(null)}
                style={{ fontSize: '1.25rem' }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="modal-body">
              {/* Extracted Skills Section */}
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                  Extracted Required & Preferred Skills ({viewingJd.requiredSkills?.length || 0})
                </h4>
                {viewingJd.requiredSkills && viewingJd.requiredSkills.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {viewingJd.requiredSkills.map((s, idx) => {
                      const skillName = s.skillName || s.name;
                      const isRequired = (s.requirementType || 'REQUIRED').toUpperCase() === 'REQUIRED';
                      return (
                        <span
                          key={idx}
                          className={isRequired ? 'badge badge-required' : 'badge badge-preferred'}
                          style={{ padding: '0.35rem 0.65rem' }}
                        >
                          {skillName} {isRequired ? '★ Required' : '✦ Preferred'}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    No specific skills detected in this job description.
                  </p>
                )}
              </div>

              {/* Education & Experience Breakdown */}
              {(viewingJd.educationRequirement || viewingJd.experienceRequirement) && (
                <div className="form-row-2">
                  {viewingJd.educationRequirement && (
                    <div style={{ background: 'var(--bg-subtle)', padding: '0.85rem', borderRadius: 'var(--radius-sm)' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                        Education Requirement
                      </span>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', marginTop: '0.25rem' }}>
                        {viewingJd.educationRequirement}
                      </p>
                    </div>
                  )}

                  {viewingJd.experienceRequirement && (
                    <div style={{ background: 'var(--bg-subtle)', padding: '0.85rem', borderRadius: 'var(--radius-sm)' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                        Experience Requirement
                      </span>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', marginTop: '0.25rem' }}>
                        {viewingJd.experienceRequirement}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Responsibilities */}
              {viewingJd.responsibilities && (
                <div>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.35rem' }}>
                    Key Responsibilities
                  </h4>
                  <div
                    style={{
                      background: 'var(--bg-subtle)',
                      padding: '0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.875rem',
                      whiteSpace: 'pre-wrap',
                      lineHeight: '1.5',
                    }}
                  >
                    {viewingJd.responsibilities}
                  </div>
                </div>
              )}

              {/* Qualifications */}
              {viewingJd.qualifications && (
                <div>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.35rem' }}>
                    Qualifications
                  </h4>
                  <div
                    style={{
                      background: 'var(--bg-subtle)',
                      padding: '0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.875rem',
                      whiteSpace: 'pre-wrap',
                      lineHeight: '1.5',
                    }}
                  >
                    {viewingJd.qualifications}
                  </div>
                </div>
              )}

              {/* Full Original Description Text */}
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.35rem' }}>
                  Full Job Description Text
                </h4>
                <div
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    padding: '1rem',
                    borderRadius: 'var(--radius-sm)',
                    fontFamily: 'monospace',
                    fontSize: '0.825rem',
                    whiteSpace: 'pre-wrap',
                    maxHeight: '220px',
                    overflowY: 'auto',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {viewingJd.description}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setViewingJd(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  handleSelectJd(viewingJd);
                  setViewingJd(null);
                }}
              >
                {selectedJdId === String(viewingJd.id) ? 'Currently Selected' : 'Select for Analysis'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Delete Confirmation Modal */}
      {jdToDelete && (
        <div className="modal-overlay" onClick={() => setJdToDelete(null)}>
          <div
            className="modal-box"
            style={{ maxWidth: '480px' }}
            onClick={(e) => e.stopPropagation()}
            id="delete-confirmation-modal"
          >
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: '600', color: 'var(--error)' }}>
                Delete Job Description
              </h3>
              <button
                type="button"
                className="clear-file-btn"
                onClick={() => setJdToDelete(null)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <p style={{ color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                Are you sure you want to permanently delete this job description?
              </p>
              <div
                style={{
                  background: 'var(--bg-subtle)',
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  borderLeft: '4px solid var(--error)',
                  marginTop: '0.5rem',
                }}
              >
                <strong>{jdToDelete.jobTitle}</strong>
                {jdToDelete.company && (
                  <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Company: {jdToDelete.company}
                  </span>
                )}
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                This action cannot be undone. Associated matching analyses may be affected.
              </p>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setJdToDelete(null)}
                disabled={deletingId === jdToDelete.id}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                id="confirm-delete-btn"
                onClick={confirmDelete}
                disabled={deletingId === jdToDelete.id}
              >
                {deletingId === jdToDelete.id ? 'Deleting...' : 'Delete Job Description'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobDescriptionsPage;
