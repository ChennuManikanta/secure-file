import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchUploadedFiles, deleteFile } from '../services/fileUploadService';

const getFileIcon = (fileType, fileName) => {
  if (!fileType) return '📄';
  if (fileType.startsWith('image/')) return '🖼️';
  if (fileType.startsWith('video/')) return '🎬';
  if (fileType.startsWith('audio/')) return '🎵';
  if (fileType.includes('pdf')) return '📕';
  if (fileType.includes('json') || fileName?.endsWith('.json')) return '📋';
  if (fileType.includes('xml') || fileType.includes('html')) return '🌐';
  if (fileType.includes('zip') || fileType.includes('rar') || fileType.includes('tar') || fileType.includes('gz')) return '📦';
  if (fileType.includes('text') || fileType.includes('javascript') || fileType.includes('css')) return '📝';
  if (fileType.includes('spreadsheet') || fileType.includes('excel') || fileName?.endsWith('.csv')) return '📊';
  if (fileType.includes('word') || fileType.includes('document')) return '📄';
  return '📄';
};

const formatFileSize = (bytes) => {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const FileList = ({ onViewFile, onRefreshNeeded }) => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadFiles = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUploadedFiles();
      setFiles(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFiles();
  }, [onRefreshNeeded]);

  const handleDelete = async (e, file) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${file.fileName}"?`)) return;
    setDeletingId(file.id);
    try {
      await deleteFile(file.id);
      setFiles((prev) => prev.filter((f) => f.id !== file.id));
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="file-list-section">
        <h2 className="file-list-title">
          <span className="file-list-icon">📂</span> Uploaded Files
        </h2>
        <div className="file-list-loading">
          <div className="spinner"></div>
          <p>Loading files...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="file-list-section">
        <h2 className="file-list-title">
          <span className="file-list-icon">📂</span> Uploaded Files
        </h2>
        <div className="file-list-error">
          <p>Could not load files: {error}</p>
          <button onClick={loadFiles} className="btn-retry">Retry</button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="file-list-section"
    >
      <div className="file-list-header">
        <h2 className="file-list-title">
          <span className="file-list-icon">📂</span> Uploaded Files
          {files.length > 0 && <span className="file-list-count">{files.length}</span>}
        </h2>
        <button onClick={loadFiles} className="btn-refresh" title="Refresh file list">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
          Refresh
        </button>
      </div>

      {files.length === 0 ? (
        <div className="file-list-empty">
          <span className="empty-icon">📭</span>
          <p>No files uploaded yet</p>
          <p className="empty-subtext">Upload a file above to get started</p>
        </div>
      ) : (
        <div className="file-list-grid">
          <AnimatePresence>
            {files.map((file, idx) => (
              <motion.div
                key={file.id}
                className="file-card"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: idx * 0.04 }}
                onClick={() => onViewFile(file)}
                title={`Click to open: ${file.fileName}`}
              >
                <div className="file-card-icon">
                  {getFileIcon(file.fileType, file.fileName)}
                </div>
                <div className="file-card-info">
                  <span className="file-card-name">{file.fileName}</span>
                  <span className="file-card-meta">
                    {formatFileSize(file.fileSize)} • {formatDate(file.uploadedAt)}
                  </span>
                </div>
                <div className="file-card-actions">
                  <button
                    className="btn-view"
                    onClick={(e) => { e.stopPropagation(); onViewFile(file); }}
                    title="Open file"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>
                  <a
                    href={file.downloadURL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-download"
                    onClick={(e) => e.stopPropagation()}
                    title="Download file"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                  </a>
                  <button
                    className="btn-delete"
                    onClick={(e) => handleDelete(e, file)}
                    disabled={deletingId === file.id}
                    title="Delete file"
                  >
                    {deletingId === file.id ? (
                      <div className="spinner-sm"></div>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    )}
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
};

export default FileList;
