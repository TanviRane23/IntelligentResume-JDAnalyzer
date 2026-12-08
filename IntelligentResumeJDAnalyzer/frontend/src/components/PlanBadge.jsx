import React from 'react';

/**
 * PlanBadge Component
 * Displays a sleek, accessible badge for the user's current subscription plan.
 * 
 * @param {Object} props
 * @param {string} props.planType - 'FREE' or 'PREMIUM'
 * @param {string} [props.status] - 'ACTIVE', 'EXPIRED', 'CANCELLED'
 * @param {'sm'|'md'|'lg'} [props.size='sm']
 * @param {string} [props.className]
 */
const PlanBadge = ({ planType = 'FREE', status = 'ACTIVE', size = 'sm', className = '' }) => {
  const isPremium = planType?.toUpperCase() === 'PREMIUM';
  const isExpired = status?.toUpperCase() === 'EXPIRED';

  let badgeClass = 'badge-free';
  let label = 'FREE';

  if (isPremium) {
    if (isExpired) {
      badgeClass = 'badge-warning';
      label = 'PREMIUM (EXPIRED)';
    } else {
      badgeClass = 'badge-premium';
      label = '👑 PREMIUM';
    }
  } else {
    badgeClass = 'badge-free';
    label = 'FREE';
  }

  const sizeClass = size === 'md' ? 'badge-md' : size === 'lg' ? 'badge-lg' : 'badge-sm';

  return (
    <span
      className={`badge ${badgeClass} ${sizeClass} ${className}`.trim()}
      id={`plan-badge-${(planType || 'free').toLowerCase()}`}
      title={`Current Plan: ${planType} (${status})`}
    >
      {label}
    </span>
  );
};

export default PlanBadge;
