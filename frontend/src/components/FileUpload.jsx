import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';

const FileUpload = ({ onFileSelect, isAnalyzing, uploadProgress }) => {
  const onDrop = useCallback(
    (acceptedFiles) => {
      if (acceptedFiles.length > 0 && !isAnalyzing) {
        onFileSelect(acceptedFiles[0]);
      }
    },
    [onFileSelect, isAnalyzing]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    multiple: false,
    disabled: isAnalyzing,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="upload-section"
    >
      <div
        {...getRootProps()}
        className={`dropzone ${isDragActive ? 'dropzone-active' : ''} ${isDragReject ? 'dropzone-reject' : ''} ${isAnalyzing ? 'dropzone-disabled' : ''}`}
      >
        <input {...getInputProps()} />

        {isAnalyzing ? (
          <div className="upload-status">
            <div className="spinner"></div>
            <p className="upload-text">
              {uploadProgress < 100 ? `Uploading to cloud... ${uploadProgress}%` : 'Analyzing security...'}
            </p>
            <div className="progress-bar-container">
              <motion.div
                className="progress-bar-fill"
                initial={{ width: 0 }}
                animate={{ width: `${uploadProgress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        ) : (
          <div className="upload-prompt">
            <div className="upload-icon">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </div>
            <p className="upload-text">
              {isDragActive ? 'Drop your file here...' : 'Drag & drop a file here, or click to browse'}
            </p>
            <p className="upload-subtext">
              Any file type supported • Max 50MB • Files are stored securely in Firebase Cloud
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default FileUpload;
