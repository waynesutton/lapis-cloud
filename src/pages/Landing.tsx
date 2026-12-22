import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { GALLERY_URL, LOGIN_NOTE } from "../lib/siteConfig";
import "./landing.css";

export function Landing() {
  return (
    <main className="landing">
      <div>
        <h1>Lapis <span>Cloud</span></h1>
        <small>Open source community project</small>
        <p>Private cloud backup for Lapis One</p>
      </div>
      <div className="landing-access">
        <div className="landing-links">
          <Link to="/signin" className="landing-login">
            Log in <ArrowRight size={20} aria-hidden="true" />
          </Link>
          <Link to="/docs">Cloud docs</Link>
          <Link to="/docs/gallery">UI gallery</Link>
          {GALLERY_URL && <a href={GALLERY_URL} target="_blank" rel="noopener noreferrer">More resources</a>}
        </div>
        <p>
          <strong>{LOGIN_NOTE}</strong>
        </p>
      </div>
    </main>
  );
}
