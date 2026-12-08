import React from 'react';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-content">
          <p className="footer-copy">
            &copy; {new Date().getFullYear()} Intelligent Resume and Job Description Analyzer. All rights reserved.
          </p>
          <div className="footer-tags">
            <span className="footer-status-pill">
              <span className="status-dot"></span> System Online (Spring Boot + MySQL)
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
