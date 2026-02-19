import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const isPreviewable = (fileType, fileName) => {
  if (!fileType) return false;
  if (fileType.startsWith('image/')) return true;
  if (fileType.startsWith('video/')) return true;
  if (fileType.startsWith('audio/')) return true;
  if (fileType.includes('pdf')) return true;
  // Text-based files
  if (fileType.startsWith('text/')) return true;
  if (fileType.includes('json')) return true;
  if (fileType.includes('xml')) return true;
  if (fileType.includes('javascript')) return true;
  if (fileType.includes('css')) return true;
  if (fileType.includes('html')) return true;
  // Check by extension
  const ext = fileName?.split('.').pop()?.toLowerCase();
  const textExts = ['txt', 'csv', 'json', 'xml', 'html', 'htm', 'css', 'js', 'ts', 'jsx', 'tsx', 'py', 'rb', 'php', 'java', 'c', 'cpp', 'h', 'sh', 'bash', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'env', 'md', 'sql', 'log', 'svg'];
  if (textExts.includes(ext)) return true;
  return false;
};

const getPreviewType = (fileType, fileName) => {
  if (!fileType) return 'unsupported';
  if (fileType.startsWith('image/')) return 'image';
  if (fileType.startsWith('video/')) return 'video';
  if (fileType.startsWith('audio/')) return 'audio';
  if (fileType.includes('pdf')) return 'pdf';
  if (fileType.startsWith('text/') || fileType.includes('json') || fileType.includes('xml') ||
      fileType.includes('javascript') || fileType.includes('css') || fileType.includes('html')) return 'text';
  const ext = fileName?.split('.').pop()?.toLowerCase();
  const textExts = ['txt', 'csv', 'json', 'xml', 'html', 'htm', 'css', 'js', 'ts', 'jsx', 'tsx', 'py', 'rb', 'php', 'java', 'c', 'cpp', 'h', 'sh', 'bash', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'env', 'md', 'sql', 'log', 'svg'];
  if (textExts.includes(ext)) return 'text';
  return 'unsupported';
};

const getLanguageLabel = (fileType, fileName) => {
  const ext = fileName?.split('.').pop()?.toLowerCase();
  const langMap = {
    js: 'JavaScript', jsx: 'JSX', ts: 'TypeScript', tsx: 'TSX', py: 'Python',
    rb: 'Ruby', php: 'PHP', java: 'Java', c: 'C', cpp: 'C++', h: 'Header',
    sh: 'Shell', bash: 'Bash', yaml: 'YAML', yml: 'YAML', toml: 'TOML',
    ini: 'INI', cfg: 'Config', conf: 'Config', env: 'Environment', md: 'Markdown',
    sql: 'SQL', log: 'Log', json: 'JSON', xml: 'XML', html: 'HTML', htm: 'HTML',
    css: 'CSS', svg: 'SVG', csv: 'CSV', txt: 'Plain Text',
  };
  return langMap[ext] || fileType || 'Text';
};

const FileViewer = ({ file, onClose }) => {
  const [textContent, setTextContent] = useState(null);
  const [loadingText, setLoadingText] = useState(false);
  const [textError, setTextError] = useState(null);

  const previewType = getPreviewType(file.fileType, file.fileName);

  useEffect(() => {
    if (previewType === 'text' && file.downloadURL) {
      setLoadingText(true);
      setTextError(null);
      fetch(file.downloadURL)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.text();
        })
        .then((text) => {
          // Limit display to 500KB to prevent browser freeze
          if (text.length > 500000) {
            setTextContent(text.slice(0, 500000) + '\n\n... [truncated — file too large to display in full]');
          } else {
            setTextContent(text);
          }
        })
        .catch((err) => setTextError(err.message))
        .finally(() => setLoadingText(false));
    }
  }, [file.downloadURL, previewType]);

  // Close on Escape key
  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const formatSize = (bytes) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <AnimatePresence>
      <motion.div
        className="viewer-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="viewer-container"
          initial={{ opacity: 0, scale: 0.9, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 30 }}
          transition={{ duration: 0.3 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Viewer Header */}
          <div className="viewer-header">
            <div className="viewer-header-info">
              <h2 className="viewer-title">{file.fileName}</h2>
              <span className="viewer-meta">
                {file.fileType || 'Unknown type'} • {formatSize(file.fileSize)}
              </span>
            </div>
            <div className="viewer-header-actions">
              <a
                href={file.downloadURL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-viewer-action"
                title="Download"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              </a>
              <a
                href={file.downloadURL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-viewer-action"
                title="Open in new tab"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
              <button className="btn-viewer-close" onClick={onClose} title="Close (Esc)">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>

          {/* Viewer Body */}
          <div className="viewer-body">
            {previewType === 'image' && (
              <div className="viewer-image-wrapper">
                <img src={file.downloadURL} alt={file.fileName} className="viewer-image" />
              </div>
            )}

            {previewType === 'video' && (
              <div className="viewer-media-wrapper">
                <video controls className="viewer-video" src={file.downloadURL}>
                  Your browser does not support the video tag.
                </video>
              </div>
            )}

            {previewType === 'audio' && (
              <div className="viewer-audio-wrapper">
                <div className="viewer-audio-icon">🎵</div>
                <p className="viewer-audio-name">{file.fileName}</p>
                <audio controls className="viewer-audio" src={file.downloadURL}>
                  Your browser does not support the audio tag.
                </audio>
              </div>
            )}

            {previewType === 'pdf' && (
              <div className="viewer-pdf-wrapper">
                <iframe
                  src={file.downloadURL}
                  className="viewer-pdf"
                  title={file.fileName}
                />
              </div>
            )}

            {previewType === 'text' && (
              <div className="viewer-text-wrapper">
                <div className="viewer-text-header">
                  <span className="viewer-text-lang">{getLanguageLabel(file.fileType, file.fileName)}</span>
                </div>
                {loadingText && (
                  <div className="viewer-text-loading">
                    <div className="spinner"></div>
                    <p>Loading file content...</p>
                  </div>
                )}
                {textError && (
                  <div className="viewer-text-error">
                    <p>Failed to load content: {textError}</p>
                    <a href={file.downloadURL} target="_blank" rel="noopener noreferrer" className="btn-retry">
                      Open in new tab instead
                    </a>
                  </div>
                )}
                {textContent !== null && !loadingText && (
                  <pre className="viewer-text-content"><code>{textContent}</code></pre>
                )}
              </div>
            )}

            {previewType === 'unsupported' && (
              <div className="viewer-unsupported">
                <span className="unsupported-icon">📄</span>
                <h3>Preview not available</h3>
                <p>This file type ({file.fileType || 'unknown'}) cannot be previewed in the browser.</p>
                <a
                  href={file.downloadURL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-open-external"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  Download File
                </a>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default FileViewer;
