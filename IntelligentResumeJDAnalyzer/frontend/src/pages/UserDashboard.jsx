import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import resumeService from '../services/resumeService';
import jobDescriptionService from '../services/jobDescriptionService';
import analysisService from '../services/analysisService';
import subscriptionService from '../services/subscriptionService';
import PlanBadge from '../components/PlanBadge';
import SkillGapAndRecommendations from '../components/SkillGapAndRecommendations';

const UserDashboard = () => {
  const { user } = useAuth();

  // Subscription state
  const [subscription, setSubscription] = useState(null);
  const [featuresData, setFeaturesData] = useState(null);

  // Document lists
  const [resumes, setResumes] = useState([]);
  const [jds, setJds] = useState([]);
  const [pastAnalyses, setPastAnalyses] = useState([]);

  // Loading states
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  // Selected inputs for analysis
  const [selectedResumeId, setSelectedResumeId] = useState(() => {
    return localStorage.getItem('selectedResumeId') || '';
  });
  const [selectedJdId, setSelectedJdId] = useState(() => {
    return localStorage.getItem('selectedJobDescriptionId') || '';
  });

  // Current active analysis result
  const [analysisResult, setAnalysisResult] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Notifications & Alerts
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [validationError, setValidationError] = useState('');

  // Fetch initial data
  const fetchData = async () => {
    try {
      setLoadingInitial(true);
      setErrorMessage('');

      const [resumesRes, jdsRes, analysesRes, subRes, featRes] = await Promise.allSettled([
        resumeService.getMyResumes(),
        jobDescriptionService.getMyJobDescriptions(),
        analysisService.getMyAnalyses(),
        subscriptionService.getMySubscription(),
        subscriptionService.getFeatures(),
      ]);

      const loadedResumes = resumesRes.status === 'fulfilled' && resumesRes.value?.success
        ? resumesRes.value.data || []
        : [];
      const loadedJds = jdsRes.status === 'fulfilled' && jdsRes.value?.success
        ? jdsRes.value.data || []
        : [];
      const loadedAnalyses = analysesRes.status === 'fulfilled' && analysesRes.value?.success
        ? analysesRes.value.data || []
        : [];

      if (subRes.status === 'fulfilled' && subRes.value?.success) {
        setSubscription(subRes.value.data);
      }
      if (featRes.status === 'fulfilled' && featRes.value?.success) {
        setFeaturesData(featRes.value.data);
      }

      setResumes(loadedResumes);
      setJds(loadedJds);
      setPastAnalyses(loadedAnalyses);

      // Default selection if not already set or invalid
      if (loadedResumes.length > 0) {
        const savedResumeId = localStorage.getItem('selectedResumeId');
        const resumeExists = loadedResumes.some((r) => String(r.id) === String(savedResumeId));
        if (resumeExists) {
          setSelectedResumeId(String(savedResumeId));
        } else {
          setSelectedResumeId(String(loadedResumes[0].id));
          localStorage.setItem('selectedResumeId', String(loadedResumes[0].id));
        }
      }

      if (loadedJds.length > 0) {
        const savedJdId = localStorage.getItem('selectedJobDescriptionId');
        const jdExists = loadedJds.some((j) => String(j.id) === String(savedJdId));
        if (jdExists) {
          setSelectedJdId(String(savedJdId));
        } else {
          setSelectedJdId(String(loadedJds[0].id));
          localStorage.setItem('selectedJobDescriptionId', String(loadedJds[0].id));
        }
      }

      // If user has past analyses and none displayed, display the latest analysis
      if (loadedAnalyses.length > 0 && !analysisResult) {
        setAnalysisResult(loadedAnalyses[0]);
      }
    } catch (err) {
      setErrorMessage('Failed to load dashboard data. Please refresh the page.');
    } finally {
      setLoadingInitial(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Fetch skill gaps & recommendations if missing on active analysisResult
  useEffect(() => {
    if (!analysisResult?.id) return;

    let isCancelled = false;
    const fetchMissingInsights = async () => {
      let updated = false;
      let newGaps = analysisResult.skillGaps;
      let newRecs = analysisResult.recommendations;

      if (!newGaps) {
        try {
          const res = await analysisService.getSkillGaps(analysisResult.id);
          if (res && res.success && !isCancelled) {
            newGaps = res.data;
            updated = true;
          }
        } catch (e) {
          console.warn('Could not fetch skill gaps:', e);
        }
      }

      if (!newRecs || newRecs.length === 0) {
        try {
          const res = await analysisService.getRecommendations(analysisResult.id);
          if (res && res.success && !isCancelled) {
            newRecs = res.data;
            updated = true;
          }
        } catch (e) {
          console.warn('Could not fetch recommendations:', e);
        }
      }

      if (updated && !isCancelled) {
        setAnalysisResult((prev) => ({
          ...prev,
          skillGaps: newGaps,
          recommendations: newRecs,
        }));
      }
    };

    fetchMissingInsights();

    return () => {
      isCancelled = true;
    };
  }, [analysisResult?.id]);

  // Resume selection handler
  const handleResumeChange = (e) => {
    const id = e.target.value;
    setSelectedResumeId(id);
    localStorage.setItem('selectedResumeId', id);
    if (validationError) setValidationError('');
  };

  // Job description selection handler
  const handleJdChange = (e) => {
    const id = e.target.value;
    setSelectedJdId(id);
    localStorage.setItem('selectedJobDescriptionId', id);
    if (validationError) setValidationError('');
  };

  const isPremium = subscription?.planType === 'PREMIUM' && subscription?.status === 'ACTIVE';

  // Run Matching Analysis
  const handleRunAnalysis = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    setValidationError('');

    if (!selectedResumeId) {
      setValidationError('Please select a resume to analyze.');
      return;
    }
    if (!selectedJdId) {
      setValidationError('Please select a target job description to match against.');
      return;
    }

    // Check quota before initiating analysis (UX guidance; backend remains authoritative)
    if (!isPremium && subscription && subscription.analysesRemaining <= 0) {
      setErrorMessage('You have used all 3 free analyses this month. Upgrade to Premium for unlimited analyses.');
      return;
    }

    try {
      setAnalyzing(true);

      const res = await analysisService.analyzeResumeAgainstJob(selectedResumeId, selectedJdId);

      if (res && res.success) {
        setAnalysisResult(res.data);
        setSuccessMessage('Resume–Job Description matching analysis completed successfully!');

        // Update past analyses list
        setPastAnalyses((prev) => [res.data, ...prev.filter((a) => a.id !== res.data.id)]);

        // Refresh subscription usage count dynamically
        try {
          const subRes = await subscriptionService.getMySubscription();
          if (subRes?.success) {
            setSubscription(subRes.data);
            window.dispatchEvent(new Event('subscription:updated'));
          }
        } catch (subErr) {
          console.warn('Could not refresh subscription count:', subErr);
        }

        // Scroll to results smoothly
        setTimeout(() => {
          const resultElement = document.getElementById('analysis-results-section');
          if (resultElement) {
            resultElement.scrollIntoView({ behavior: 'smooth' });
          }
        }, 150);
      } else {
        setErrorMessage(res.message || 'Analysis could not be completed.');
      }
    } catch (err) {
      // Clean backend quota 403 or server message
      setErrorMessage(
        err.customMessage || err.message || 'Failed to complete analysis. Please ensure documents are valid and try again.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!analysisResult?.id) return;

    if (!isPremium) {
      setErrorMessage('Detailed PDF reports are available with the Premium plan. Upgrade to Premium to export PDF reports.');
      return;
    }

    try {
      setDownloadingPdf(true);
      setErrorMessage('');
      const blobData = await analysisService.downloadPdfReport(analysisResult.id);
      const filename = `Analysis_Report_${analysisResult.id}.pdf`;
      analysisService.triggerBlobDownload(blobData, filename);
      setSuccessMessage('Official analysis report downloaded successfully as PDF!');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      console.error('Failed to download PDF:', err);
      if (err.status === 403 || err.response?.status === 403) {
        setErrorMessage(err.customMessage || 'Detailed PDF reports require an active Premium subscription.');
      } else {
        setErrorMessage('Failed to generate PDF report. Please try again.');
      }
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Helper for score classification
  const getScoreClassification = (score) => {
    const val = Number(score) || 0;
    if (val >= 80) return { label: 'Strong Alignment', class: 'score-high', badgeClass: 'badge-success' };
    if (val >= 60) return { label: 'Good Alignment', class: 'score-medium', badgeClass: 'badge-blue' };
    if (val >= 40) return { label: 'Moderate Alignment', class: 'score-moderate', badgeClass: 'badge-recruiter' };
    return { label: 'Low Alignment', class: 'score-low', badgeClass: 'badge-error' };
  };

  // Format percentage helper
  const formatPct = (val) => {
    if (val === null || val === undefined) return '0.0%';
    const num = Number(val);
    return isNaN(num) ? '0.0%' : `${num.toFixed(1)}%`;
  };

  // Format progress width
  const getProgressWidth = (val) => {
    if (val === null || val === undefined) return '0%';
    const num = Math.min(100, Math.max(0, Number(val)));
    return isNaN(num) ? '0%' : `${num}%`;
  };

  return (
    <div className="dashboard-container" id="analysis-dashboard-container">
      {/* 1. Header Banner */}
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Resume–Job Description Analysis</h1>
          <p className="dashboard-subtitle">
            Evaluate candidate resume alignment against target job descriptions with multi-dimensional matching
          </p>
        </div>
        <div className="dashboard-actions">
          <Link to="/resumes" className="btn btn-outline btn-sm">
            Manage Resumes ({resumes.length})
          </Link>
          <Link to="/job-descriptions" className="btn btn-outline btn-sm">
            Manage JDs ({jds.length})
          </Link>
        </div>
      </div>

      {/* 2. Compact Subscription Card (Phase 4) */}
      <div className="dashboard-subscription-card card" id="dashboard-subscription-card" style={{ marginBottom: '1.5rem' }}>
        {isPremium ? (
          <div className="subscription-premium-view" id="dashboard-premium-view">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <PlanBadge planType="PREMIUM" size="md" />
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: '700', margin: 0, color: 'var(--text-primary)' }}>
                    👑 Premium Plan
                  </h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Active Subscriber
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {subscription?.endDate && (
                  <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }} id="dashboard-subscription-end-date">
                    Active until: <strong>{new Date(subscription.endDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</strong>
                  </span>
                )}
                <Link to="/pricing" className="btn btn-outline btn-sm">
                  Plan Details
                </Link>
              </div>
            </div>

            <div className="premium-perks-row" style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>✓</span>
                <span>Unlimited Analyses</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>✓</span>
                <span>Detailed PDF Reports</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>✓</span>
                <span>Complete Analysis History</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="subscription-free-view" id="dashboard-free-view">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <PlanBadge planType="FREE" size="md" />
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: '700', margin: 0, color: 'var(--text-primary)' }}>
                    FREE PLAN
                  </h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Monthly limit: {subscription?.monthlyLimit ?? 3} analyses
                  </span>
                </div>
              </div>
              <Link to="/pricing" className="btn btn-primary btn-sm" id="dashboard-upgrade-btn">
                👑 Upgrade to Premium
              </Link>
            </div>

            <div className="subscription-metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', background: 'var(--bg-main)', padding: '1rem', borderRadius: 'var(--radius-sm)' }}>
              <div className="sub-metric-item">
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '600' }}>
                  Analyses Used
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-primary)', marginTop: '0.2rem' }} id="dashboard-analyses-used">
                  {subscription?.analysesUsedThisMonth ?? 0} / {subscription?.monthlyLimit ?? 3}
                </div>
              </div>

              <div className="sub-metric-item">
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '600' }}>
                  Analyses Remaining
                </span>
                <div
                  style={{
                    fontSize: '1.25rem',
                    fontWeight: '700',
                    color: (subscription?.analysesRemaining === 0) ? 'var(--error)' : 'var(--success)',
                    marginTop: '0.2rem',
                  }}
                  id="dashboard-analyses-remaining"
                >
                  {subscription?.analysesRemaining ?? 0}
                </div>
              </div>

              <div className="sub-metric-item" style={{ gridColumn: 'span 1' }}>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '600' }}>
                  Monthly Quota Usage
                </span>
                <div className="metric-progress-track" style={{ marginTop: '0.5rem', height: '8px' }}>
                  <div
                    className="metric-progress-fill"
                    style={{
                      width: `${Math.min(100, Math.round(((subscription?.analysesUsedThisMonth || 0) / (subscription?.monthlyLimit || 3)) * 100))}%`,
                      backgroundColor: (subscription?.analysesRemaining === 0) ? 'var(--error)' : 'var(--primary)',
                    }}
                  ></div>
                </div>
              </div>
            </div>

            {subscription?.analysesRemaining === 0 && (
              <div className="alert alert-warning" id="dashboard-quota-exhausted-alert" style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                  </svg>
                  <span>
                    Monthly analysis limit reached. Upgrade to Premium for unlimited analyses.
                  </span>
                </div>
                <Link to="/pricing" className="btn btn-primary btn-sm" id="alert-upgrade-btn">
                  Upgrade to Premium
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Important Advisory Disclaimer Banner */}
      <div className="disclaimer-card" id="analysis-disclaimer">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, color: 'var(--primary)' }}>
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>
          <strong>Advisory Note:</strong> The matching metrics shown on this dashboard are automated alignment scores based on keyword, skill, experience, and content heuristics. They are intended for application evaluation and do not represent an objective hiring or suitability decision.
        </span>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="alert alert-success" id="analysis-success-alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
          <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{successMessage}</span>
            <button
              onClick={() => setSuccessMessage('')}
              className="clear-file-btn"
              style={{ padding: '0.2rem' }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-error" id="analysis-error-alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{errorMessage}</span>
            <button
              onClick={() => {
                setErrorMessage('');
                handleRunAnalysis();
              }}
              className="btn btn-ghost btn-sm"
              style={{ color: '#991b1b', padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {validationError && (
        <div className="alert alert-warning" id="analysis-validation-alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
          <span>{validationError}</span>
        </div>
      )}

      {/* 3. Document Selection Panel */}
      <div className="selector-panel" id="document-selectors-panel">
        <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.25rem' }}>
          Select Documents for Matching
        </h2>

        {loadingInitial ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="spinner"></div>
            <p style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>Loading documents...</p>
          </div>
        ) : (
          <div>
            <div className="selector-grid">
              {/* Select Resume Box */}
              <div className="selector-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label htmlFor="resume-select" className="form-label" style={{ fontWeight: '600' }}>
                    1. Select Candidate Resume
                  </label>
                  <Link to="/resumes" style={{ fontSize: '0.75rem', fontWeight: '500' }}>
                    + Upload New
                  </Link>
                </div>

                {resumes.length === 0 ? (
                  <div style={{ padding: '0.75rem', background: 'white', borderRadius: 'var(--radius-sm)', border: '1px dashed var(--border-color)', textAlign: 'center' }}>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                      No resumes uploaded yet.
                    </p>
                    <Link to="/resumes" className="btn btn-primary btn-sm" id="empty-upload-resume-btn">
                      Upload Resume First
                    </Link>
                  </div>
                ) : (
                  <>
                    <select
                      id="resume-select"
                      className="form-control"
                      value={selectedResumeId}
                      onChange={handleResumeChange}
                      disabled={analyzing}
                    >
                      <option value="">-- Choose a Resume --</option>
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.fileName} ({r.fileType}) — {r.status}
                        </option>
                      ))}
                    </select>

                    {selectedResumeId && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                        {(() => {
                          const r = resumes.find((item) => String(item.id) === String(selectedResumeId));
                          if (!r) return null;
                          return (
                            <>
                              <span>Type: <strong>{r.fileType}</strong></span>
                              <span>Status: <strong style={{ color: 'var(--success)' }}>{r.status}</strong></span>
                              <span>Uploaded: {r.uploadedAt ? new Date(r.uploadedAt).toLocaleDateString() : 'Recent'}</span>
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Select Job Description Box */}
              <div className="selector-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label htmlFor="jd-select" className="form-label" style={{ fontWeight: '600' }}>
                    2. Select Target Job Description
                  </label>
                  <Link to="/job-descriptions" style={{ fontSize: '0.75rem', fontWeight: '500' }}>
                    + Add New JD
                  </Link>
                </div>

                {jds.length === 0 ? (
                  <div style={{ padding: '0.75rem', background: 'white', borderRadius: 'var(--radius-sm)', border: '1px dashed var(--border-color)', textAlign: 'center' }}>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                      No job descriptions saved yet.
                    </p>
                    <Link to="/job-descriptions" className="btn btn-primary btn-sm" id="empty-add-jd-btn">
                      Create Job Description First
                    </Link>
                  </div>
                ) : (
                  <>
                    <select
                      id="jd-select"
                      className="form-control"
                      value={selectedJdId}
                      onChange={handleJdChange}
                      disabled={analyzing}
                    >
                      <option value="">-- Choose a Job Description --</option>
                      {jds.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.jobTitle} {j.company ? `(${j.company})` : ''} — {j.requiredSkills?.length || 0} skills
                        </option>
                      ))}
                    </select>

                    {selectedJdId && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                        {(() => {
                          const j = jds.find((item) => String(item.id) === String(selectedJdId));
                          if (!j) return null;
                          return (
                            <>
                              <span>Company: <strong>{j.company || 'Unspecified'}</strong></span>
                              <span>Detected Skills: <strong>{j.requiredSkills?.length || 0}</strong></span>
                              <span>Source: <strong>{j.sourceType || 'TEXT'}</strong></span>
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Run Analysis Action Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
              <div>
                {!isPremium && subscription && (
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }} id="action-bar-quota-info">
                    <span>
                      <strong>FREE Plan:</strong> {subscription.analysesUsedThisMonth ?? 0} of {subscription.monthlyLimit ?? 3} analyses used this month.
                    </span>
                    {subscription.analysesRemaining === 0 ? (
                      <span style={{ color: 'var(--error)', fontWeight: '600', marginLeft: '0.5rem' }}>
                        Limit reached.
                      </span>
                    ) : (
                      <span style={{ color: 'var(--success)', marginLeft: '0.5rem' }}>
                        ({subscription.analysesRemaining} remaining)
                      </span>
                    )}
                  </div>
                )}
                {isPremium && (
                  <div style={{ fontSize: '0.85rem', color: 'var(--success)' }}>
                    <span>👑 <strong>Premium Plan:</strong> Unlimited analyses enabled</span>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                {!isPremium && subscription?.analysesRemaining === 0 && (
                  <Link to="/pricing" className="btn btn-outline btn-sm" id="exhausted-quota-pricing-link">
                    👑 Upgrade to Premium
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleRunAnalysis}
                  className="btn btn-primary"
                  id="analyze-btn"
                  disabled={analyzing || resumes.length === 0 || jds.length === 0 || (!isPremium && subscription?.analysesRemaining === 0)}
                  style={{ minWidth: '180px' }}
                >
                  {analyzing ? (
                    <>
                      <div className="spinner-sm" style={{ marginRight: '0.5rem' }}></div>
                      Running Analysis...
                    </>
                  ) : (
                    <>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '0.5rem' }}>
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                      </svg>
                      Analyze Match Alignment
                    </>
                  )}
                </button>
              </div>
            </div>

            {!isPremium && subscription?.analysesRemaining === 0 && (
              <div className="alert alert-warning" id="quota-exhausted-subtext-alert" style={{ marginTop: '1rem', padding: '0.75rem 1rem' }}>
                <span>You have used all 3 free analyses this month.</span>
                <Link to="/pricing" className="btn btn-primary btn-sm" style={{ marginLeft: '1rem' }} id="btn-exhausted-upgrade">
                  Upgrade to Premium
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. Loading State Card */}
      {analyzing && (
        <div className="dashboard-card" id="analysis-loading-state" style={{ textAlign: 'center', padding: '3.5rem 1.5rem', marginBottom: '2rem' }}>
          <div className="spinner" style={{ width: '52px', height: '52px', margin: '0 auto 1.25rem auto' }}></div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '0.5rem' }}>
            Analyzing Match Alignment...
          </h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '520px', margin: '0 auto' }}>
            Comparing resume keywords, evaluating technical and soft skill overlap, validating education and experience requirements, and computing semantic content similarity.
          </p>
        </div>
      )}

      {/* 5. Empty State (When no analysis loaded and not analyzing) */}
      {!analyzing && !analysisResult && (
        <div className="dashboard-card" id="analysis-empty-state" style={{ textAlign: 'center', padding: '4rem 1.5rem', marginBottom: '2rem' }}>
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
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
          </div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '0.5rem' }}>
            No Analysis Results Selected
          </h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 1.5rem auto' }}>
            Select your resume and target job description in the panel above and click <strong>"Analyze Match Alignment"</strong> to generate a multi-dimensional matching breakdown.
          </p>
        </div>
      )}

      {/* 6. Active Analysis Results Section */}
      {!analyzing && analysisResult && (
        <div id="analysis-results-section">
          {/* Header Row with Date & ID */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: '700' }}>Analysis Results</h2>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }} id="analysis-date-display">
                Analyzed on {analysisResult.createdAt ? new Date(analysisResult.createdAt).toLocaleString() : 'Recent'} • Analysis ID #{analysisResult.id}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {isPremium ? (
                <button
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="btn btn-primary btn-sm"
                  id="dashboard-download-pdf-btn"
                  title="Download Comprehensive Analysis PDF Report"
                >
                  {downloadingPdf ? 'Generating PDF...' : '📄 Download PDF Report'}
                </button>
              ) : (
                <Link
                  to="/pricing"
                  className="btn btn-outline btn-sm locked-pdf-btn"
                  id="dashboard-download-pdf-btn"
                  title="Detailed PDF reports are available with Premium"
                >
                  🔒 Download PDF Report (Premium)
                </Link>
              )}
              <button
                onClick={handleRunAnalysis}
                className="btn btn-outline btn-sm"
                title="Re-run matching"
                id="rerun-analysis-btn"
              >
                ↻ Re-run
              </button>
              <Link
                to="/history"
                className="btn btn-ghost btn-sm"
                title="View All Past Analyses"
                id="view-all-history-link"
              >
                All History →
              </Link>
            </div>
          </div>

          {/* Phase 4: Free user PDF lock banner */}
          {!isPremium && (
            <div className="locked-feature-banner" style={{ marginBottom: '1.25rem' }} id="dashboard-pdf-locked-banner">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div className="locked-icon-bubble">🔒</div>
                <div>
                  <strong style={{ color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                    🔒 Premium Feature
                  </strong>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.15rem 0 0 0' }}>
                    Detailed PDF reports are available with the Premium plan.
                  </p>
                </div>
              </div>
              <Link to="/pricing" className="btn btn-primary btn-sm" id="view-premium-plan-banner-btn">
                View Premium Plan
              </Link>
            </div>
          )}

          {/* Section 1: Match Overview (Overall Score + 5 Metric Breakdown Bars) */}
          <div className="match-overview-grid" id="match-overview-section">
            {/* Overall Match Card */}
            {(() => {
              const classification = getScoreClassification(analysisResult.overallMatch);
              return (
                <div className="overall-score-card" id="overall-match-card">
                  <span style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                    Overall Match
                  </span>
                  <div className={`score-circle ${classification.class}`} id="overall-score-circle">
                    <span className="score-number" id="overall-score-value">
                      {formatPct(analysisResult.overallMatch)}
                    </span>
                    <span className="score-unit">Match Score</span>
                  </div>
                  <span className={`badge ${classification.badgeClass}`} style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }} id="overall-score-badge">
                    {classification.label}
                  </span>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.75rem' }}>
                    Weighted aggregate score based on skills, keyword frequency, experience, and content similarity.
                  </p>
                </div>
              );
            })()}

            {/* Metrics Breakdown Bars */}
            <div className="metrics-breakdown-card" id="metrics-breakdown-section">
              <h3 style={{ fontSize: '1.05rem', fontWeight: '600' }}>Score Dimension Breakdown</h3>

              {/* 1. Skill Match */}
              <div className="metric-bar-item" id="metric-item-skill">
                <div className="metric-bar-header">
                  <span className="metric-title">Skill Match</span>
                  <span className="metric-value" id="skill-match-value">{formatPct(analysisResult.skillMatch)}</span>
                </div>
                <div className="metric-progress-track">
                  <div
                    className="metric-progress-fill"
                    id="skill-match-fill"
                    style={{ width: getProgressWidth(analysisResult.skillMatch) }}
                  ></div>
                </div>
              </div>

              {/* 2. Keyword Match */}
              <div className="metric-bar-item" id="metric-item-keyword">
                <div className="metric-bar-header">
                  <span className="metric-title">Keyword Match</span>
                  <span className="metric-value" id="keyword-match-value">{formatPct(analysisResult.keywordMatch)}</span>
                </div>
                <div className="metric-progress-track">
                  <div
                    className="metric-progress-fill"
                    id="keyword-match-fill"
                    style={{ width: getProgressWidth(analysisResult.keywordMatch) }}
                  ></div>
                </div>
              </div>

              {/* 3. Experience Match */}
              <div className="metric-bar-item" id="metric-item-experience">
                <div className="metric-bar-header">
                  <span className="metric-title">Experience Match</span>
                  <span className="metric-value" id="experience-match-value">{formatPct(analysisResult.experienceMatch)}</span>
                </div>
                <div className="metric-progress-track">
                  <div
                    className="metric-progress-fill"
                    id="experience-match-fill"
                    style={{ width: getProgressWidth(analysisResult.experienceMatch) }}
                  ></div>
                </div>
              </div>

              {/* 4. Education Match */}
              <div className="metric-bar-item" id="metric-item-education">
                <div className="metric-bar-header">
                  <span className="metric-title">Education Match</span>
                  <span className="metric-value" id="education-match-value">{formatPct(analysisResult.educationMatch)}</span>
                </div>
                <div className="metric-progress-track">
                  <div
                    className="metric-progress-fill"
                    id="education-match-fill"
                    style={{ width: getProgressWidth(analysisResult.educationMatch) }}
                  ></div>
                </div>
              </div>

              {/* 5. Content Similarity */}
              <div className="metric-bar-item" id="metric-item-content">
                <div className="metric-bar-header">
                  <span className="metric-title">Content Similarity (Cosine Text Alignment)</span>
                  <span className="metric-value" id="content-similarity-value">{formatPct(analysisResult.contentSimilarity)}</span>
                </div>
                <div className="metric-progress-track">
                  <div
                    className="metric-progress-fill"
                    id="content-similarity-fill"
                    style={{ width: getProgressWidth(analysisResult.contentSimilarity) }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Resume Information & Job Description Information (Two Columns) */}
          <div className="comparison-two-col" id="document-info-section">
            {/* Resume Info */}
            <div className="comparison-card" id="resume-info-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '600' }}>Candidate Resume</h3>
                <span className="badge badge-user">{analysisResult.resume?.fileType || 'PDF'}</span>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: '700', color: 'var(--text-muted)' }}>
                  Document File Name
                </span>
                <p style={{ fontWeight: '600', fontSize: '0.95rem', color: 'var(--text-primary)', marginTop: '0.15rem' }} id="resume-name-display">
                  📄 {analysisResult.resume?.fileName || 'Resume Document'}
                </p>
              </div>

              <div className="form-row-2">
                <div>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: '700', color: 'var(--text-muted)' }}>
                    Parsing Status
                  </span>
                  <p style={{ fontSize: '0.9rem', color: 'var(--success)', fontWeight: '600', marginTop: '0.15rem' }}>
                    {analysisResult.resume?.status || 'PROCESSED'}
                  </p>
                </div>
                <div>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: '700', color: 'var(--text-muted)' }}>
                    Uploaded Date
                  </span>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                    {analysisResult.resume?.uploadedAt ? new Date(analysisResult.resume.uploadedAt).toLocaleDateString() : '—'}
                  </p>
                </div>
              </div>

              {analysisResult.resume?.parsedText && (
                <div>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: '700', color: 'var(--text-muted)' }}>
                    Extracted Content Excerpt
                  </span>
                  <div
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.78rem',
                      fontFamily: 'monospace',
                      maxHeight: '120px',
                      overflowY: 'auto',
                      marginTop: '0.25rem',
                      lineHeight: '1.4',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    {analysisResult.resume.parsedText.substring(0, 350)}...
                  </div>
                </div>
              )}
            </div>

            {/* Job Description Info */}
            <div className="comparison-card" id="jd-info-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '600' }}>Target Job Description</h3>
                <span className="badge badge-subtle">{analysisResult.jobDescription?.sourceType || 'TEXT'}</span>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: '700', color: 'var(--text-muted)' }}>
                  Job Title & Company
                </span>
                <p style={{ fontWeight: '600', fontSize: '0.95rem', color: 'var(--text-primary)', marginTop: '0.15rem' }} id="jd-title-display">
                  🏢 {analysisResult.jobDescription?.jobTitle || 'Job Title'}
                </p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Company: {analysisResult.jobDescription?.company || 'Unspecified'}
                </p>
              </div>

              {(analysisResult.jobDescription?.educationRequirement || analysisResult.jobDescription?.experienceRequirement) && (
                <div className="form-row-2">
                  {analysisResult.jobDescription?.educationRequirement && (
                    <div>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: '700', color: 'var(--text-muted)' }}>
                        Education Req
                      </span>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', marginTop: '0.15rem' }}>
                        {analysisResult.jobDescription.educationRequirement}
                      </p>
                    </div>
                  )}
                  {analysisResult.jobDescription?.experienceRequirement && (
                    <div>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: '700', color: 'var(--text-muted)' }}>
                        Experience Req
                      </span>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', marginTop: '0.15rem' }}>
                        {analysisResult.jobDescription.experienceRequirement}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {analysisResult.jobDescription?.description && (
                <div>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: '700', color: 'var(--text-muted)' }}>
                    Job Posting Excerpt
                  </span>
                  <div
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.78rem',
                      fontFamily: 'monospace',
                      maxHeight: '120px',
                      overflowY: 'auto',
                      marginTop: '0.25rem',
                      lineHeight: '1.4',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    {analysisResult.jobDescription.description.substring(0, 350)}...
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Skill Gap Analysis & AI Recommendations (Phase 18) */}
          <SkillGapAndRecommendations
            skillGaps={analysisResult.skillGaps}
            recommendations={analysisResult.recommendations}
          />
        </div>
      )}

      {/* 7. Past Analyses History Section */}
      {pastAnalyses.length > 0 && (
        <div className="dashboard-card" id="past-analyses-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '600' }}>Analysis History ({pastAnalyses.length})</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Previously executed resume–job description matching reports
              </p>
            </div>
          </div>

          <div className="table-responsive">
            <table className="data-table" id="past-analyses-table">
              <thead>
                <tr>
                  <th>Resume</th>
                  <th>Job Description</th>
                  <th>Overall Match</th>
                  <th>Skill Match</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {pastAnalyses.map((a) => {
                  const isCurrent = analysisResult && analysisResult.id === a.id;
                  const classification = getScoreClassification(a.overallMatch);
                  return (
                    <tr key={a.id} className={isCurrent ? 'selected-row' : ''}>
                      <td>
                        <span style={{ fontWeight: '500' }}>
                          📄 {a.resume?.fileName || `Resume #${a.resumeId}`}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: '500' }}>
                          🏢 {a.jobDescription?.jobTitle || `JD #${a.jobDescriptionId}`}
                        </span>
                        {a.jobDescription?.company && (
                          <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            {a.jobDescription.company}
                          </span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${classification.badgeClass}`}>
                          {formatPct(a.overallMatch)}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {formatPct(a.skillMatch)}
                      </td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {a.createdAt ? new Date(a.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          onClick={() => {
                            setAnalysisResult(a);
                            window.scrollTo({ top: 400, behavior: 'smooth' });
                          }}
                          className={`btn btn-sm ${isCurrent ? 'btn-primary' : 'btn-outline'}`}
                          id={`view-analysis-btn-${a.id}`}
                        >
                          {isCurrent ? 'Viewing' : 'View Report'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
