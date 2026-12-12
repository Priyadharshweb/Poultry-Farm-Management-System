import { Link } from 'react-router-dom';
import { Target, Eye, ClipboardCheck, ShieldCheck, LineChart, Clock, Lock } from 'lucide-react';

const BENEFITS = [
  { icon: ClipboardCheck, title: 'One reliable record', text: 'Farms, sheds, flocks, feed, mortality, vaccination, eggs and sales are kept together instead of in separate notebooks.' },
  { icon: ShieldCheck, title: 'Checked as you type', text: 'Entries are validated, for example you cannot sell more birds than a flock holds, so errors are caught at the source.' },
  { icon: Clock, title: 'Timely reminders', text: 'Upcoming and overdue vaccinations and high weekly mortality are surfaced so you can act in time.' },
  { icon: LineChart, title: 'Clear reports', text: 'Production, feed use and sales can be reviewed for any period without manual totals.' },
  { icon: Lock, title: 'Private to you', text: 'Each Farm Manager sees only their own farms and suppliers. Accounts are approved by an administrator.' },
];

export default function About() {
  return (
    <>
      <section className="pub-hero pub-hero-small">
        <div className="pub-wrap">
          <p className="pub-eyebrow">About Us</p>
          <h1>About our poultry management system</h1>
          <p className="pub-lead">
            A simple, dependable tool that helps poultry farm owners and managers keep complete, accurate records
            of their birds, feed and production.
          </p>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap pub-prose">
          <h2>Our system</h2>
          <p>
            The Poultry Farm Management System covers the daily routine of a layer or broiler farm: setting up farms
            and sheds, placing flocks, issuing feed, recording mortality, scheduling vaccinations, collecting eggs and
            selling birds. The numbers you enter feed straight into stock, summaries and reports.
          </p>
        </div>
      </section>

      <section className="pub-section pub-section-alt">
        <div className="pub-wrap pub-two">
          <article className="pub-card">
            <span className="pub-feature-icon"><Target size={22} /></span>
            <h2>Our mission</h2>
            <p>
              To make accurate record keeping easy for every poultry farmer, so that decisions about feed, health and
              sales are based on facts rather than memory.
            </p>
          </article>
          <article className="pub-card">
            <span className="pub-feature-icon"><Eye size={22} /></span>
            <h2>Our vision</h2>
            <p>
              Well-run, transparent poultry farms where healthy flocks, steady production and fair margins are
              supported by simple, dependable digital tools.
            </p>
          </article>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap pub-prose">
          <h2>Why digital poultry farm management matters</h2>
          <p>
            A flock changes every day: birds are lost, feed is consumed, eggs are collected and vaccinations fall due.
            Paper records are easy to lose and hard to total, and problems such as rising mortality or a missed
            vaccination are noticed late. Keeping records digitally gives one trusted source of truth, makes trends
            visible early and saves hours of manual calculation.
          </p>
        </div>
      </section>

      <section className="pub-section pub-section-alt">
        <div className="pub-wrap">
          <h2 className="pub-center">Benefits of using our application</h2>
          <div className="pub-features pub-benefits">
            {BENEFITS.map((b) => (
              <article key={b.title} className="pub-feature">
                <span className="pub-feature-icon"><b.icon size={22} /></span>
                <h3>{b.title}</h3>
                <p>{b.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap pub-banner">
          <div>
            <h2>Start keeping better records</h2>
            <p>Create an account, or sign in if you already have one.</p>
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
