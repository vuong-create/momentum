import type { ReactNode } from "react";

import Navigation from "./Navigation";
import AppUpdateNotice from "../features/app-install/AppUpdateNotice";
import "../styles/app-shell.css";
import "../styles/instrument-system.css";

type LayoutProps = {
  children: ReactNode;
};

export default function Layout({ children }: LayoutProps) {
  return (
    <div className={`momentum-shell${import.meta.env.VITE_MOMENTUM_TEST ? " instrument-system" : ""}`}>
      <div className="momentum-console-field" aria-hidden="true">
        <svg preserveAspectRatio="none">
          <defs>
            <pattern
              id="momentum-console-dots"
              width="18"
              height="18"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1" cy="1" r="0.55" />
            </pattern>
            <pattern
              id="momentum-console-grid"
              width="108"
              height="108"
              patternUnits="userSpaceOnUse"
            >
              <path d="M108 0H0V108" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#momentum-console-dots)" />
          <rect width="100%" height="100%" fill="url(#momentum-console-grid)" />
        </svg>
        <span className="momentum-console-crosshair momentum-console-crosshair-top" />
        <span className="momentum-console-crosshair momentum-console-crosshair-bottom" />
        <small className="momentum-console-route">MOMENTUM / PERSONAL SYSTEM</small>
        <small className="momentum-console-status">LOCAL / SYSTEM READY</small>
      </div>

      <Navigation />
      <AppUpdateNotice />

      <main className="momentum-main">
        <div className="momentum-content">
          {import.meta.env.VITE_MOMENTUM_TEST && (
            <aside className="momentum-test-notice" aria-label="Test environment">
              <strong>TEST</strong>
              <span>Momentum Test · Experimental version. Changes here do not sync to your daily app.</span>
              <a href="/design-lab.html" style={{ color: 'inherit' }}>Explore Home concepts ↗</a>
            </aside>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
