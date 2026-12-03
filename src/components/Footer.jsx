import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Globe } from 'lucide-react';
import { useLandingPage } from '../context/LandingPageContext';
import './Footer.css';

const LEGAL_ROUTE_MAP = {
  'privacy policy': '/privacy-policy',
  'terms of service': '/terms-of-service',
  'terms of use': '/terms-of-use',
};

const Footer = () => {
  const { footer } = useLandingPage();

  const resolveLinkHref = (link) => {
    if (link.href && link.href !== '#') return link.href;
    const key = String(link.label || '').trim().toLowerCase();
    return LEGAL_ROUTE_MAP[key] || link.href || '#';
  };

  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-main">
          {/* Brand section removed as per requirement - now managed via context if needed */}

          {/* Columns Section */}
          <div className="footer-columns">
            {(footer?.navColumns || []).map((column, idx) => (
              <div key={idx} className="footer-column">
                <h3>{column.title}</h3>
                <ul>
                  {column.links.map((link, lIdx) => {
                    const resolvedHref = resolveLinkHref(link);
                    const isInternalRoute = resolvedHref.startsWith('/') && !link.hasArrow;
                    return (
                      <li key={lIdx}>
                        {link.isStatic ? (
                          <div className="static-text">
                            {link.label}
                          </div>
                        ) : isInternalRoute ? (
                          <Link to={resolvedHref}>{link.label}</Link>
                        ) : (
                          <a 
                            href={resolvedHref} 
                            target={link.hasArrow ? "_blank" : "_self"} 
                            rel={link.hasArrow ? "noopener noreferrer" : ""}
                          >
                            {link.hasArrow && <ArrowUpRight className="shadcn-icon" strokeWidth={2.5} />}
                            {link.label}
                          </a>
                        )}
                      </li>
                    );
                  })}
                  {column.title === "Navigation" && (
                    <li>
                      <Link to="/blog">Blog</Link>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom">
          <div className="footer-lang">
            <Globe className="shadcn-icon" />
            <span>{footer.language}</span>
          </div>
          <div className="footer-bottom-meta">
            <p>© {new Date().getFullYear()} {footer.copyright}</p>
            <span className="footer-credit">
              Crafted by{' '}
              <a
                href="https://wa.me/2347048465106?text=Hi%20ifxscript!%20I%20saw%20the%20SteveNailX%20website%20you%20built%20and%20would%20love%20to%20work%20with%20you."
                target="_blank"
                rel="noopener noreferrer"
                className="footer-credit-link"
              >
                ifxscript
              </a>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
