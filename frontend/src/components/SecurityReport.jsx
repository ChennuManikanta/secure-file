import React from 'react';
import { motion } from 'framer-motion';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';

const getRiskColor = (level) => {
  switch (level) {
    case 'safe': return { main: '#10B981', bg: '#D1FAE5', trail: '#A7F3D0' };
    case 'low': return { main: '#3B82F6', bg: '#DBEAFE', trail: '#BFDBFE' };
    case 'medium': return { main: '#F59E0B', bg: '#FEF3C7', trail: '#FDE68A' };
    case 'high': return { main: '#EF4444', bg: '#FEE2E2', trail: '#FECACA' };
    case 'critical': return { main: '#DC2626', bg: '#FEE2E2', trail: '#FCA5A5' };
    default: return { main: '#6B7280', bg: '#F3F4F6', trail: '#E5E7EB' };
  }
};

const getSeverityIcon = (severity) => {
  switch (severity) {
    case 'critical': return '🔴';
    case 'high': return '🟠';
    case 'medium': return '🟡';
    case 'low': return '🔵';
    case 'info': return 'ℹ️';
    default: return '⚪';
  }
};

const getRiskLabel = (level) => {
  switch (level) {
    case 'safe': return 'SAFE';
    case 'low': return 'LOW RISK';
    case 'medium': return 'MEDIUM RISK';
    case 'high': return 'HIGH RISK';
    case 'critical': return 'CRITICAL';
    default: return 'UNKNOWN';
  }
};

const SecurityReport = ({ report, onReset }) => {
  if (!report) return null;

  const colors = getRiskColor(report.riskLevel);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="report-container"
    >
      {/* Header */}
      <div className="report-header">
        <h2>Security Analysis Report</h2>
        <button className="btn-reset" onClick={onReset}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
          Scan Another File
        </button>
      </div>

      {/* File Info Bar */}
      <div className="file-info-bar">
        <div className="file-info-item">
          <span className="file-info-label">File Name</span>
          <span className="file-info-value">{report.fileName}</span>
        </div>
        <div className="file-info-item">
          <span className="file-info-label">Type</span>
          <span className="file-info-value">{report.fileType}</span>
        </div>
        <div className="file-info-item">
          <span className="file-info-label">Size</span>
          <span className="file-info-value">
            {report.fileSize < 1024
              ? `${report.fileSize} B`
              : report.fileSize < 1024 * 1024
              ? `${(report.fileSize / 1024).toFixed(1)} KB`
              : `${(report.fileSize / (1024 * 1024)).toFixed(1)} MB`}
          </span>
        </div>
        <div className="file-info-item">
          <span className="file-info-label">Entropy</span>
          <span className="file-info-value">{report.entropy}/8.0</span>
        </div>
      </div>

      {/* Risk Score Section */}
      <div className="risk-score-section">
        <div className="risk-gauge">
          <div className="circular-progress-wrapper">
            <CircularProgressbar
              value={report.riskPercentage}
              text={`${report.riskPercentage}%`}
              styles={buildStyles({
                textSize: '22px',
                textColor: colors.main,
                pathColor: colors.main,
                trailColor: colors.trail,
                pathTransitionDuration: 1.5,
              })}
            />
          </div>
          <div className="risk-label-wrapper">
            <span className="risk-badge" style={{ backgroundColor: colors.bg, color: colors.main }}>
              {getRiskLabel(report.riskLevel)}
            </span>
          </div>
        </div>

        <div className="risk-summary">
          <h3>Summary</h3>
          <p>{report.summary}</p>
          <div className="risk-stats">
            <div className="stat">
              <span className="stat-number">{report.findings.filter(f => f.severity === 'critical').length}</span>
              <span className="stat-label">Critical</span>
            </div>
            <div className="stat">
              <span className="stat-number">{report.findings.filter(f => f.severity === 'high').length}</span>
              <span className="stat-label">High</span>
            </div>
            <div className="stat">
              <span className="stat-number">{report.findings.filter(f => f.severity === 'medium').length}</span>
              <span className="stat-label">Medium</span>
            </div>
            <div className="stat">
              <span className="stat-number">{report.findings.filter(f => f.severity === 'low' || f.severity === 'info').length}</span>
              <span className="stat-label">Low/Info</span>
            </div>
          </div>
        </div>
      </div>

      {/* Risk Meter Bar */}
      <div className="risk-meter">
        <div className="risk-meter-labels">
          <span>Safe</span>
          <span>Low</span>
          <span>Medium</span>
          <span>High</span>
          <span>Critical</span>
        </div>
        <div className="risk-meter-bar">
          <motion.div
            className="risk-meter-fill"
            initial={{ width: 0 }}
            animate={{ width: `${report.riskPercentage}%` }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            style={{
              background: `linear-gradient(90deg, #10B981, #F59E0B ${Math.min(report.riskPercentage * 2, 100)}%, #EF4444)`,
            }}
          />
          <motion.div
            className="risk-meter-indicator"
            initial={{ left: 0 }}
            animate={{ left: `${report.riskPercentage}%` }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Findings Table */}
      <div className="findings-section">
        <h3>Detailed Findings ({report.findings.length})</h3>
        <div className="findings-table">
          <div className="findings-header">
            <span>Severity</span>
            <span>Category</span>
            <span>Finding</span>
            <span>Risk</span>
          </div>
          {report.findings.map((finding, idx) => (
            <motion.div
              key={idx}
              className={`finding-row finding-${finding.severity}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <span className="finding-severity">
                {getSeverityIcon(finding.severity)} {finding.severity.toUpperCase()}
              </span>
              <span className="finding-category">{finding.category}</span>
              <span className="finding-message">{finding.message}</span>
              <span className="finding-risk">+{finding.risk}%</span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Timestamp */}
      <div className="report-footer">
        <p>Analyzed at: {new Date(report.analyzedAt).toLocaleString()}</p>
        <p>File stored securely in Firebase Cloud Storage</p>
      </div>
    </motion.div>
  );
};

export default SecurityReport;
