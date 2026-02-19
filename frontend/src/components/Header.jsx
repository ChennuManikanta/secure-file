import React from 'react';

const Header = () => {
  return (
    <header className="app-header">
      <div className="header-content">
        <div className="header-logo">
          <svg width="40" height="40" viewBox="0 0 64 64" fill="none">
            <path d="M32 4L8 16v16c0 14.4 10.24 27.84 24 32 13.76-4.16 24-17.6 24-32V16L32 4z" fill="#4F46E5"/>
            <path d="M28 34l-6-6-2.83 2.83L28 39.66l16-16L41.17 20.83 28 34z" fill="white"/>
          </svg>
        </div>
        <div className="header-text">
          <h1>Secure File Configuration Manager</h1>
          <p>Upload • Store in Cloud • Analyze Security Risks</p>
        </div>
      </div>
    </header>
  );
};

export default Header;
