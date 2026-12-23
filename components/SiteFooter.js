'use client';
import Brand from './Brand';

export default function SiteFooter({ onOpenEnquiry }) {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <div className="brand" style={{ color: '#fff' }}>
            <img className="brand-mark" src="/img/logo.png" alt="The Trailblazers" />
            <div>The Trailblazers<small style={{ color: '#aebccc' }}>LEARN • GROW • BECOME</small></div>
          </div>
          <p>A founder-led mentorship and continuous learning community shaped by the books, teachings and guidance of Oluwaferanmi Famawode.</p>
        </div>
        <div>
          <h4>Platform</h4>
          <ul className="footer-links">
            <li><a href="/#about">About</a></li>
            <li><a href="/#founder">Meet the Founder</a></li>
            <li><a href="/#learning">Learning philosophy</a></li>
            <li><a href="/#books">Books</a></li>
            <li><a href="/#how">How it works</a></li>
          </ul>
        </div>
        <div>
          <h4>Community</h4>
          <ul className="footer-links">
            <li><a href="/camp-out">Camp Out gallery</a></li>
            <li><a href="/join" onClick={onOpenEnquiry}>Request an invitation</a></li>
            <li><a href="/login">Member sign in</a></li>
            <li><a href="/#contact">Contact</a></li>
            <li><a href="/#faq">FAQ</a></li>
          </ul>
        </div>
        <div>
          <h4>A note</h4>
          <p style={{ fontSize: '.86rem', color: '#aebccc', margin: 0 }}>Membership is free, by invitation, for ages 16+. There is no graduation and no fixed end date.</p>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <div>© 2026 The Trailblazers. All rights reserved.</div>
        <div className="footer-bottom-links">
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="/content-notice">Content notice</a>
        </div>
      </div>
    </footer>
  );
}
