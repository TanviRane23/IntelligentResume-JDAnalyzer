import api from './api';

/**
 * Service for Resume Upload & File Management (Phase 5)
 */
export const resumeService = {
  /**
   * Upload resume file (PDF or DOCX) for authenticated user
   * @param {File} file
   * @param {Function} [onUploadProgress]
   */
  uploadResume: async (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/resumes/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onUploadProgress(percentCompleted);
        }
      },
    });
    return response.data;
  },


  /**
   * Get all resumes belonging to currently authenticated user
   */
  getMyResumes: async () => {
    const response = await api.get('/resumes/my-resumes');
    return response.data;
  },

  /**
   * Get resume metadata by ID
   * @param {number|string} id
   */
  getResumeById: async (id) => {
    const response = await api.get(`/resumes/${id}`);
    return response.data;
  },

  /**
   * Download physical resume file
   * @param {number|string} id
   * @param {string} fileName
   */
  downloadResume: async (id, fileName) => {
    const response = await api.get(`/resumes/${id}/download`, {
      responseType: 'blob',
    });

    // Create a temporary link element to trigger browser download
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName || `resume_${id}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  /**
   * Parse resume text (Phase 6)

   * @param {number|string} id
   */
  parseResume: async (id) => {
    const response = await api.post(`/resumes/${id}/parse`);
    return response.data;
  },

  /**
   * Get extracted text for a resume (Phase 6)
   * @param {number|string} id
   */
  getParsedText: async (id) => {
    const response = await api.get(`/resumes/${id}/text`);
    return response.data;
  },

  /**
   * Delete resume by ID (Phase 19)
   * @param {number|string} id
   */
  deleteResume: async (id) => {
    const response = await api.delete(`/resumes/${id}`);
    return response.data;
  },
};

export default resumeService;

