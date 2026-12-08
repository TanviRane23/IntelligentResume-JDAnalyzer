import api from './api';

export const recruiterService = {
  /**
   * Fetch recruiter portal statistics
   */
  getStats: async () => {
    const res = await api.get('/recruiter/stats');
    return res.data;
  },

  /**
   * Fetch recruiter's managed job descriptions
   */
  getJobDescriptions: async () => {
    const res = await api.get('/recruiter/job-descriptions');
    return res.data;
  },

  /**
   * Fetch candidate analysis views within recruiter's authorized scope
   */
  getCandidates: async () => {
    const res = await api.get('/recruiter/candidates');
    return res.data;
  },

  /**
   * Fetch detailed candidate analysis match breakdown
   */
  getCandidateAnalysis: async (analysisId) => {
    const res = await api.get(`/recruiter/candidates/${analysisId}`);
    return res.data;
  },
};

export default recruiterService;
