import api from './api';

/**
 * Job Description Service
 * Communicates with backend endpoints: /api/job-descriptions/*
 */
export const jobDescriptionService = {
  /**
   * Get all job descriptions for current user
   */
  getMyJobDescriptions: async () => {
    const response = await api.get('/job-descriptions');
    return response.data;
  },

  /**
   * Get job description by ID
   */
  getJobDescriptionById: async (id) => {
    const response = await api.get(`/job-descriptions/${id}`);
    return response.data;
  },

  /**
   * Create new job description via text
   * @param {Object} jdData - { jobTitle, company, description }
   */
  createJobDescription: async (jdData) => {
    const response = await api.post('/job-descriptions', jdData);
    return response.data;
  },

  /**
   * Delete job description by ID
   */
  deleteJobDescription: async (id) => {
    const response = await api.delete(`/job-descriptions/${id}`);
    return response.data;
  },
};

export default jobDescriptionService;
