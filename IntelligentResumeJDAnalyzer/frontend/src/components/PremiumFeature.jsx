import React from 'react';
import { Link } from 'react-router-dom';

/**
 * PremiumFeature Component
 * Reusable wrapper to display locked UI state for FREE users and active feature content for PREMIUM users.
 * 
 * @param {Object} props
 * @param {boolean} props.isPremium - Whether the user currently has an active Premium plan
 * @param {string} [props.featureKey] - Key identifying feature in backend featureMatrix
 * @param {string} [props.title='Premium Feature'] - Name of the feature (e.g., 'Detailed PDF Report')
 * @param {string} [props.description] - Description of what the feature offers
 * @param {boolean} [props.isImplemented=true] - Whether the feature is actually implemented in backend
 * @param {React.ReactNode} props.children - Component/content to render if unlocked
 * @param {string} [props.upgradeLink='/pricing'] - Path to navigate for upgrading
 * @param {Function} [props.onUpgradeClick] - Optional custom click handler for upgrade
 * @param {'card'|'inline'|'banner'} [props.variant='card'] - Display variant
 */
const PremiumFeature = ({
  isPremium = false,
  featureKey,
  title = 'Premium Feature',
  description = 'This feature is available exclusively with the Premium plan.',
  isImplemented = true,
  children,
  upgradeLink = '/pricing',
  onUpgradeClick,
  variant = 'card',
}) => {
  // If user is Premium and feature is implemented, render actual feature
  if (isPremium && isImplemented) {
    return <>{children}</>;
  }

  // If feature is not implemented yet, render Coming Soon state
  if (!isImplemented) {
    return (
      <div className="locked-feature-card coming-soon-card" id={`feature-coming-soon-${featureKey || 'item'}`}>
        <div className="locked-feature-icon">⏳</div>
        <div className="locked-feature-body">
          <div className="locked-feature-title-row">
            <h4 className="locked-feature-title">{title}</h4>
            <span className="badge badge-warning" style={{ fontSize: '0.7rem' }}>Coming Soon</span>
          </div>
          <p className="locked-feature-desc">
            {description || 'This advanced AI capability is currently under active development.'}
          </p>
        </div>
      </div>
    );
  }

  // Inline variant for buttons or small actions
  if (variant === 'inline') {
    return (
      <div className="locked-feature-inline" id={`locked-feature-${featureKey || 'inline'}`}>
        <span className="locked-badge" title="Available with Premium">
          🔒 {title}
        </span>
        {onUpgradeClick ? (
          <button
            type="button"
            onClick={onUpgradeClick}
            className="btn btn-outline btn-sm upgrade-btn-sparkle"
          >
            Upgrade
          </button>
        ) : (
          <Link to={upgradeLink} className="btn btn-outline btn-sm upgrade-btn-sparkle">
            Upgrade
          </Link>
        )}
      </div>
    );
  }

  // Banner variant for top of tables or sections
  if (variant === 'banner') {
    return (
      <div className="locked-feature-banner" id={`locked-feature-banner-${featureKey || 'banner'}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="locked-icon-bubble">🔒</div>
          <div>
            <strong style={{ color: 'var(--text-primary)', fontSize: '0.95rem' }}>{title}</strong>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
              {description}
            </p>
          </div>
        </div>
        {onUpgradeClick ? (
          <button
            type="button"
            onClick={onUpgradeClick}
            className="btn btn-primary btn-sm"
          >
            Upgrade to Premium
          </button>
        ) : (
          <Link to={upgradeLink} className="btn btn-primary btn-sm">
            Upgrade to Premium
          </Link>
        )}
      </div>
    );
  }

  // Default card variant
  return (
    <div className="locked-feature-card" id={`locked-feature-card-${featureKey || 'card'}`}>
      <div className="locked-feature-icon-wrapper">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ color: '#d97706' }}
        >
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
      </div>

      <div className="locked-feature-content">
        <div className="locked-badge-pill">Premium Only</div>
        <h3 className="locked-feature-heading">{title}</h3>
        <p className="locked-feature-text">{description}</p>
        <div className="locked-feature-actions">
          {onUpgradeClick ? (
            <button
              type="button"
              onClick={onUpgradeClick}
              className="btn btn-primary btn-sm"
            >
              👑 View Premium Plan
            </button>
          ) : (
            <Link to={upgradeLink} className="btn btn-primary btn-sm">
              👑 View Premium Plan
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default PremiumFeature;
