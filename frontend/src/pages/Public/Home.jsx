import { Link } from 'react-router-dom';
import { ArrowRight, Warehouse, Building2, Bird, Wheat, HeartCrack, Syringe, Egg, FileBarChart } from 'lucide-react';

const FEATURES = [
  { icon: Warehouse, title: 'Farm Management', text: 'Keep each farm unit with its location, contacts and status in one record.' },
  { icon: Building2, title: 'Shed Management', text: 'Track every shed, its type and capacity, and which flocks it houses.' },
  { icon: Bird, title: 'Flock Management', text: 'Follow a flock from placement to sale: breed, age and live bird count.' },
  { icon: Wheat, title: 'Feed Management', text: 'Record feed types, purchase orders and daily feed issued to each flock.' },
  { icon: HeartCrack, title: 'Mortality Tracking', text: 'Log daily losses and see weekly mortality alerts when a flock runs high.' },
  { icon: Syringe, title: 'Vaccination', text: 'Schedule vaccinations and see what is due or overdue at a glance.' },
  { icon: Egg, title: 'Egg Production', text: 'Record daily egg counts by grade and keep a running egg stock.' },
  { icon: FileBarChart, title: 'Reports', text: 'Review production, feed, mortality and sales figures for any period.' },
];

/** Simple farm scene drawn in SVG: no image files are needed, so the page works offline. */
function FarmScene() {
  return (
    <svg className="pub-scene" viewBox="0 0 520 340" role="img" aria-label="Illustration of a poultry barn and hens on green hills">
      <circle cx="420" cy="70" r="38" fill="#f6dd8f" />
      <path d="M0 250 Q130 180 260 235 T520 215 V340 H0 Z" fill="#2f7d55" />
      <path d="M0 285 Q150 235 300 280 T520 265 V340 H0 Z" fill="#1f5f40" />
      <g transform="translate(95 120)">
        <rect x="0" y="50" width="190" height="105" fill="#b5483a" />
        <polygon points="-14,55 95,0 204,55" fill="#7e2f26" />
        <rect x="68" y="88" width="54" height="67" fill="#f4e6c4" />
        <line x1="95" y1="88" x2="95" y2="155" stroke="#b5483a" strokeWidth="3" />
        <rect x="18" y="76" width="30" height="24" fill="#f4e6c4" />
        <rect x="142" y="76" width="30" height="24" fill="#f4e6c4" />
      </g>
      <g transform="translate(330 232)">
        <ellipse cx="34" cy="28" rx="30" ry="22" fill="#fbf6e9" />
        <circle cx="64" cy="10" r="12" fill="#fbf6e9" />
        <polygon points="74,8 88,13 74,18" fill="#e8a33d" />
        <path d="M60 -2 q4 -9 9 0 q4 -9 8 1" fill="#d4533b" />
        <path d="M20 26 q14 12 28 0" fill="none" stroke="#e7dcc0" strokeWidth="3" />
        <line x1="26" y1="48" x2="26" y2="62" stroke="#e8a33d" strokeWidth="3" />
        <line x1="42" y1="48" x2="42" y2="62" stroke="#e8a33d" strokeWidth="3" />
      </g>
      <g transform="translate(405 262) scale(.6)">
        <ellipse cx="34" cy="28" rx="30" ry="22" fill="#f1e6c6" />
        <circle cx="64" cy="10" r="12" fill="#f1e6c6" />
        <polygon points="74,8 88,13 74,18" fill="#e8a33d" />
        <line x1="26" y1="48" x2="26" y2="62" stroke="#e8a33d" strokeWidth="3" />
        <line x1="42" y1="48" x2="42" y2="62" stroke="#e8a33d" strokeWidth="3" />
      </g>
    </svg>
  );
}

export default function Home() {
  return (
    <>
      <section className="pub-hero">
        <div className="pub-wrap pub-hero-grid">
          <div>
            <p className="pub-eyebrow">Poultry Farm Management System</p>
            <h1>Smart Poultry Farm Management System</h1>
            <p className="pub-lead">
              Plan and record the daily work of your poultry farm: farms, sheds and flocks, feed, mortality,
              vaccination and egg production. Everything you enter stays private to your own account.
            </p>
            <div className="pub-cta">
              <Link to="/login" className="pub-btn pub-btn-cream">Get Started <ArrowRight size={16} /></Link>
              <Link to="/about" className="pub-btn pub-btn-ghost">About Us</Link>
            </div>
          </div>
          <FarmScene />
        </div>
      </section>

      <section className="pub-section" id="about">
        <div className="pub-wrap pub-about">
          <div>
            <h2>About Us</h2>
            <p>
              We built this system for farm owners and managers who still keep flock, feed and egg records on paper
              or in scattered sheets. It brings those records together, checks the numbers as you enter them and shows
              what needs attention today.
            </p>
            <Link to="/about" className="pub-link">Read more about us <ArrowRight size={15} /></Link>
          </div>
          <ul className="pub-points">
            <li>Your farms, sheds and flocks are visible only to you.</li>
            <li>Daily records are validated, so mistakes are caught early.</li>
            <li>Alerts and due dates are shown on your dashboard.</li>
          </ul>
        </div>
      </section>

      <section className="pub-section pub-section-alt" id="features">
        <div className="pub-wrap">
          <h2 className="pub-center">Everything your farm needs, in one place</h2>
          <p className="pub-center pub-sub">The same modules you will find inside once you sign in.</p>
          <div className="pub-features">
            {FEATURES.map((f) => (
              <article key={f.title} className="pub-feature">
                <span className="pub-feature-icon"><f.icon size={22} /></span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap pub-banner">
          <div>
            <h2>Ready to get started?</h2>
            <p>Create your account. An administrator approves new accounts before first use.</p>
          </div>
          <div className="pub-cta">
            <Link to="/signup" className="pub-btn pub-btn-solid">Sign Up</Link>
            <Link to="/login" className="pub-btn pub-btn-outline">Login</Link>
          </div>
        </div>
      </section>
    </>
  );
}
