import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import FileUpload from './components/FileUpload';
import SecurityReport from './components/SecurityReport';
import FileList from './components/FileList';
import FileViewer from './components/FileViewer';
import { uploadFileToFirebase, checkBackendHealth } from './services/fileUploadService';
import { analyzeFileSecurity } from './utils/securityAnalyzer';
import './App.css';

function App() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [securityReport, setSecurityReport] = useState(null);
  const [error, setError] = useState(null);
  const [backendStatus, setBackendStatus] = useState('checking');
  const [viewingFile, setViewingFile] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Check if backend is running on mount
  useEffect(() => {
    checkBackendHealth().then((isUp) => {
      setBackendStatus(isUp ? 'online' : 'offline');
    });
  }, []);

  const handleFileSelect = async (file) => {
    setIsAnalyzing(true);
    setUploadProgress(0);
    setSecurityReport(null);
    setError(null);

    try {
      // Step 1: Analyze file security locally
      const report = await analyzeFileSecurity(file);

      // Step 2: Upload to Firebase Cloud Storage via backend
      try {
        const firebaseResult = await uploadFileToFirebase(file, (progress) => {
          setUploadProgress(progress);
        });
        report.cloudStorage = {
          stored: true,
          downloadURL: firebaseResult.downloadURL,
          documentId: firebaseResult.docId,
        };
        setBackendStatus('online');
      } catch (uploadError) {
        console.warn('Backend upload failed:', uploadError.message);
        // Simulate progress so the UI still completes
        for (let i = 0; i <= 100; i += 10) {
          await new Promise((r) => setTimeout(r, 60));
          setUploadProgress(i);
        }
        report.cloudStorage = {
          stored: false,
          note: uploadError.message,
        };
        setBackendStatus('offline');
      }

      setSecurityReport(report);
    } catch (err) {
      setError(`Analysis failed: ${err.message}`);
      console.error(err);
    } finally {
      setIsAnalyzing(false);
      // Trigger file list refresh after upload attempt
      setRefreshTrigger((prev) => prev + 1);
    }
  };

  const handleReset = () => {
    setSecurityReport(null);
    setUploadProgress(0);
    setError(null);
  };

  return (
    <div className="app">
      <Header />
      <main className="main-content">
        {/* Backend Status Indicator */}
        <div className={`backend-status ${backendStatus}`}>
          <span className="status-dot"></span>
          {backendStatus === 'checking' && 'Checking backend server...'}
          {backendStatus === 'online' && 'Backend connected — Firebase Cloud Storage active'}
          {backendStatus === 'offline' && 'Backend offline — start server with: cd backend && npm start'}
        </div>

        {!securityReport && (
          <FileUpload
            onFileSelect={handleFileSelect}
            isAnalyzing={isAnalyzing}
            uploadProgress={uploadProgress}
          />
        )}

        {error && (
          <div className="error-banner">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            {error}
            <button onClick={() => setError(null)}>Dismiss</button>
          </div>
        )}

        {securityReport && (
          <SecurityReport report={securityReport} onReset={handleReset} />
        )}

        {/* Uploaded Files List */}
        {!securityReport && !isAnalyzing && backendStatus === 'online' && (
          <FileList
            onViewFile={(file) => setViewingFile(file)}
            onRefreshNeeded={refreshTrigger}
          />
        )}

        {/* File Viewer Modal */}
        {viewingFile && (
          <FileViewer file={viewingFile} onClose={() => setViewingFile(null)} />
        )}

        {/* Features info when no report */}
        {!securityReport && !isAnalyzing && (
          <div className="features-section">
            <div className="feature-card">
              <div className="feature-icon">☁️</div>
              <h3>Cloud Storage</h3>
              <p>Files are securely uploaded and stored in Firebase Cloud Storage with encrypted transfer.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🔍</div>
              <h3>Deep Analysis</h3>
              <p>Multi-layer security scan including binary signatures, content patterns, and entropy analysis.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📊</div>
              <h3>Risk Assessment</h3>
              <p>Get a detailed risk percentage with severity breakdown and actionable security findings.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🛡️</div>
              <h3>Threat Detection</h3>
              <p>Identifies malicious patterns, suspicious file types, SQL injection, shell commands, and more.</p>
            </div>
          </div>
        )}
      </main>

      <footer className="app-footer">
        <p>Secure File Configuration Manager v1.0 • Files analyzed locally + stored in Firebase</p>
      </footer>
    </div>
  );
}

export default App;
