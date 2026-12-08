import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import analysisService from '../services/analysisService';
import subscriptionService from '../services/subscriptionService';
import PlanBadge from '../components/PlanBadge';
import SkillGapAndRecommendations from '../components/SkillGapAndRecommendations';

const HistoryPage = () => {
  const navigate = useNavigate();

  const [analyses, setAnalyses] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Filters & Sorting
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('date-desc'); // 'date-desc', 'date-asc', 'score-desc', 'score-asc'

  // Modal inspection state
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // PDF download progress
  const [downloadingId, setDownloadingId] = useState(null);

  // Deletion modal
  const [deletingId, setDeletingId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const [analysesRes, subRes] = await Promise.allSettled([
        analysisService.getMyAnalyses(),
        subscriptionService.getMySubscription(),
      ]);

      if (analysesRes.status === 'fulfilled' && analysesRes.value?.success) {
        setAnalyses(analysesRes.value.data || []);
      } else {
        setAnalyses([]);
      }

      if (subRes.status === 'fulfilled' && subRes.value?.success) {
        setSubscription(subRes.value.data);
      }
    } catch (err) {
      console.error('Error fetching analysis history:', err);
      setErrorMessage('Failed to load analysis history. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const isPremium = subscription?.planType === 'PREMIUM' && subscription?.status === 'ACTIVE';

  const handleDownloadPdf = async (analysisItem, e) => {
    if (e) e.stopPropagation();

    if (!isPremium) {
      setErrorMessage('Detailed PDF reports are available with the Premium plan. Upgrade to Premium to export PDF reports.');
      return;
    }

    try {
      setDownloadingId(analysisItem.id);
      setErrorMessage('');
      const blobData = await analysisService.downloadPdfReport(analysisItem.id);
      const filename = `Analysis_Report_${analysisItem.id}_${(analysisItem.jobDescription?.jobTitle || 'Report').replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
      analysisService.triggerBlobDownload(blobData, filename);
      setSuccessMessage(`Analysis report #${analysisItem.id} downloaded successfully.`);
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      console.error('Failed to download PDF report:', err);
      if (err.status === 403 || err.response?.status === 403) {
        setErrorMessage(err.customMessage || 'Detailed PDF reports require an active Premium subscription.');
      } else {
        setErrorMessage('Failed to generate or download the PDF report. Please try again.');
      }
    } finally {
      setDownloadingId(null);
    }
  };

  const handleOpenDetails = async (analysisItem) => {
    try {
      setSelectedAnalysis(analysisItem);
      setLoadingDetails(true);
      const res = await analysisService.getAnalysisById(analysisItem.id);
      if (res && res.success && res.data) {
        setSelectedAnalysis(res.data);
      }
    } catch (err) {
      console.warn('Could not refresh full analysis details:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const confirmDelete = async () => {
    if (!deletingId) return;
    try {
      setIsDeleting(true);
      setErrorMessage('');
      await analysisService.deleteAnalysis(deletingId);
      setAnalyses((prev) => prev.filter((item) => item.id !== deletingId));
      if (selectedAnalysis && selectedAnalysis.id === deletingId) {
        setSelectedAnalysis(null);
      }
      setSuccessMessage('Analysis result deleted successfully.');
      setTimeout(() => setSuccessMessage(''), 3500);
    } catch (err) {
      console.error('Failed to delete analysis:', err);
      setErrorMessage('Failed to delete the analysis. Please try again.');
    } finally {
      setIsDeleting(false);
      setDeletingId(null);
    }
  };

  const handleLoadIntoDashboard = (analysisItem) => {
    if (analysisItem.resumeId) {
      localStorage.setItem('selectedResumeId', String(analysisItem.resumeId));
    }
    if (analysisItem.jobDescriptionId) {
      localStorage.setItem('selectedJobDescriptionId', String(analysisItem.jobDescriptionId));
    }
    navigate('/dashboard');
  };

  // Helper score badges
  const getScoreClassification = (score) => {
    const val = Number(score) || 0;
    if (val >= 80) return { label: 'High Match', badgeClass: 'badge-success', color: 'var(--success)' };
    if (val >= 60) return { label: 'Moderate Match', badgeClass: 'badge-warning', color: 'var(--warning)' };
    return { label: 'Low Match', badgeClass: 'badge-danger', color: 'var(--danger)' };
  };

  const formatPct = (val) => {
    if (val === null || val === undefined) return '0.0%';
    return `${Number(val).toFixed(1)}%`;
  };

  // Filtering & Sorting
  const filteredAnalyses = analyses
    .filter((item) => {
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      const resumeName = (item.resume?.fileName || '').toLowerCase();
      const jdTitle = (item.jobDescription?.jobTitle || '').toLowerCase();
      const company = (item.jobDescription?.company || '').toLowerCase();
      return resumeName.includes(term) || jdTitle.includes(term) || company.includes(term);
    })
    .sort((a, b) => {
      if (sortBy === 'date-desc') {
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      }
      if (sortBy === 'date-asc') {
        return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      }
      if (sortBy === 'score-desc') {
        return (Number(b.overallMatch) || 0) - (Number(a.overallMatch) || 0);
      }
      if (sortBy === 'score-asc') {
        return (Number(a.overallMatch) || 0) - (Number(b.overallMatch) || 0);
      }
      return 0;
    });

  // Calculate Quick Stats
  const totalAnalyses = analyses.length;
  const avgScore = totalAnalyses > 0
    ? (analyses.reduce((acc, curr) => acc + (Number(curr.overallMatch) || 0), 0) / totalAnalyses).toFixed(1)
    : '0.0';
  const highestScore = totalAnalyses > 0
    ? Math.max(...analyses.map((a) => Number(a.overallMatch) || 0)).toFixed(1)
    : '0.0';

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            Analysis History & Reports
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Review past resume match evaluations, track your alignment progress, and export verified PDF reports.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/dashboard" className="btn btn-primary" id="new-analysis-btn">
            + Run New Analysis
          </Link>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>
          <span>✓ {successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>
          <span>✕ {errorMessage}</span>
        </div>
      )}

      {/* Phase 4: Free plan 3-record limit notice */}
      {!isPremium && subscription && (
        <div
          className="alert alert-info"
          id="history-free-limit-alert"
          style={{
            marginBottom: '2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            padding: '1rem 1.25rem',
            borderLeft: '4px solid var(--primary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span style={{ fontSize: '1.25rem' }}>ℹ️</span>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>Free plan shows your latest 3 analyses.</strong>
              <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Upgrade to Premium for unlimited history, full historical analytics, and PDF exports.
              </p>
            </div>
          </div>
          <Link to="/pricing" className="btn btn-primary btn-sm" id="history-upgrade-btn">
            👑 Upgrade to View Full History
          </Link>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="card" style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>
            Total Analyses
          </span>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: 'var(--primary)', marginTop: '0.25rem' }} id="total-analyses-stat">
            {totalAnalyses}
          </div>
        </div>

        <div className="card" style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>
            Average Overall Match
          </span>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: 'var(--text-primary)', marginTop: '0.25rem' }}>
            {avgScore}%
          </div>
        </div>

        <div className="card" style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>
            Top Compatibility Score
          </span>
          <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#16a34a', marginTop: '0.25rem' }}>
            {highestScore}%
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ flex: '1', minWidth: '240px' }}>
            <input
              type="text"
              className="form-control"
              placeholder="Search by Job Title, Company, or Resume file..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              id="history-search-input"
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <label htmlFor="history-sort-select" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '500' }}>
              Sort By:
            </label>
            <select
              id="history-sort-select"
              className="form-control"
              style={{ width: 'auto' }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="score-desc">Highest Score First</option>
              <option value="score-asc">Lowest Score First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Analysis History List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <div className="spinner" style={{ margin: '0 auto 1rem auto' }}></div>
          <p style={{ color: 'var(--text-secondary)' }}>Loading your analysis history...</p>
        </div>
      ) : filteredAnalyses.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 1.5rem' }} id="empty-history-card">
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
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
          </div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '0.5rem' }}>
            {searchTerm ? 'No Matching Analyses Found' : 'No Analysis History Yet'}
          </h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '460px', margin: '0 auto 1.5rem auto' }}>
            {searchTerm
              ? `No evaluation records matched "${searchTerm}". Try adjusting your keywords or clearing the filter.`
              : 'You have not evaluated any resumes against job descriptions yet. Match your first resume to view your compatibility score and download reports.'}
          </p>
          {searchTerm ? (
            <button onClick={() => setSearchTerm('')} className="btn btn-outline btn-sm">
              Clear Search Filter
            </button>
          ) : (
            <Link to="/dashboard" className="btn btn-primary" id="empty-start-analysis-btn">
              Start Your First Analysis
            </Link>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }} id="history-items-container">
          {filteredAnalyses.map((item) => {
            const classification = getScoreClassification(item.overallMatch);
            const isDownloading = downloadingId === item.id;
            const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            }) : 'Recent';

            return (
              <div
                key={item.id}
                className="card"
                style={{
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                  borderLeft: `4px solid ${classification.color}`,
                }}
                id={`history-item-${item.id}`}
              >
                {/* Top Info Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ flex: '1', minWidth: '260px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)' }}>
                        #{item.id}
                      </span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }} id={`history-date-${item.id}`}>
                        📅 {dateStr}
                      </span>
                      <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>
                        COMPLETED
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.25rem' }} id={`history-job-title-${item.id}`}>
                      {item.jobDescription?.jobTitle || 'Job Description Analysis'}
                    </h3>

                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                      <span>
                        <strong>Company:</strong> {item.jobDescription?.company || 'Confidential'}
                      </span>
                      <span>
                        <strong>Resume:</strong> 📄 {item.resume?.fileName || 'Uploaded Resume'}
                      </span>
                    </div>
                  </div>

                  {/* Match Score Badge */}
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem' }}>
                      <span style={{ fontSize: '1.6rem', fontWeight: '800', color: classification.color }} id={`history-score-${item.id}`}>
                        {formatPct(item.overallMatch)}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>overall</span>
                    </div>
                    <span className={`badge ${classification.badgeClass}`} style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>
                      {classification.label}
                    </span>
                  </div>
                </div>

                {/* Sub-metrics Breakdown Pills */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                  gap: '0.5rem',
                  background: 'var(--bg-light, #f8fafc)',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-sm)',
                }}>
                  <div style={{ fontSize: '0.75rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Skill Match:</span>{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>{formatPct(item.skillMatch)}</strong>
                  </div>
                  <div style={{ fontSize: '0.75rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Keywords:</span>{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>{formatPct(item.keywordMatch)}</strong>
                  </div>
                  <div style={{ fontSize: '0.75rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Experience:</span>{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>{formatPct(item.experienceMatch)}</strong>
                  </div>
                  <div style={{ fontSize: '0.75rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Education:</span>{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>{formatPct(item.educationMatch)}</strong>
                  </div>
                  <div style={{ fontSize: '0.75rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Similarity:</span>{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>{formatPct(item.contentSimilarity)}</strong>
                  </div>
                </div>

                {/* Actions Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', paddingTop: '0.25rem' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => handleOpenDetails(item)}
                      className="btn btn-outline btn-sm"
                      id={`view-details-btn-${item.id}`}
                    >
                      👁 View Breakdown
                    </button>
                    <button
                      onClick={() => handleLoadIntoDashboard(item)}
                      className="btn btn-ghost btn-sm"
                      title="Open in interactive Dashboard"
                    >
                      ⚙️ Dashboard View
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    {isPremium ? (
                      <button
                        onClick={(e) => handleDownloadPdf(item, e)}
                        disabled={isDownloading}
                        className="btn btn-primary btn-sm"
                        id={`download-pdf-btn-${item.id}`}
                        title="Download PDF Report"
                      >
                        {isDownloading ? 'Generating...' : '📥 Download PDF'}
                      </button>
                    ) : (
                      <Link
                        to="/pricing"
                        className="btn btn-outline btn-sm locked-pdf-btn"
                        id={`download-pdf-btn-${item.id}`}
                        title="Detailed PDF reports are available with Premium"
                      >
                        🔒 PDF (Premium)
                      </Link>
                    )}

                    <button
                      onClick={() => setDeletingId(item.id)}
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--danger)', padding: '0.4rem 0.6rem' }}
                      title="Delete Analysis Result"
                      id={`delete-btn-${item.id}`}
                    >
                      🗑
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Detailed Analysis Breakdown */}
      {selectedAnalysis && (
        <div className="modal-backdrop" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem',
        }}>
          <div className="modal-dialog card" style={{
            maxWidth: '850px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '1.75rem',
            position: 'relative',
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <div>
                <h2 style={{ fontSize: '1.3rem', fontWeight: '700', marginBottom: '0.25rem' }}>
                  Analysis Report #{selectedAnalysis.id}
                </h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {selectedAnalysis.jobDescription?.jobTitle || 'Target Role'} @ {selectedAnalysis.jobDescription?.company || 'Company'}
                </p>
              </div>
              <button
                onClick={() => setSelectedAnalysis(null)}
                className="clear-file-btn"
                style={{ fontSize: '1.25rem', padding: '0.25rem 0.5rem' }}
              >
                ✕
              </button>
            </div>

            {loadingDetails ? (
              <div style={{ textAlign: 'center', padding: '2rem' }}>
                <div className="spinner"></div>
                <p style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>Loading analysis details...</p>
              </div>
            ) : (
              <div>
                {/* Scorecards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem', marginBottom: '1.5rem' }}>
                  <div style={{ background: 'var(--primary-light)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: '600' }}>Overall Match</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)' }}>
                      {formatPct(selectedAnalysis.overallMatch)}
                    </div>
                  </div>
                  <div style={{ background: '#f1f5f9', padding: '0.75rem', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>Skill Match</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {formatPct(selectedAnalysis.skillMatch)}
                    </div>
                  </div>
                  <div style={{ background: '#f1f5f9', padding: '0.75rem', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>Keyword Match</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {formatPct(selectedAnalysis.keywordMatch)}
                    </div>
                  </div>
                  <div style={{ background: '#f1f5f9', padding: '0.75rem', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>Experience</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {formatPct(selectedAnalysis.experienceMatch)}
                    </div>
                  </div>
                  <div style={{ background: '#f1f5f9', padding: '0.75rem', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>Content Sim.</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {formatPct(selectedAnalysis.contentSimilarity)}
                    </div>
                  </div>
                </div>

                {/* Skill Gaps & AI Recommendations Component */}
                <SkillGapAndRecommendations analysisId={selectedAnalysis.id} />

                {/* Modal Footer Actions */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                  <button
                    onClick={() => setSelectedAnalysis(null)}
                    className="btn btn-outline btn-sm"
                  >
                    Close
                  </button>
                  {isPremium ? (
                    <button
                      onClick={() => handleDownloadPdf(selectedAnalysis)}
                      disabled={downloadingId === selectedAnalysis.id}
                      className="btn btn-primary btn-sm"
                      id="modal-download-pdf-btn"
                    >
                      {downloadingId === selectedAnalysis.id ? 'Generating...' : '📥 Download Official PDF'}
                    </button>
                  ) : (
                    <Link
                      to="/pricing"
                      className="btn btn-primary btn-sm"
                      id="modal-download-pdf-btn"
                    >
                      👑 Unlock PDF Report (Premium)
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete Analysis */}
      {deletingId && (
        <div className="modal-backdrop" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem',
        }}>
          <div className="modal-dialog card" style={{ maxWidth: '440px', width: '100%', padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '0.75rem', color: 'var(--danger)' }}>
              Confirm Delete Analysis
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: '1.5' }}>
              Are you sure you want to permanently delete this analysis record? All associated matching metrics, skill gap records, and recommendations will be removed.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                onClick={() => setDeletingId(null)}
                className="btn btn-outline btn-sm"
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="btn btn-primary btn-sm"
                style={{ backgroundColor: 'var(--danger)', borderColor: 'var(--danger)' }}
                disabled={isDeleting}
                id="confirm-delete-analysis-btn"
              >
                {isDeleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryPage;
