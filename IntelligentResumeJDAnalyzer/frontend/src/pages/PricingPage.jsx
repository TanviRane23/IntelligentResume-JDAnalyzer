import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import subscriptionService from '../services/subscriptionService';
import paymentService from '../services/paymentService';
import PlanBadge from '../components/PlanBadge';

const PricingPage = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [subscription, setSubscription] = useState(null);
  const [featuresData, setFeaturesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Payment States for Razorpay Test Mode (Phase 5)
  const [processingPayment, setProcessingPayment] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [paymentSuccessDetails, setPaymentSuccessDetails] = useState(null);

  const fetchSubscriptionData = async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      if (isAuthenticated) {
        const [subRes, featRes] = await Promise.allSettled([
          subscriptionService.getMySubscription(),
          subscriptionService.getFeatures(),
        ]);

        if (subRes.status === 'fulfilled' && subRes.value?.success) {
          setSubscription(subRes.value.data);
        }
        if (featRes.status === 'fulfilled' && featRes.value?.success) {
          setFeaturesData(featRes.value.data);
        }
      }
    } catch (err) {
      console.error('Failed to load subscription info:', err);
      setErrorMessage('Failed to load current subscription status. Default plan comparison is displayed below.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptionData();
  }, [isAuthenticated]);

  const isCurrentPlanPremium = subscription?.planType === 'PREMIUM' && subscription?.status === 'ACTIVE';
  const isCurrentPlanFree = !isCurrentPlanPremium;

  const formatDate = (dateStr) => {
    if (!dateStr) return null;
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const handleUpgradeToPremium = async () => {
    if (!isAuthenticated) {
      navigate('/login?redirect=/pricing');
      return;
    }

    if (isCurrentPlanPremium) {
      return;
    }

    try {
      setProcessingPayment(true);
      setPaymentError('');

      // 1. Create Razorpay Order on backend (Price strictly determined by backend as Rs. 199 / 19900 paise)
      const orderRes = await paymentService.createOrder();
      if (!orderRes || !orderRes.success || !orderRes.data) {
        throw new Error(orderRes?.message || 'Failed to initialize payment order');
      }

      const orderData = orderRes.data;

      // 2. Load Razorpay checkout script
      const scriptLoaded = await paymentService.loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error('Razorpay payment SDK failed to load. Please check your internet connection.');
      }

      // 3. Launch Razorpay Checkout Modal
      const options = {
        key: orderData.keyId,
        amount: orderData.amount, // 19900 paise (Rs. 199)
        currency: orderData.currency || 'INR',
        name: 'Intelligent Resume & JD Analyzer',
        description: 'Premium Plan Upgrade (1 Month Access)',
        image: 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png',
        order_id: orderData.orderId,
        prefill: {
          name: orderData.userFullName || user?.fullName || '',
          email: orderData.userEmail || user?.email || '',
          contact: orderData.userPhone || user?.phone || '',
        },
        theme: {
          color: '#4f46e5',
        },
        modal: {
          ondismiss: () => {
            setProcessingPayment(false);
          },
        },
        handler: async (response) => {
          try {
            setVerifyingPayment(true);
            setProcessingPayment(false);

            // 4. Verify payment signature with backend
            const verifyRes = await paymentService.verifyPayment({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });

            if (verifyRes && verifyRes.success) {
              setPaymentSuccessDetails({
                paymentId: response.razorpay_payment_id,
                orderId: response.razorpay_order_id,
                amount: '₹199',
                plan: 'PREMIUM',
              });
              setShowSuccessModal(true);
              await fetchSubscriptionData();
            } else {
              setPaymentError(verifyRes?.message || 'Payment signature verification failed.');
            }
          } catch (vErr) {
            console.error('Payment verification error:', vErr);
            const msg = vErr?.customMessage || vErr?.message || 'Payment verification failed.';
            setPaymentError(msg);
          } finally {
            setVerifyingPayment(false);
          }
        },
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on('payment.failed', (resp) => {
        console.error('Razorpay payment failed:', resp);
        setPaymentError(resp.error?.description || 'Payment was declined or cancelled.');
        setProcessingPayment(false);
      });

      razorpayInstance.open();
    } catch (err) {
      console.error('Error starting Razorpay checkout:', err);
      const msg = err?.customMessage || err?.message || 'Failed to initiate payment.';
      // If credentials not configured in backend environment variables, open setup modal
      if (msg.includes('credentials are not configured') || msg.includes('RAZORPAY_KEY_ID')) {
        setShowUpgradeModal(true);
      } else {
        setPaymentError(msg);
      }
    } finally {
      setProcessingPayment(false);
    }
  };

  return (
    <div className="pricing-page-container" id="pricing-page-container">
      {/* 1. Header Hero */}
      <div className="pricing-hero">
        <div className="pricing-pill-badge">
          <span>Flexible Plans for Every Stage</span>
        </div>
        <h1 className="pricing-title">
          Simple, Transparent <span className="text-gradient">Pricing</span>
        </h1>
        <p className="pricing-subtitle">
          Accelerate your job hunt with AI-powered resume matching, comprehensive skill gap insights, and in-depth analysis.
        </p>

        {isAuthenticated && subscription && (
          <div className="current-user-plan-indicator" id="current-user-plan-indicator">
            <span>You are currently subscribed to: </span>
            <PlanBadge planType={subscription.planType} status={subscription.status} size="md" />
            {!isCurrentPlanPremium && (
              <span className="quota-tag" id="header-quota-tag">
                ({subscription.analysesUsedThisMonth ?? 0} of {subscription.monthlyLimit ?? 3} analyses used this month)
              </span>
            )}
            {isCurrentPlanPremium && subscription.endDate && (
              <span className="quota-tag">
                Active until {formatDate(subscription.endDate)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Error alert if backend failed */}
      {errorMessage && (
        <div className="alert alert-warning" style={{ maxWidth: '800px', margin: '0 auto 2rem auto' }}>
          <span>{errorMessage}</span>
          <button onClick={fetchSubscriptionData} className="btn btn-ghost btn-sm" style={{ marginLeft: '1rem' }}>
            Retry
          </button>
        </div>
      )}

      {/* Loading state indicator */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
          <div className="spinner"></div>
          <p style={{ marginTop: '0.75rem', color: 'var(--text-secondary)' }}>Loading plan details...</p>
        </div>
      ) : (
        /* 2. Pricing Comparison Grid */
        <div className="pricing-grid" id="pricing-grid">
          {/* Card 1: FREE PLAN */}
          <div
            className={`pricing-card ${isCurrentPlanFree ? 'pricing-card-current' : ''}`}
            id="pricing-card-free"
          >
            {isCurrentPlanFree && (
              <div className="pricing-status-ribbon ribbon-current" id="free-plan-status-ribbon">
                Current Plan
              </div>
            )}

            <div className="pricing-card-header">
              <h3 className="pricing-plan-name">FREE</h3>
              <p className="pricing-plan-tagline">
                Essential resume alignment evaluation for individual job seekers.
              </p>
              <div className="pricing-price-box">
                <span className="pricing-currency">₹</span>
                <span className="pricing-amount">0</span>
                <span className="pricing-duration">/ month</span>
              </div>
            </div>

            <div className="pricing-card-body">
              <div className="pricing-section-title">Included Features:</div>
              <ul className="pricing-feature-list">
                <li className="feature-item-available">
                  <span className="feature-icon check">✓</span>
                  <span>Resume upload (PDF, DOCX)</span>
                </li>
                <li className="feature-item-available">
                  <span className="feature-icon check">✓</span>
                  <span>Resume parsing & skill extraction</span>
                </li>
                <li className="feature-item-available">
                  <span className="feature-icon check">✓</span>
                  <span>Resume-JD matching</span>
                </li>
                <li className="feature-item-available">
                  <span className="feature-icon check">✓</span>
                  <span>Match score calculation</span>
                </li>
                <li className="feature-item-available">
                  <span className="feature-icon check">✓</span>
                  <span>Matched skills breakdown</span>
                </li>
                <li className="feature-item-available">
                  <span className="feature-icon check">✓</span>
                  <span>Missing skills detection</span>
                </li>
                <li className="feature-item-available">
                  <span className="feature-icon check">✓</span>
                  <span>Skill gap analysis</span>
                </li>
                <li className="feature-item-available">
                  <span className="feature-icon check">✓</span>
                  <span>Basic recommendations</span>
                </li>
                <li className="feature-item-available">
                  <span className="feature-icon check">✓</span>
                  <strong>3 analyses / calendar month</strong>
                </li>
                <li className="feature-item-available">
                  <span className="feature-icon check">✓</span>
                  <span>Latest 3 analysis history records</span>
                </li>
                <li className="feature-item-unavailable">
                  <span className="feature-icon cross">✕</span>
                  <span>Detailed PDF report</span>
                </li>
                <li className="feature-item-unavailable">
                  <span className="feature-icon cross">✕</span>
                  <span>Unlimited analysis</span>
                </li>
              </ul>
            </div>

            <div className="pricing-card-footer">
              {isCurrentPlanFree ? (
                <button
                  type="button"
                  className="btn btn-outline btn-block"
                  disabled
                  id="free-current-plan-btn"
                >
                  ✓ Current Plan
                </button>
              ) : (
                <Link to="/dashboard" className="btn btn-outline btn-block">
                  Go to Dashboard
                </Link>
              )}
            </div>
          </div>

          {/* Card 2: PREMIUM PLAN */}
          <div
            className={`pricing-card pricing-card-featured ${isCurrentPlanPremium ? 'pricing-card-current' : ''}`}
            id="pricing-card-premium"
          >
            <div className="pricing-badge-popular">
              👑 RECOMMENDED
            </div>

            {isCurrentPlanPremium && (
              <div className="pricing-status-ribbon ribbon-current" id="premium-plan-status-ribbon">
                Current Plan
              </div>
            )}

            <div className="pricing-card-header">
              <h3 className="pricing-plan-name text-gradient">PREMIUM</h3>
              <p className="pricing-plan-tagline">
                Uncapped power and deep insights for ambitious careers.
              </p>
              <div className="pricing-price-box">
                <span className="pricing-currency">₹</span>
                <span className="pricing-amount">199</span>
                <span className="pricing-duration">/ month</span>
              </div>
            </div>

            <div className="pricing-card-body">
              <div className="pricing-section-title">Everything in Free, plus:</div>
              <ul className="pricing-feature-list">
                <li className="feature-item-available highlight">
                  <span className="feature-icon check-gold">✓</span>
                  <strong>Unlimited Resume-JD analysis</strong>
                </li>
                <li className="feature-item-available highlight">
                  <span className="feature-icon check-gold">✓</span>
                  <strong>Detailed downloadable PDF report</strong>
                </li>
                <li className="feature-item-available highlight">
                  <span className="feature-icon check-gold">✓</span>
                  <strong>Complete analysis history (Uncapped)</strong>
                </li>
                <li className="feature-item-available highlight">
                  <span className="feature-icon check-gold">✓</span>
                  <strong>Detailed analysis access & metrics</strong>
                </li>
              </ul>

              {/* Future Premium Features (Clearly marked Coming Soon) */}
              <div className="coming-soon-divider">
                <span>Coming Soon in Premium</span>
              </div>

              <ul className="pricing-feature-list coming-soon-list">
                <li className="feature-item-coming-soon">
                  <span className="feature-icon clock">⏳</span>
                  <div className="feature-text">
                    <span>AI Resume Improvement</span>
                    <span className="badge badge-warning badge-xs">Coming Soon</span>
                  </div>
                </li>
                <li className="feature-item-coming-soon">
                  <span className="feature-icon clock">⏳</span>
                  <div className="feature-text">
                    <span>Resume Tailoring</span>
                    <span className="badge badge-warning badge-xs">Coming Soon</span>
                  </div>
                </li>
                <li className="feature-item-coming-soon">
                  <span className="feature-icon clock">⏳</span>
                  <div className="feature-text">
                    <span>Cover Letter Generator</span>
                    <span className="badge badge-warning badge-xs">Coming Soon</span>
                  </div>
                </li>
                <li className="feature-item-coming-soon">
                  <span className="feature-icon clock">⏳</span>
                  <div className="feature-text">
                    <span>Interview Question Generator</span>
                    <span className="badge badge-warning badge-xs">Coming Soon</span>
                  </div>
                </li>
              </ul>
            </div>

            <div className="pricing-card-footer">
              {isCurrentPlanPremium ? (
                <div style={{ textAlign: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-success btn-block"
                    disabled
                    id="premium-current-plan-btn"
                  >
                    👑 Current Plan (Active)
                  </button>
                  {subscription?.endDate && (
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                      Active until: {formatDate(subscription.endDate)}
                    </p>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleUpgradeToPremium}
                  className="btn btn-primary btn-block btn-lg"
                  id="upgrade-to-premium-btn"
                  disabled={processingPayment || verifyingPayment}
                >
                  {processingPayment ? (
                    <span>⏳ Initializing Razorpay...</span>
                  ) : verifyingPayment ? (
                    <span>🔐 Verifying Payment...</span>
                  ) : (
                    <span>👑 Upgrade to Premium</span>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Payment Error Alert */}
      {paymentError && (
        <div className="alert alert-danger" style={{ maxWidth: '800px', margin: '1.5rem auto', textAlign: 'center' }}>
          <span>{paymentError}</span>
          <button
            onClick={() => setPaymentError('')}
            className="btn btn-ghost btn-sm"
            style={{ marginLeft: '1rem' }}
          >
            ✕ Dismiss
          </button>
        </div>
      )}

      {/* 3. FAQ / Plan Clarification Section */}
      <div className="pricing-faq-section">
        <h2 className="pricing-faq-title">Frequently Asked Questions</h2>
        <div className="faq-grid">
          <div className="faq-item">
            <h4>What does the 3 analyses/month Free limit mean?</h4>
            <p>
              Free accounts can perform up to 3 resume–job description matching analyses per calendar month. Quota resets on the 1st of every month.
            </p>
          </div>
          <div className="faq-item">
            <h4>Can I download PDF reports on the Free plan?</h4>
            <p>
              PDF report exports are exclusive to Premium subscribers. Free users can review their alignment metrics and skill gaps directly on the dashboard.
            </p>
          </div>
          <div className="faq-item">
            <h4>How do I upgrade to Premium?</h4>
            <p>
              Secure payment integration is coming in the next release step (Phase 5). When launched, you'll be able to upgrade instantly with Razorpay.
            </p>
          </div>
          <div className="faq-item">
            <h4>Are future AI features included with Premium?</h4>
            <p>
              Yes! When our AI Resume Improvement, Tailoring, Cover Letter, and Interview Question generator tools launch, they will be bundled directly into your Premium subscription.
            </p>
          </div>
        </div>
      </div>

      {/* 4. Upgrade Information / Environment Setup Modal */}
      {showUpgradeModal && (
        <div className="modal-backdrop" id="upgrade-placeholder-modal" onClick={() => setShowUpgradeModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.5rem' }}>👑</span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700' }}>Upgrade to Premium</h3>
              </div>
              <button
                type="button"
                className="close-btn"
                onClick={() => setShowUpgradeModal(false)}
                id="close-upgrade-modal-btn"
              >
                ✕
              </button>
            </div>

            <div className="modal-body" style={{ padding: '1.5rem 0' }}>
              <div className="alert alert-info" style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, color: 'var(--primary)' }}>
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                  </svg>
                  <div>
                    <strong>Payment Integration Notice</strong>
                    <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem' }}>
                      Payment integration will be available in the next step.
                    </p>
                  </div>
                </div>
              </div>

              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5' }}>
                Thank you for your interest in <strong>Premium (₹199/month)</strong>!
              </p>
              <ul style={{ paddingLeft: '1.25rem', margin: '0.75rem 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                <li>Razorpay payment gateway integration is scheduled for <strong>Phase 5</strong>.</li>
                <li>No charges have been made to your account.</li>
                <li>Your current Free quota remains active and available.</li>
                <li>To activate Razorpay Test Mode checkout, configure <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> in your environment variables.</li>
              </ul>
            </div>

            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="btn btn-primary"
                id="ack-upgrade-modal-btn"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Payment Success Modal (Phase 5) */}
      {showSuccessModal && (
        <div className="modal-backdrop" id="payment-success-modal" onClick={() => setShowSuccessModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <div className="payment-success-card">
              <div className="payment-success-icon">👑</div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: '800', margin: '0 0 0.5rem 0', color: 'var(--text-primary)' }}>
                Payment Verified &amp; Upgraded!
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0 auto', maxWidth: '380px' }}>
                Congratulations! Your account has been upgraded to <strong>PREMIUM</strong> with instant access to all features.
              </p>

              {paymentSuccessDetails && (
                <div className="payment-summary-box">
                  <div className="payment-summary-row">
                    <span>Payment ID:</span>
                    <strong style={{ fontFamily: 'monospace' }}>{paymentSuccessDetails.paymentId}</strong>
                  </div>
                  <div className="payment-summary-row">
                    <span>Order ID:</span>
                    <strong style={{ fontFamily: 'monospace' }}>{paymentSuccessDetails.orderId}</strong>
                  </div>
                  <div className="payment-summary-row">
                    <span>Plan:</span>
                    <span className="badge badge-primary">👑 PREMIUM (Active)</span>
                  </div>
                  <div className="payment-summary-row">
                    <span>Duration:</span>
                    <span>1 Month Access</span>
                  </div>
                  <div className="payment-summary-row total">
                    <span>Amount Paid:</span>
                    <span style={{ color: 'var(--primary)', fontSize: '1.1rem' }}>₹199</span>
                  </div>
                </div>
              )}

              <div style={{ textAlign: 'left', background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)', margin: '1rem 0' }}>
                <div style={{ fontWeight: '600', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                  Your Unlocked Premium Privileges:
                </div>
                <div style={{ fontSize: '0.8rem', color: '#10b981', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <span>✓ Unlimited Resume-JD matching analyses</span>
                  <span>✓ Detailed PDF analysis report downloads</span>
                  <span>✓ Full uncapped historical records</span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowSuccessModal(false);
                    navigate('/dashboard');
                  }}
                  className="btn btn-primary"
                  id="go-to-dashboard-after-payment-btn"
                >
                  🚀 Go to Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setShowSuccessModal(false)}
                  className="btn btn-outline"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PricingPage;
