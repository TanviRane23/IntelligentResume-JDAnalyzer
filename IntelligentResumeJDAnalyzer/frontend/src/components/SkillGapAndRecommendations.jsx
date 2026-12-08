import React, { useState } from 'react';

/**
 * SkillGapAndRecommendations Component
 * Displays analysis insights clearly:
 * - Skill Gaps: Matched Skills, Missing Skills, Recommended Skills with visual cards/tags.
 * - Recommendations: Filterable by Skill, Resume, Learning, Project categories with priority and descriptions.
 * - Learning Guidance: Explicit educational guidance with no-completion/no-certification disclaimer.
 * - Clean light-blue design, fully accessible, responsive, without excessive animations.
 */
const SkillGapAndRecommendations = ({
  skillGaps,
  recommendations = [],
  loading = false,
  error = null,
  onRetry = null,
}) => {
  const [activeCategory, setActiveCategory] = useState('ALL');

  if (loading) {
    return (
      <div className="dashboard-card" id="insights-loading-state" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
        <div className="spinner" style={{ margin: '0 auto 1rem auto' }}></div>
        <p style={{ color: 'var(--text-secondary)' }}>Loading skill gap and recommendation insights...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error" id="insights-error-alert" style={{ marginTop: '1.5rem' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{error}</span>
          {onRetry && (
            <button
              onClick={onRetry}
              className="btn btn-ghost btn-sm"
              style={{ color: '#991b1b', fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  // Safe normalization of skill gap lists
  const matched = skillGaps?.matchedSkills || [];
  const missing = skillGaps?.missingSkills || [];
  const recommended = skillGaps?.recommendedSkills || [];
  const totalAnalyzed = matched.length + missing.length + recommended.length;

  // Safe normalization of recommendations
  const recList = Array.isArray(recommendations) ? recommendations : [];

  // Filter recommendations by category
  const filteredRecs = activeCategory === 'ALL'
    ? recList
    : recList.filter((r) => (r.category || 'SKILL').toUpperCase() === activeCategory);

  // Category counts
  const categoryCounts = {
    ALL: recList.length,
    SKILL: recList.filter((r) => (r.category || '').toUpperCase() === 'SKILL').length,
    RESUME: recList.filter((r) => (r.category || '').toUpperCase() === 'RESUME').length,
    LEARNING: recList.filter((r) => (r.category || '').toUpperCase() === 'LEARNING').length,
    PROJECT: recList.filter((r) => (r.category || '').toUpperCase() === 'PROJECT').length,
  };

  // Helper for priority badges
  const renderPriorityBadge = (priority) => {
    const p = (priority || 'MEDIUM').toUpperCase();
    switch (p) {
      case 'HIGH':
        return <span className="rec-priority-badge rec-priority-high" id="badge-priority-high">High Priority</span>;
      case 'MEDIUM':
        return <span className="rec-priority-badge rec-priority-medium" id="badge-priority-medium">Medium Priority</span>;
      case 'LOW':
        return <span className="rec-priority-badge rec-priority-low" id="badge-priority-low">Low Priority</span>;
      default:
        return <span className="rec-priority-badge">{p}</span>;
    }
  };

  // Helper for category badge
  const renderCategoryBadge = (category) => {
    const cat = (category || 'SKILL').toUpperCase();
    switch (cat) {
      case 'SKILL':
        return <span className="rec-category-badge rec-cat-skill">Skill Optimization</span>;
      case 'RESUME':
        return <span className="rec-category-badge rec-cat-resume">Resume Format</span>;
      case 'LEARNING':
        return <span className="rec-category-badge rec-cat-learning">Learning Topic</span>;
      case 'PROJECT':
        return <span className="rec-category-badge rec-cat-project">Portfolio Project</span>;
      default:
        return <span className="rec-category-badge">{cat}</span>;
    }
  };

  return (
    <div className="skill-gap-container" id="skill-gap-and-recommendations-wrapper">
      {/* ========================================================
          1. SKILL GAP ANALYSIS SECTION
          ======================================================== */}
      <div className="dashboard-card" id="skill-gaps-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: '700' }}>Skill Gap Analysis</h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Detailed comparison between target job requirements and identified candidate skills
            </p>
          </div>
          <span className="badge badge-blue" id="total-skills-analyzed-badge" style={{ fontSize: '0.8rem' }}>
            {totalAnalyzed} Total Skills Evaluated
          </span>
        </div>

        {/* Summary Header & Ratio Bar */}
        <div className="gap-summary-header" id="gap-summary-header">
          <div className="gap-counters-row">
            <div className="gap-counter-badge" style={{ color: '#065f46' }} id="count-matched-badge">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              <span>{matched.length} Matched</span>
            </div>

            <div className="gap-counter-badge" style={{ color: '#991b1b' }} id="count-missing-badge">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              <span>{missing.length} Missing</span>
            </div>

            <div className="gap-counter-badge" style={{ color: '#6d28d9' }} id="count-recommended-badge">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
              </svg>
              <span>{recommended.length} Recommended</span>
            </div>
          </div>

          {/* Visual Horizontal Ratio Bar */}
          {totalAnalyzed > 0 && (
            <div className="gap-ratio-track" title="Skill distribution ratio" id="gap-ratio-track">
              <div
                className="gap-ratio-segment gap-ratio-matched"
                style={{ width: `${(matched.length / totalAnalyzed) * 100}%` }}
                title={`Matched: ${matched.length}`}
              ></div>
              <div
                className="gap-ratio-segment gap-ratio-missing"
                style={{ width: `${(missing.length / totalAnalyzed) * 100}%` }}
                title={`Missing: ${missing.length}`}
              ></div>
              <div
                className="gap-ratio-segment gap-ratio-recommended"
                style={{ width: `${(recommended.length / totalAnalyzed) * 100}%` }}
                title={`Recommended: ${recommended.length}`}
              ></div>
            </div>
          )}
        </div>

        {/* 3 Columns / Cards Grid */}
        <div className="skill-gap-grid" style={{ marginTop: '1.5rem' }}>
          {/* Column 1: Matched Skills */}
          <div className="gap-column-card matched-column" id="matched-skills-column">
            <div className="gap-column-header">
              <div className="gap-column-title" style={{ color: '#047857' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                <span>Matched Skills</span>
              </div>
              <span className="badge badge-success">{matched.length}</span>
            </div>

            <div className="gap-skill-list" id="matched-skills-list">
              {matched.length === 0 ? (
                <div className="gap-empty-message" id="matched-empty-message">
                  <p>No matching skills found in resume.</p>
                </div>
              ) : (
                matched.map((s, idx) => (
                  <div key={idx} className="gap-skill-item" id={`matched-skill-${idx}`}>
                    <div className="gap-skill-top">
                      <span className="gap-skill-name">✓ {s.skillName || s.name}</span>
                      <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>
                        {s.requirementType || 'MATCHED'}
                      </span>
                    </div>
                    <div className="gap-skill-badges">
                      {s.category && (
                        <span className="badge badge-subtle" style={{ fontSize: '0.7rem' }}>
                          {s.category}
                        </span>
                      )}
                      <span style={{ fontSize: '0.72rem', color: '#047857' }}>Present in resume</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Column 2: Missing Skills */}
          <div className="gap-column-card missing-column" id="missing-skills-column">
            <div className="gap-column-header">
              <div className="gap-column-title" style={{ color: '#b91c1c' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="12"></line>
                  <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <span>Missing Skills</span>
              </div>
              <span className="badge badge-error">{missing.length}</span>
            </div>

            <div className="gap-skill-list" id="missing-skills-list">
              {missing.length === 0 ? (
                <div className="gap-empty-message" id="missing-empty-message" style={{ color: '#047857' }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" style={{ margin: '0 auto 0.5rem auto', display: 'block' }}>
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                  <strong>No Missing Skills!</strong>
                  <p style={{ marginTop: '0.25rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Your resume covers all required technical competencies for this job description.
                  </p>
                </div>
              ) : (
                missing.map((s, idx) => {
                  const imp = (s.importance || 'HIGH').toUpperCase();
                  const impBadgeClass = imp === 'HIGH'
                    ? 'importance-badge-high'
                    : imp === 'MEDIUM'
                    ? 'importance-badge-medium'
                    : 'importance-badge-low';

                  return (
                    <div key={idx} className="gap-skill-item" id={`missing-skill-${idx}`}>
                      <div className="gap-skill-top">
                        <span className="gap-skill-name" style={{ color: '#991b1b' }}>
                          ✕ {s.skillName || s.name}
                        </span>
                        <span className={impBadgeClass}>
                          {imp} PRIORITY
                        </span>
                      </div>
                      <div className="gap-skill-badges">
                        {s.requirementType && (
                          <span className="badge badge-subtle" style={{ fontSize: '0.7rem' }}>
                            {s.requirementType}
                          </span>
                        )}
                        {s.category && (
                          <span className="badge badge-subtle" style={{ fontSize: '0.7rem' }}>
                            {s.category}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Column 3: Recommended Skills */}
          <div className="gap-column-card recommended-column" id="recommended-skills-column">
            <div className="gap-column-header">
              <div className="gap-column-title" style={{ color: '#6d28d9' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
                <span>Recommended Skills</span>
              </div>
              <span className="badge badge-recruiter">{recommended.length}</span>
            </div>

            <div className="gap-skill-list" id="recommended-skills-list">
              {recommended.length === 0 ? (
                <div className="gap-empty-message" id="recommended-empty-message">
                  <p>No additional supporting skills suggested for this profile.</p>
                </div>
              ) : (
                recommended.map((s, idx) => (
                  <div key={idx} className="gap-skill-item" id={`recommended-skill-${idx}`}>
                    <div className="gap-skill-top">
                      <span className="gap-skill-name" style={{ color: '#6d28d9' }}>
                        ★ {s.skillName || s.name}
                      </span>
                      <span className="badge badge-recruiter" style={{ fontSize: '0.7rem' }}>
                        Supporting
                      </span>
                    </div>
                    <div className="gap-skill-badges">
                      {s.category && (
                        <span className="badge badge-subtle" style={{ fontSize: '0.7rem' }}>
                          {s.category}
                        </span>
                      )}
                      <span style={{ fontSize: '0.72rem', color: '#6d28d9' }}>Strengthens candidacy</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          2. RECOMMENDATIONS SECTION
          ======================================================== */}
      <div className="dashboard-card" id="recommendations-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: '700' }}>Targeted Recommendations</h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Actionable guidance to optimize your resume and improve job alignment
            </p>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="category-filter-bar" id="recommendation-category-filters">
          <button
            type="button"
            className={`category-filter-btn ${activeCategory === 'ALL' ? 'active' : ''}`}
            id="category-filter-all"
            onClick={() => setActiveCategory('ALL')}
          >
            All Recommendations ({categoryCounts.ALL})
          </button>
          <button
            type="button"
            className={`category-filter-btn ${activeCategory === 'SKILL' ? 'active' : ''}`}
            id="category-filter-skill"
            onClick={() => setActiveCategory('SKILL')}
          >
            Skills ({categoryCounts.SKILL})
          </button>
          <button
            type="button"
            className={`category-filter-btn ${activeCategory === 'RESUME' ? 'active' : ''}`}
            id="category-filter-resume"
            onClick={() => setActiveCategory('RESUME')}
          >
            Resume ({categoryCounts.RESUME})
          </button>
          <button
            type="button"
            className={`category-filter-btn ${activeCategory === 'LEARNING' ? 'active' : ''}`}
            id="category-filter-learning"
            onClick={() => setActiveCategory('LEARNING')}
          >
            Learning Topics ({categoryCounts.LEARNING})
          </button>
          <button
            type="button"
            className={`category-filter-btn ${activeCategory === 'PROJECT' ? 'active' : ''}`}
            id="category-filter-project"
            onClick={() => setActiveCategory('PROJECT')}
          >
            Projects ({categoryCounts.PROJECT})
          </button>
        </div>

        {/* Recommendations Cards Grid */}
        <div style={{ marginTop: '1.25rem' }}>
          {filteredRecs.length === 0 ? (
            <div
              className="gap-empty-message"
              id="recommendations-empty-message"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderRadius: 'var(--radius-sm)',
                border: '1px dashed var(--border-color)',
              }}
            >
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem auto' }}>
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
              </svg>
              <h4 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.25rem' }}>
                No Recommendations Available
              </h4>
              <p style={{ color: 'var(--text-secondary)' }}>
                {activeCategory === 'ALL'
                  ? 'No specific recommendations were generated for this analysis.'
                  : `No recommendations found for the "${activeCategory}" category.`}
              </p>
            </div>
          ) : (
            <div className="recommendations-grid" id="recommendations-list-grid">
              {filteredRecs.map((rec, idx) => {
                const isLearning = (rec.category || '').toUpperCase() === 'LEARNING';

                return (
                  <div
                    key={rec.id || idx}
                    className={`recommendation-card ${isLearning ? 'learning-guidance-card' : ''}`}
                    id={`recommendation-card-${idx}`}
                  >
                    <div className="rec-card-header">
                      {renderCategoryBadge(rec.category)}
                      {renderPriorityBadge(rec.priority)}
                    </div>

                    <h3 className="rec-title" id={`rec-title-${idx}`}>
                      {rec.title}
                    </h3>

                    <p className="rec-desc" id={`rec-desc-${idx}`}>
                      {rec.description}
                    </p>

                    {/* Dedicated Learning Guidance Callout */}
                    {isLearning && (
                      <div className="learning-guidance-highlight" id={`learning-guidance-highlight-${idx}`}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, marginTop: '0.1rem' }}>
                          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
                          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
                        </svg>
                        <div>
                          <strong>Learning Guidance:</strong> Focus on foundational concepts and documentation review for this competency.
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Educational Learning Disclaimer (Required: Do not claim completion or certification) */}
        <div className="learning-disclaimer-card" id="learning-disclaimer-notice">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
          </svg>
          <div>
            <strong>Educational Guidance Notice:</strong> Learning topics and recommendations are provided for personal skill development and study guidance only. They do not represent official course completion, formal accreditation, academic credit, or professional certification.
          </div>
        </div>
      </div>
    </div>
  );
};

export default SkillGapAndRecommendations;
