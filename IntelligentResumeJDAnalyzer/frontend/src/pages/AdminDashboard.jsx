import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import adminService from '../services/adminService';

const AdminDashboard = () => {
  const { user } = useAuth();

  // Active Tab
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'skills' | 'stats'

  // Data States
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);

  // Notifications
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Skill Management Modal States
  const [showSkillModal, setShowSkillModal] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [skillFormData, setSkillFormData] = useState({ name: '', category: '', status: 'ACTIVE' });
  const [skillSubmitting, setSkillSubmitting] = useState(false);
  const [skillSearch, setSkillSearch] = useState('');
  const [skillCategoryFilter, setSkillCategoryFilter] = useState('ALL');

  // User Management Filters & Actions
  const [userSearch, setUserSearch] = useState('');
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      const [statsRes, usersRes, skillsRes] = await Promise.allSettled([
        adminService.getStats(),
        adminService.getUsers(),
        adminService.getSkills(),
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value?.success) {
        setStats(statsRes.value.data);
      }
      if (usersRes.status === 'fulfilled' && usersRes.value?.success) {
        setUsers(usersRes.value.data || []);
      }
      if (skillsRes.status === 'fulfilled' && skillsRes.value?.success) {
        setSkills(skillsRes.value.data || []);
      }
    } catch (err) {
      setErrorMessage(err.customMessage || 'Failed to load administrator data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Account Status Update Handler
  const handleStatusChange = async (userId, newStatus) => {
    try {
      setStatusUpdatingId(userId);
      setErrorMessage('');
      setSuccessMessage('');

      const res = await adminService.updateUserStatus(userId, newStatus);
      if (res && res.success) {
        setSuccessMessage(`User status successfully changed to ${newStatus}.`);
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, status: newStatus } : u))
        );
        // Refresh stats
        const freshStats = await adminService.getStats();
        if (freshStats?.success) setStats(freshStats.data);
      } else {
        setErrorMessage(res?.message || 'Could not update user status.');
      }
    } catch (err) {
      setErrorMessage(err.customMessage || err.message || 'Failed to update account status.');
    } finally {
      setStatusUpdatingId(null);
    }
  };

  // Skill Create / Update Handlers
  const openCreateSkillModal = () => {
    setEditingSkill(null);
    setSkillFormData({ name: '', category: 'General', status: 'ACTIVE' });
    setShowSkillModal(true);
    setErrorMessage('');
  };

  const openEditSkillModal = (skill) => {
    setEditingSkill(skill);
    setSkillFormData({
      name: skill.name,
      category: skill.category,
      status: skill.status || 'ACTIVE',
    });
    setShowSkillModal(true);
    setErrorMessage('');
  };

  const handleSaveSkill = async (e) => {
    e.preventDefault();
    if (!skillFormData.name.trim()) {
      setErrorMessage('Skill name is required.');
      return;
    }
    if (!skillFormData.category.trim()) {
      setErrorMessage('Category is required.');
      return;
    }

    try {
      setSkillSubmitting(true);
      setErrorMessage('');
      setSuccessMessage('');

      if (editingSkill) {
        const res = await adminService.updateSkill(editingSkill.id, skillFormData);
        if (res && res.success) {
          setSuccessMessage(`Skill "${skillFormData.name}" updated successfully.`);
          setShowSkillModal(false);
          const skillsRes = await adminService.getSkills();
          if (skillsRes.success) setSkills(skillsRes.data);
        } else {
          setErrorMessage(res?.message || 'Failed to update skill.');
        }
      } else {
        const res = await adminService.createSkill(skillFormData);
        if (res && res.success) {
          setSuccessMessage(`Skill "${skillFormData.name}" created successfully.`);
          setShowSkillModal(false);
          const skillsRes = await adminService.getSkills();
          if (skillsRes.success) setSkills(skillsRes.data);
          const freshStats = await adminService.getStats();
          if (freshStats?.success) setStats(freshStats.data);
        } else {
          setErrorMessage(res?.message || 'Failed to create skill.');
        }
      }
    } catch (err) {
      setErrorMessage(err.customMessage || err.message || 'Error saving skill.');
    } finally {
      setSkillSubmitting(false);
    }
  };

  const handleDeleteSkill = async (skillId, skillName) => {
    if (!window.confirm(`Are you sure you want to delete or deactivate skill "${skillName}"?`)) {
      return;
    }

    try {
      setErrorMessage('');
      setSuccessMessage('');
      const res = await adminService.deleteSkill(skillId);
      if (res && res.success) {
        setSuccessMessage(`Skill "${skillName}" removed or set to inactive.`);
        const skillsRes = await adminService.getSkills();
        if (skillsRes.success) setSkills(skillsRes.data);
      } else {
        setErrorMessage(res?.message || 'Failed to delete skill.');
      }
    } catch (err) {
      setErrorMessage(err.customMessage || 'Error removing skill.');
    }
  };

  // Filtered Lists
  const filteredUsers = users.filter((u) => {
    const q = userSearch.toLowerCase();
    return (
      (u.fullName && u.fullName.toLowerCase().includes(q)) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.phone && u.phone.toLowerCase().includes(q))
    );
  });

  const uniqueCategories = ['ALL', ...new Set(skills.map((s) => s.category).filter(Boolean))];

  const filteredSkills = skills.filter((s) => {
    const matchesSearch = s.name.toLowerCase().includes(skillSearch.toLowerCase());
    const matchesCategory = skillCategoryFilter === 'ALL' || s.category === skillCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="dashboard-container" id="admin-dashboard-container">
      {/* Header Banner */}
      <div className="dashboard-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <span className="badge badge-admin" id="admin-badge">Administrator Portal</span>
            <span className="badge badge-success">Backend Operational</span>
          </div>
          <h1 className="dashboard-title">System Administration & Oversight</h1>
          <p className="dashboard-subtitle">
            Manage user accounts, regulate skill taxonomy, and monitor live system-wide analytics.
          </p>
        </div>
        <div className="dashboard-actions">
          <button onClick={fetchAllData} className="btn btn-outline btn-sm" id="admin-refresh-btn">
            Refresh Data
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="alert alert-success" id="admin-success-alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-error" id="admin-error-alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 1. Live System Statistics Grid */}
      <div className="stats-grid" id="admin-stats-grid" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-icon-wrapper bg-blue-soft">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-number" id="stat-total-users">{loading ? '...' : stats?.totalUsers ?? users.length}</span>
            <span className="stat-label">Total Users ({stats?.activeUsers ?? 0} Active)</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper bg-indigo-soft">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-number" id="stat-total-skills">{loading ? '...' : stats?.totalSkills ?? skills.length}</span>
            <span className="stat-label">Catalog Skills</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper bg-purple-soft">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-number" id="stat-total-jds">{loading ? '...' : stats?.totalJobDescriptions ?? 0}</span>
            <span className="stat-label">Job Postings</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper bg-emerald-soft">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
            </svg>
          </div>
          <div className="stat-info">
            <span className="stat-number" id="stat-total-analyses">{loading ? '...' : stats?.totalAnalyses ?? 0}</span>
            <span className="stat-label">Analyses Run ({stats?.averageMatchScore ? `${stats.averageMatchScore}% avg` : 'N/A'})</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '0.75rem', borderBottom: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
        <button
          onClick={() => setActiveTab('users')}
          className={`btn ${activeTab === 'users' ? 'btn-primary' : 'btn-ghost'}`}
          id="tab-users-btn"
          style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}
        >
          User Overview & Status ({users.length})
        </button>
        <button
          onClick={() => setActiveTab('skills')}
          className={`btn ${activeTab === 'skills' ? 'btn-primary' : 'btn-ghost'}`}
          id="tab-skills-btn"
          style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}
        >
          Skill Taxonomy ({skills.length})
        </button>
        <button
          onClick={() => setActiveTab('stats')}
          className={`btn ${activeTab === 'stats' ? 'btn-primary' : 'btn-ghost'}`}
          id="tab-stats-btn"
          style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}
        >
          System Health & Roles
        </button>
      </div>

      {/* TAB 1: USER OVERVIEW & STATUS MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="dashboard-card" id="user-management-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem' }}>User Overview & Status Management</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                View all registered accounts and regulate system access privileges
              </p>
            </div>
            <div style={{ minWidth: '280px' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Search users by name, email, phone..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                id="search-users-input"
              />
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <div className="spinner"></div>
              <p style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>Loading user overview...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
              No users found matching your search.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table" id="admin-users-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Contact & Location</th>
                    <th>Assigned Roles</th>
                    <th>Account Status</th>
                    <th>Registered</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const isSelf = u.id === user?.id;
                    const isSuspended = u.status === 'SUSPENDED';
                    const isInactive = u.status === 'INACTIVE';

                    return (
                      <tr key={u.id} id={`user-row-${u.id}`}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: '600' }}>{u.fullName || 'Unnamed'}</span>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{u.email}</span>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontSize: '0.85rem' }}>
                            <div>{u.phone || 'No phone'}</div>
                            <div style={{ color: 'var(--text-muted)' }}>{u.location || 'Location not set'}</div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                            {u.roles?.map((r, idx) => (
                              <span
                                key={idx}
                                className={
                                  r === 'ADMIN'
                                    ? 'badge badge-admin'
                                    : r === 'RECRUITER'
                                    ? 'badge badge-recruiter'
                                    : 'badge badge-user'
                                }
                              >
                                {r}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <span
                            className={
                              u.status === 'ACTIVE'
                                ? 'status-badge status-processed'
                                : u.status === 'SUSPENDED'
                                ? 'status-badge status-failed'
                                : 'status-badge status-uploaded'
                            }
                            id={`user-status-badge-${u.id}`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {isSelf ? (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Current User</span>
                          ) : (
                            <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                              {u.status !== 'ACTIVE' && (
                                <button
                                  onClick={() => handleStatusChange(u.id, 'ACTIVE')}
                                  disabled={statusUpdatingId === u.id}
                                  className="btn btn-outline btn-sm"
                                  id={`btn-activate-user-${u.id}`}
                                  title="Activate Account"
                                  style={{ color: '#059669', borderColor: '#a7f3d0' }}
                                >
                                  Activate
                                </button>
                              )}
                              {u.status === 'ACTIVE' && (
                                <button
                                  onClick={() => handleStatusChange(u.id, 'INACTIVE')}
                                  disabled={statusUpdatingId === u.id}
                                  className="btn btn-outline btn-sm"
                                  id={`btn-deactivate-user-${u.id}`}
                                  title="Deactivate Account"
                                >
                                  Deactivate
                                </button>
                              )}
                              {u.status !== 'SUSPENDED' && (
                                <button
                                  onClick={() => handleStatusChange(u.id, 'SUSPENDED')}
                                  disabled={statusUpdatingId === u.id}
                                  className="btn-outline-danger btn btn-sm"
                                  id={`btn-suspend-user-${u.id}`}
                                  title="Suspend Account"
                                >
                                  Suspend
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SKILL MANAGEMENT */}
      {activeTab === 'skills' && (
        <div className="dashboard-card" id="skill-management-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem' }}>Platform Skill Catalog</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Maintain master skill taxonomy used for NLP resume extraction and JD gap matching
              </p>
            </div>
            <button onClick={openCreateSkillModal} className="btn btn-primary btn-sm" id="btn-create-skill">
              + Add New Skill
            </button>
          </div>

          {/* Filter Bar */}
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '220px' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Search skill name..."
                value={skillSearch}
                onChange={(e) => setSkillSearch(e.target.value)}
                id="search-skills-input"
              />
            </div>
            <div style={{ width: '200px' }}>
              <select
                className="form-control"
                value={skillCategoryFilter}
                onChange={(e) => setSkillCategoryFilter(e.target.value)}
                id="filter-skill-category"
              >
                {uniqueCategories.map((c, i) => (
                  <option key={i} value={c}>
                    {c === 'ALL' ? 'All Categories' : c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <div className="spinner"></div>
              <p style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>Loading skill catalog...</p>
            </div>
          ) : filteredSkills.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
              No skills match the search criteria.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table" id="admin-skills-table">
                <thead>
                  <tr>
                    <th>Skill Name</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Last Updated</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSkills.map((s) => (
                    <tr key={s.id} id={`skill-row-${s.id}`}>
                      <td>
                        <span style={{ fontWeight: '600' }}>{s.name}</span>
                      </td>
                      <td>
                        <span className="badge badge-subtle">{s.category}</span>
                      </td>
                      <td>
                        <span
                          className={
                            s.status === 'ACTIVE'
                              ? 'status-badge status-processed'
                              : 'status-badge status-failed'
                          }
                          id={`skill-status-badge-${s.id}`}
                        >
                          {s.status || 'ACTIVE'}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {s.updatedAt ? new Date(s.updatedAt).toLocaleDateString() : '—'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => openEditSkillModal(s)}
                            className="btn btn-outline btn-sm"
                            id={`edit-skill-btn-${s.id}`}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteSkill(s.id, s.name)}
                            className="btn-outline-danger btn btn-sm"
                            id={`delete-skill-btn-${s.id}`}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SYSTEM HEALTH & STATISTICS */}
      {activeTab === 'stats' && (
        <div className="dashboard-card" id="system-stats-section">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>System Health & Overview</h2>

          <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            {/* Roles Breakdown */}
            <div style={{ background: 'var(--bg-subtle)', padding: '1.25rem', borderRadius: 'var(--radius-sm)' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>User Role Distribution</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {stats?.usersByRole &&
                  Object.entries(stats.usersByRole).map(([rName, rCount]) => (
                    <div key={rName} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className={rName === 'ADMIN' ? 'badge badge-admin' : rName === 'RECRUITER' ? 'badge badge-recruiter' : 'badge badge-user'}>
                        {rName}
                      </span>
                      <strong style={{ fontSize: '1.1rem' }}>{rCount}</strong>
                    </div>
                  ))}
              </div>
            </div>

            {/* Architecture Card */}
            <div style={{ background: 'var(--bg-subtle)', padding: '1.25rem', borderRadius: 'var(--radius-sm)' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>Backend Architecture Details</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Framework:</span>
                  <span>Spring Boot 3.3.4 (Java 17)</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Security Layer:</span>
                  <span>Stateless JWT & Role Hierarchy</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Database:</span>
                  <span>MySQL 8.0 with JPA/Hibernate</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Document Parsers:</span>
                  <span>Apache PDFBox & Apache POI</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Skill Modal (Create / Edit) */}
      {showSkillModal && (
        <div className="modal-overlay" onClick={() => !skillSubmitting && setShowSkillModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }} id="skill-modal">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', fontWeight: '600' }}>
                {editingSkill ? `Edit Skill: ${editingSkill.name}` : 'Add New Skill'}
              </h3>
              <button
                type="button"
                className="clear-file-btn"
                onClick={() => !skillSubmitting && setShowSkillModal(false)}
                disabled={skillSubmitting}
                style={{ fontSize: '1.25rem' }}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveSkill} id="skill-form">
              <div className="modal-body" style={{ padding: '1rem 0' }}>
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label htmlFor="skill-name-input" className="form-label">
                    Skill Name *
                  </label>
                  <input
                    type="text"
                    id="skill-name-input"
                    className="form-control"
                    placeholder="e.g. Kotlin, Docker, TensorFlow"
                    value={skillFormData.name}
                    onChange={(e) => setSkillFormData({ ...skillFormData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label htmlFor="skill-category-input" className="form-label">
                    Category *
                  </label>
                  <input
                    type="text"
                    id="skill-category-input"
                    className="form-control"
                    placeholder="e.g. Programming Language, DevOps, Cloud"
                    value={skillFormData.category}
                    onChange={(e) => setSkillFormData({ ...skillFormData, category: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="skill-status-input" className="form-label">
                    Status
                  </label>
                  <select
                    id="skill-status-input"
                    className="form-control"
                    value={skillFormData.status}
                    onChange={(e) => setSkillFormData({ ...skillFormData, status: e.target.value })}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowSkillModal(false)}
                  disabled={skillSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  id="submit-skill-btn"
                  disabled={skillSubmitting}
                >
                  {skillSubmitting ? 'Saving...' : editingSkill ? 'Update Skill' : 'Create Skill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
