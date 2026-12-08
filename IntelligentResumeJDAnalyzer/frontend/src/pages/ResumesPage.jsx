import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import resumeService from '../services/resumeService';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_EXTENSIONS = ['.pdf', '.docx'];

const ResumesPage = () => {
  const navigate = useNavigate();

  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Selected Resume for analysis state
  const [selectedResumeId, setSelectedResumeId] = useState(() => {
    return localStorage.getItem('selectedResumeId') || null;
  });

  // Modal / text viewing state
  const [viewingText, setViewingText] = useState(null);
  const [viewingTitle, setViewingTitle] = useState('');
  const [parsingId, setParsingId] = useState(null);

  // Delete modal state
  const [resumeToDelete, setResumeToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef(null);

  const fetchResumes = async () => {
    try {
      setLoading(true);
      const res = await resumeService.getMyResumes();
      if (res && res.success) {
        setResumes(res.data || []);
      }
    } catch (err) {
      setErrorMessage(err.customMessage || 'Failed to load resumes.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectResume = (resume, showNotification = true) => {
    try {
      localStorage.setItem('selectedResume', JSON.stringify(resume));
      localStorage.setItem('selectedResumeId', String(resume.id));
      setSelectedResumeId(String(resume.id));

      if (showNotification) {
        setSuccessMessage(
          `Selected "${resume.fileName}" for analysis! You can now analyze it against job descriptions.`
        );
      }
    } catch (e) {
      console.error('Error saving selected resume to localStorage', e);
    }
  };

  const confirmDeleteResume = async () => {
    if (!resumeToDelete) return;

    try {
      setDeleting(true);
      setErrorMessage('');

      const res = await resumeService.deleteResume(resumeToDelete.id);
      if (res && res.success) {
        setSuccessMessage(`Resume "${resumeToDelete.fileName}" was deleted successfully.`);

        // Clear selection if deleted resume was active
        if (selectedResumeId === String(resumeToDelete.id)) {
          localStorage.removeItem('selectedResumeId');
          localStorage.removeItem('selectedResume');
          setSelectedResumeId(null);
        }

        setResumeToDelete(null);
        fetchResumes();
      } else {
        setErrorMessage(res?.message || 'Failed to delete resume.');
      }
    } catch (err) {
      setErrorMessage(err.customMessage || 'Failed to delete resume. You may only delete your own files.');
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  // Validation function
  const validateFile = (file) => {
    if (!file) {
      return 'Please select a file to upload.';
    }

    if (file.size === 0) {
      return 'Selected file is empty. Please select a valid document.';
    }

    const fileName = file.name || '';
    const lastDotIndex = fileName.lastIndexOf('.');
    if (lastDotIndex === -1) {
      return 'Invalid file type. Only PDF and DOCX files are allowed.';
    }

    const ext = fileName.substring(lastDotIndex).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return 'Invalid file type. Only PDF and DOCX files are supported.';
    }

    if (file.size > MAX_FILE_SIZE) {
      return 'File size exceeds maximum allowed limit of 10MB.';
    }

    return null;
  };

  const handleFileSelection = (file) => {
    setErrorMessage('');
    setSuccessMessage('');
    setUploadProgress(0);

    const error = validateFile(file);
    if (error) {
      setErrorMessage(error);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setSelectedFile(file);
  };

  const onInputChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      handleFileSelection(file);
    }
  };

  const onDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const onDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const onDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      handleFileSelection(file);
    }
  };

  const handleClearFile = (e) => {
    e.stopPropagation();
    setSelectedFile(null);
    setUploadProgress(0);
    setErrorMessage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUpload = async (e) => {
  e.preventDefault();

  if (!selectedFile) {
    setErrorMessage('Please select a PDF or DOCX file to upload.');
    return;
  }

  const validationErr = validateFile(selectedFile);

  if (validationErr) {
    setErrorMessage(validationErr);
    return;
  }

  try {
    setUploading(true);
    setUploadProgress(0);
    setErrorMessage('');
    setSuccessMessage('');

    // STEP 1: Upload resume
    const uploadRes = await resumeService.uploadResume(
      selectedFile,
      (progress) => {
        setUploadProgress(progress);
      }
    );

    if (!uploadRes || !uploadRes.success || !uploadRes.data?.id) {
      setErrorMessage(uploadRes?.message || 'Resume upload failed.');
      return;
    }

    const uploadedResume = uploadRes.data;
    const resumeId = uploadedResume.id;
    const fileName = uploadedResume.fileName || selectedFile.name;

    setUploadProgress(100);

    // STEP 2: Automatically parse the newly uploaded resume
    const parseRes = await resumeService.parseResume(resumeId);

    if (!parseRes || !parseRes.success) {
      setErrorMessage(
        parseRes?.message ||
          `Resume "${fileName}" was uploaded, but parsing failed.`
      );

      await fetchResumes();
      return;
    }

    // STEP 3: Select the processed resume for analysis
    const processedResume = parseRes.data || uploadedResume;

    handleSelectResume(processedResume, false);

    // STEP 4: Show success
    setSuccessMessage(
      `Resume "${fileName}" uploaded and parsed successfully! It is ready for analysis.`
    );

    // STEP 5: Clear file input
    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    // STEP 6: Refresh resume list
    await fetchResumes();

  } catch (err) {
    console.error('Resume upload/parse error:', err);

    setErrorMessage(
      err.customMessage ||
        'Failed to upload or parse resume. Please try again.'
    );
  } finally {
    setUploading(false);
  }
};

    

  const handleParse = async (id, fileName) => {
    try {
      setParsingId(id);
      setErrorMessage('');
      setSuccessMessage('');

      const res = await resumeService.parseResume(id);
      if (res && res.success) {
        setSuccessMessage(`Resume "${fileName}" parsed successfully!`);
        fetchResumes();
      } else {
        setErrorMessage(res.message || 'Parsing failed.');
      }
    } catch (err) {
      setErrorMessage(err.customMessage || 'Failed to parse resume text.');
    } finally {
      setParsingId(null);
    }
  };

  const handleViewText = async (id, fileName) => {
    try {
      setErrorMessage('');
      const res = await resumeService.getParsedText(id);
      if (res && res.success) {
        setViewingTitle(fileName);
        setViewingText(res.data);
      } else {
        setErrorMessage(res.message || 'Could not retrieve text.');
      }
    } catch (err) {
      setErrorMessage(err.customMessage || 'Failed to load parsed text.');
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const renderStatusBadge = (status) => {
    const norm = (status || 'UPLOADED').toUpperCase();
    switch (norm) {
      case 'UPLOADED':
        return <span className="status-badge status-uploaded" id="status-badge-uploaded">UPLOADED</span>;
      case 'PROCESSING':
        return <span className="status-badge status-processing" id="status-badge-processing">PROCESSING</span>;
      case 'PROCESSED':
        return <span className="status-badge status-processed" id="status-badge-processed">PROCESSED</span>;
      case 'FAILED':
        return <span className="status-badge status-failed" id="status-badge-failed">FAILED</span>;
      default:
        return <span className="status-badge">{norm}</span>;
    }
  };

  return (
    <div className="dashboard-container" id="resumes-page-container">
      {/* Page Header */}
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Resume Management</h1>
          <p className="dashboard-subtitle">
            Upload your resumes in PDF or DOCX format for intelligent text extraction and job matching
          </p>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="alert alert-success" id="resume-success-alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span>{successMessage}</span>
            {selectedResumeId && (
              <button
                onClick={() => navigate('/dashboard')}
                className="btn btn-primary btn-sm"
                id="go-to-dashboard-btn"
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}
              >
                Go to Analysis Dashboard →
              </button>
            )}
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-error" id="resume-error-alert" style={{ marginBottom: '1.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 1. Upload Card with Drag & Drop */}
      <div className="dashboard-card" style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Upload New Resume</h2>

        <form onSubmit={handleUpload}>
          <div
            className={`dropzone-area ${isDragOver ? 'is-dragover' : ''}`}
            id="resume-dropzone"
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
          >
            <input
              type="file"
              id="resume-file-input"
              ref={fileInputRef}
              onChange={onInputChange}
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              style={{ display: 'none' }}
            />

            <div className="dropzone-content">
              <div className="dropzone-icon-circle">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="17 8 12 3 7 8"></polyline>
                  <line x1="12" y1="3" x2="12" y2="15"></line>
                </svg>
              </div>
              <div className="dropzone-main-text">
                Drag and drop your resume here, or <span className="dropzone-link">browse files</span>
              </div>
              <div className="dropzone-sub-text">
                Supported file formats: <strong>PDF</strong> and <strong>DOCX</strong> (Max file size: 10MB)
              </div>
            </div>
          </div>

          {/* Selected File Details Box */}
          {selectedFile && (
            <div className="selected-file-preview" id="selected-file-preview">
              <div className="selected-file-info">
                <div className="file-type-badge-icon">
                  {selectedFile.name.endsWith('.pdf') ? 'PDF' : 'DOC'}
                </div>
                <div className="selected-file-meta">
                  <span className="selected-file-name">{selectedFile.name}</span>
                  <span className="selected-file-size">{formatFileSize(selectedFile.size)}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearFile}
                className="clear-file-btn"
                title="Remove file"
                id="clear-file-btn"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          )}

          {/* Upload Progress Bar */}
          {uploading && (
            <div className="upload-progress-container" id="upload-progress-container">
              <div className="upload-progress-bar-track">
                <div
                  className="upload-progress-bar-fill"
                  id="upload-progress-bar-fill"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
              <div className="upload-progress-label">
                <span>Uploading document...</span>
                <span>{uploadProgress}%</span>
              </div>
            </div>
          )}

          {/* Submit Action */}
          <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              className="btn btn-primary"
              id="upload-resume-btn"
              disabled={!selectedFile || uploading}
            >
              {uploading ? (
                <>
                  <div className="spinner-sm" style={{ marginRight: '0.5rem' }}></div>
                  Uploading ({uploadProgress}%)...
                </>
              ) : (
                'Upload Resume'
              )}
            </button>
          </div>
        </form>
      </div>

      {/* 2. Uploaded Resumes List Card */}
      <div className="dashboard-card" id="resumes-list-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.25rem' }}>Uploaded Resumes</h2>
          <button onClick={fetchResumes} className="btn btn-ghost btn-sm" id="refresh-resumes-btn">
            Refresh List
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '2.5rem' }}>
            <div className="spinner"></div>
            <p style={{ marginTop: '0.75rem', color: 'var(--text-muted)' }}>Loading uploaded resumes...</p>
          </div>
        ) : resumes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'var(--primary-light)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem auto',
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
              </svg>
            </div>
            <h3 style={{ fontSize: '1.125rem', marginBottom: '0.5rem' }}>No resumes uploaded yet</h3>
            <p style={{ color: 'var(--text-secondary)' }}>
              Use the upload area above to submit your first PDF or DOCX resume.
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table" id="resumes-table">
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Format</th>
                  <th>Status</th>
                  <th>Uploaded Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {resumes.map((res) => {
                  const isSelected = selectedResumeId === String(res.id);
                  return (
                    <tr key={res.id} className={isSelected ? 'selected-row' : ''} id={`resume-row-${res.id}`}>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <div className="file-cell" style={{ margin: 0 }}>
                              <span className="file-icon">📄</span>
                              <span style={{ fontWeight: '500' }}>{res.fileName}</span>
                            </div>
                            {isSelected && (
                              <span className="badge badge-selected" id={`badge-selected-${res.id}`}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                  <polyline points="20 6 9 17 4 12"></polyline>
                                </svg>
                                Selected for Analysis
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-user">{res.fileType}</span>
                      </td>
                      <td>{renderStatusBadge(res.status)}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                        {res.uploadedAt ? new Date(res.uploadedAt).toLocaleString() : '—'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center' }}>
                          {/* Select for Analysis button */}
                          <button
                            onClick={() => handleSelectResume(res)}
                            className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                            id={`select-resume-btn-${res.id}`}
                            title="Select this resume for matching analysis"
                          >
                            {isSelected ? 'Selected' : 'Select Resume'}
                          </button>

                          {res.status === 'UPLOADED' && (
                            <button
                              onClick={() => handleParse(res.id, res.fileName)}
                              disabled={parsingId === res.id}
                              className="btn btn-outline btn-sm"
                              id={`parse-resume-btn-${res.id}`}
                              title="Extract plain text"
                            >
                              {parsingId === res.id ? 'Parsing...' : 'Parse Text'}
                            </button>
                          )}
                          {res.status === 'PROCESSED' && (
                            <button
                              onClick={() => handleViewText(res.id, res.fileName)}
                              className="btn btn-ghost btn-sm"
                              id={`view-text-btn-${res.id}`}
                              title="View Extracted Text"
                            >
                              View Text
                            </button>
                          )}
                          <button
                            onClick={() => resumeService.downloadResume(res.id, res.fileName)}
                            className="btn btn-ghost btn-sm"
                            id={`download-resume-btn-${res.id}`}
                            title="Download Physical Document"
                          >
                            Download
                          </button>

                          {/* Delete Resume button */}
                          <button
                            onClick={() => setResumeToDelete(res)}
                            className="btn-outline-danger btn btn-sm"
                            id={`delete-resume-btn-${res.id}`}
                            title="Delete this resume"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Extracted Text Modal Preview */}
      {viewingText !== null && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1.5rem',
          }}
        >
          <div
            className="dashboard-card"
            style={{
              maxWidth: '750px',
              width: '100%',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.125rem' }}>Extracted Text: {viewingTitle}</h3>
              <button
                onClick={() => setViewingText(null)}
                className="clear-file-btn"
                style={{ fontSize: '1.25rem' }}
              >
                ✕
              </button>
            </div>
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                backgroundColor: 'var(--bg-subtle)',
                padding: '1rem',
                borderRadius: 'var(--radius-sm)',
                fontFamily: 'monospace',
                fontSize: '0.875rem',
                whiteSpace: 'pre-wrap',
                border: '1px solid var(--border-color)',
              }}
            >
              {viewingText}
            </div>
            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={() => setViewingText(null)} className="btn btn-primary btn-sm">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {resumeToDelete && (
        <div className="modal-overlay" onClick={() => !deleting && setResumeToDelete(null)}>
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '460px' }}
            id="delete-resume-modal"
          >
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', color: '#991b1b', fontWeight: '600' }}>Confirm Resume Deletion</h3>
              <button
                type="button"
                className="clear-file-btn"
                onClick={() => !deleting && setResumeToDelete(null)}
                disabled={deleting}
                style={{ fontSize: '1.25rem' }}
              >
                ✕
              </button>
            </div>
            <div className="modal-body" style={{ padding: '1rem 0' }}>
              <p style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                Are you sure you want to permanently delete this resume?
              </p>
              <div style={{ background: 'var(--bg-subtle)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '0.75rem' }}>
                <strong>📄 {resumeToDelete.fileName}</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  Format: {resumeToDelete.fileType} • Status: {resumeToDelete.status}
                </div>
              </div>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                This will permanently remove the physical file, extracted skills, parsed text, and any linked analysis results. This action cannot be undone.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setResumeToDelete(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                id="confirm-delete-resume-btn"
                onClick={confirmDeleteResume}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Resume'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResumesPage;
