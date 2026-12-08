import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import recruiterService from '../services/recruiterService';

const RecruiterDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('candidates'); // 'candidates' | 'jobs'
  const [stats, setStats] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [jobDescriptions, setJobDescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Notifications
  const [errorMessage, setErrorMessage] = useState('');

  // Candidate Detail Modal
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);

  const fetchRecruiterData = async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const [statsRes, candidatesRes, jdsRes] = await Promise.allSettled([
        recruiterService.getStats(),
        recruiterService.getCandidates(),
        recruiterService.getJobDescriptions(),
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value?.success) {
        setStats(statsRes.value.data);
      }
      if (candidatesRes.status === 'fulfilled' && candidatesRes.value?.success) {
        setCandidates(candidatesRes.value.data || []);
      }
      if (jdsRes.status === 'fulfilled' && jdsRes.value?.success) {
        setJobDescriptions(jdsRes.value.data || []);
      }
    } catch (err) {
      setErrorMessage(err.customMessage || 'Failed to load recruiter data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecruiterData();
  }, []);

  const handleViewCandidate = async (analysisId) => {
    try {
      setLoadingAnalysis(true);
      const res = await recruiterService.getCandidateAnalysis(analysisId);
      if (res && res.success) {
        setSelectedAnalysis(res.data);
      } else {
        setErrorMessage(res?.message || 'Could not load candidate analysis.');
      }
    } catch (err) {
      setErrorMessage(err.customMessage || 'Failed to retrieve candidate match insights.');
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const getScoreBadgeClass = (score) => {
    const num = Number(score) || 0;
    if (num >= 80) return 'status-badge status-processed';
    if (num >= 60) return 'status-badge status-processing';
    return 'status-badge status-uploaded';
  };

  return (
    <div className="dashboard-container" id="recruiter-dashboard-container">
      {/* Header Banner */}
      <div className="dashboard-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <span className="badge badge-recruiter" id="recruiter-badge">Recruiter Portal</span>
            <span className="badge badge-subtle">{user?.email}</span>
          </div>
          <h1 className="dashboard-title">Talent Acquisition & Candidate Screening</h1>
          <p className="dashboard-subtitle">
            Manage your requisitions, screen applicant pools, and view objective resume-job matching analytics.
          </p>
        </div>
        <div className="dashboard-actions">
          <button
            onClick={() => navigate('/job-descriptions')}
            className="btn btn-primary btn-sm"
            id="recruiter-post-jd-btn"
          >
            + Post / Manage JDs
          </button>
        </div>
      </div>

      {/* Notifications */}
      {errorMessage && (
        <div className="alert alert-error" id="recruiter-error-alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 1. Recruiter Statistics Overview */}
      <div className="stats-grid" id="recruiter-stats-grid" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-icon-wrapper bg-purple-soft">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-number" id="stat-active-jds">
              {loading ? '...' : stats?.activeJobPostings ?? jobDescriptions.length}
            </span>
            <span className="stat-label">Active Job Postings</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper bg-indigo-soft">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-number" id="stat-total-screened">
              {loading ? '...' : stats?.totalCandidatesScreened ?? candidates.length}
            </span>
            <span className="stat-label">Screened Candidates</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper bg-emerald-soft">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-number" id="stat-high-match">
              {loading ? '...' : stats?.highMatchCandidates ?? 0}
            </span>
            <span className="stat-label">High-Match Profiles (≥75%)</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper bg-blue-soft">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-number" id="stat-avg-match">
              {loading ? '...' : stats?.averageMatchScore ? `${stats.averageMatchScore}%` : 'N/A'}
            </span>
            <span className="stat-label">Average Pool Match</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.75rem', borderBottom: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
        <button
          onClick={() => setActiveTab('candidates')}
          className={`btn ${activeTab === 'candidates' ? 'btn-primary' : 'btn-ghost'}`}
          id="tab-recruiter-candidates-btn"
          style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}
        >
          Screened Candidates ({candidates.length})
        </button>
        <button
          onClick={() => setActiveTab('jobs')}
          className={`btn ${activeTab === 'jobs' ? 'btn-primary' : 'btn-ghost'}`}
          id="tab-recruiter-jobs-btn"
          style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}
        >
          My Job Postings ({jobDescriptions.length})
        </button>
      </div>

      {/* TAB 1: SCREENED CANDIDATES */}
      {activeTab === 'candidates' && (
        <div className="dashboard-card" id="candidates-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem' }}>Candidate Analysis Views</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Candidate matches evaluated against your job descriptions (private user credentials omitted)
              </p>
            </div>
            <button onClick={fetchRecruiterData} className="btn btn-ghost btn-sm" id="refresh-candidates-btn">
              Refresh
            </button>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <div className="spinner"></div>
              <p style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>Loading candidate evaluations...</p>
            </div>
          ) : candidates.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>No candidate evaluations found</h3>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 1.5rem auto' }}>
                When candidate resumes are evaluated against your job postings, their scorecards will appear here.
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table" id="recruiter-candidates-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Target Job Posting</th>
                    <th>Overall Match</th>
                    <th>Skill Match</th>
                    <th>Screened Date</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((c) => (
                    <tr key={c.analysisId} id={`candidate-row-${c.analysisId}`}>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontWeight: '600' }}>{c.candidateName}</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            📄 {c.resumeFileName}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontWeight: '500' }}>{c.jobTitle}</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {c.company || 'Direct Requisition'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={getScoreBadgeClass(c.overallMatch)} style={{ fontWeight: '700' }}>
                          {c.overallMatch}%
                        </span>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.85rem' }}>
                          <span>Skills: {c.skillMatch}%</span> • <span>Exp: {c.experienceMatch}%</span>
                        </div>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {c.analyzedAt ? new Date(c.analyzedAt).toLocaleDateString() : '—'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          onClick={() => handleViewCandidate(c.analysisId)}
                          className="btn btn-outline btn-sm"
                          id={`view-candidate-btn-${c.analysisId}`}
                        >
                          View Scorecard
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MANAGED JOB DESCRIPTIONS */}
      {activeTab === 'jobs' && (
        <div className="dashboard-card" id="recruiter-jds-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem' }}>Your Job Descriptions</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Target requisitions you have created for candidate skill matching
              </p>
            </div>
            <button
              onClick={() => navigate('/job-descriptions')}
              className="btn btn-primary btn-sm"
              id="goto-jd-page-btn"
            >
              Open Full JD Manager
            </button>
          </div>

          {jobDescriptions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem' }}>
              <p style={{ color: 'var(--text-secondary)' }}>You have not created any job descriptions yet.</p>
              <button
                onClick={() => navigate('/job-descriptions')}
                className="btn btn-primary btn-sm"
                style={{ marginTop: '1rem' }}
              >
                + Create First Job Description
              </button>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table" id="recruiter-jds-table">
                <thead>
                  <tr>
                    <th>Job Title</th>
                    <th>Company</th>
                    <th>Required Skills</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {jobDescriptions.map((jd) => (
                    <tr key={jd.id}>
                      <td style={{ fontWeight: '600' }}>{jd.jobTitle}</td>
                      <td>{jd.company || 'Direct'}</td>
                      <td>
                        <span className="badge badge-subtle">
                          {jd.requiredSkills?.length || 0} skills
                        </span>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {jd.createdAt ? new Date(jd.createdAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Candidate Scorecard Modal */}
      {selectedAnalysis && (
        <div className="modal-overlay" onClick={() => setSelectedAnalysis(null)}>
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '650px' }}
            id="candidate-scorecard-modal"
          >
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '600' }}>
                  Candidate Match Scorecard
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                  Analysis ID #{selectedAnalysis.id} • Target: {selectedAnalysis.jobDescription?.jobTitle}
                </p>
              </div>
              <button
                type="button"
                className="clear-file-btn"
                onClick={() => setSelectedAnalysis(null)}
                style={{ fontSize: '1.25rem' }}
              >
                ✕
              </button>
            </div>

            <div className="modal-body" style={{ padding: '1rem 0' }}>
              {/* Overall Score Banner */}
              <div
                style={{
                  background: 'var(--bg-subtle)',
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-sm)',
                  textAlign: 'center',
                  marginBottom: '1.25rem',
                }}
              >
                <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Overall Match Rating
                </div>
                <div style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--primary)' }}>
                  {selectedAnalysis.overallMatch}%
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Evaluated on {selectedAnalysis.createdAt ? new Date(selectedAnalysis.createdAt).toLocaleString() : ''}
                </div>
              </div>

              {/* Sub-Metrics Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '0.75rem',
                  marginBottom: '1.25rem',
                  textAlign: 'center',
                }}
              >
                <div style={{ padding: '0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Skill Match</div>
                  <strong style={{ fontSize: '1.1rem' }}>{selectedAnalysis.skillMatch}%</strong>
                </div>
                <div style={{ padding: '0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Experience</div>
                  <strong style={{ fontSize: '1.1rem' }}>{selectedAnalysis.experienceMatch}%</strong>
                </div>
                <div style={{ padding: '0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Education</div>
                  <strong style={{ fontSize: '1.1rem' }}>{selectedAnalysis.educationMatch}%</strong>
                </div>
              </div>

              {/* Skill Gaps Summary */}
              {selectedAnalysis.skillGaps && (
                <div>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.5rem' }}>
                    Skill Gap Insights
                  </h4>
                  <div style={{ marginBottom: '0.75rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                      Matched Competencies ({selectedAnalysis.skillGaps.matchedSkills?.length || 0}):
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                      {selectedAnalysis.skillGaps.matchedSkills?.map((s, idx) => (
                        <span key={idx} className="badge badge-success" style={{ fontSize: '0.75rem' }}>
                          ✓ {s.skillName}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                      Missing Qualifications ({selectedAnalysis.skillGaps.missingSkills?.length || 0}):
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                      {selectedAnalysis.skillGaps.missingSkills?.map((s, idx) => (
                        <span key={idx} className="badge badge-danger" style={{ fontSize: '0.75rem' }}>
                          ✗ {s.skillName} ({s.importance})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setSelectedAnalysis(null)}
              >
                Close Scorecard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruiterDashboard;
