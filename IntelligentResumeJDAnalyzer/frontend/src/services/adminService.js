import api from './api';

export const adminService = {
  /**
   * Fetch aggregate platform and system statistics
   */
  getStats: async () => {
    const res = await api.get('/admin/stats');
    return res.data;
  },

  /**
   * Fetch all registered users for administration overview
   */
  getUsers: async () => {
    const res = await api.get('/admin/users');
    return res.data;
  },

  /**
   * Fetch specific user details
   */
  getUserById: async (id) => {
    const res = await api.get(`/admin/users/${id}`);
    return res.data;
  },

  /**
   * Update user account status (ACTIVE, INACTIVE, SUSPENDED)
   */
  updateUserStatus: async (id, status) => {
    const res = await api.patch(`/admin/users/${id}/status`, { status });
    return res.data;
  },

  /**
   * Fetch complete skill catalog for management
   */
  getSkills: async () => {
    const res = await api.get('/admin/skills');
    return res.data;
  },

  /**
   * Add a new skill to the platform catalog
   */
  createSkill: async (skillData) => {
    const res = await api.post('/admin/skills', skillData);
    return res.data;
  },

  /**
   * Update skill name, category, or status
   */
  updateSkill: async (id, skillData) => {
    const res = await api.put(`/admin/skills/${id}`, skillData);
    return res.data;
  },

  /**
   * Delete or deactivate a skill
   */
  deleteSkill: async (id) => {
    const res = await api.delete(`/admin/skills/${id}`);
    return res.data;
  },
};

export default adminService;
