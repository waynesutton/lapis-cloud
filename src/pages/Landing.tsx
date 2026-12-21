import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { GALLERY_URL, LOGIN_NOTE } from "../lib/siteConfig";
import "./landing.css";

export function Landing() {
  return (
    <main className="landing">
      <div>
        <h1>Lapis <span>Sync</span></h1>
        <p>Private cloud backup for Lapis One</p>
      </div>
      <div className="landing-access">
        <div className="landing-links">
          <Link to="/signin" className="landing-login">
            Log in <ArrowRight size={20} aria-hidden="true" />
          </Link>
          <Link to="/docs">Docs</Link>
          {GALLERY_URL && (
            <a href={GALLERY_URL} target="_blank" rel="noopener noreferrer">
              UI gallery <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          )}
        </div>
        <p>
          <strong>{LOGIN_NOTE}</strong>
        </p>
      </div>
    </main>
  );
}
