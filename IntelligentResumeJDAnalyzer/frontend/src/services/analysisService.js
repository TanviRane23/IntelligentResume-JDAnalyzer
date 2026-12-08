import api from './api';

/**
 * Analysis Service
 * Communicates with backend endpoints: /api/analysis/*
 */
export const analysisService = {
  /**
   * Run matching analysis between a resume and a job description
   * @param {number|string} resumeId
   * @param {number|string} jobDescriptionId
   */
  analyzeResumeAgainstJob: async (resumeId, jobDescriptionId) => {
    const response = await api.post('/analysis', {
      resumeId: Number(resumeId),
      jobDescriptionId: Number(jobDescriptionId),
    });
    return response.data;
  },

  /**
   * Get all past analyses for current authenticated user
   */
  getMyAnalyses: async () => {
    const response = await api.get('/analysis');
    return response.data;
  },

  /**
   * Get specific analysis result by ID
   * @param {number|string} id
   */
  getAnalysisById: async (id) => {
    const response = await api.get(`/analysis/${id}`);
    return response.data;
  },

  /**
   * Get skill gap breakdown for an analysis
   * @param {number|string} analysisId
   */
  getSkillGaps: async (analysisId) => {
    const response = await api.get(`/analysis/${analysisId}/skill-gaps`);
    return response.data;
  },

  /**
   * Get AI recommendations for an analysis
   * @param {number|string} analysisId
   */
  getRecommendations: async (analysisId) => {
    const response = await api.get(`/analysis/${analysisId}/recommendations`);
    return response.data;
  },

  /**
   * Delete an analysis result by ID
   * @param {number|string} id
   */
  deleteAnalysis: async (id) => {
    const response = await api.delete(`/analysis/${id}`);
    return response.data;
  },

  /**
   * Download comprehensive PDF analysis report (Phase 21)
   * @param {number|string} id
   */
  downloadPdfReport: async (id) => {
    const response = await api.get(`/analysis/${id}/pdf`, {
      responseType: 'blob',
    });
    return response.data;
  },

  /**
   * Helper to trigger client-side download of a PDF Blob
   * @param {Blob|ArrayBuffer} blobData
   * @param {string} filename
   */
  triggerBlobDownload: (blobData, filename = 'Analysis_Report.pdf') => {
    const blob = blobData instanceof Blob ? blobData : new Blob([blobData], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export default analysisService;

