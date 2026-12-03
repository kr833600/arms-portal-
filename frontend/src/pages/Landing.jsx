import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { fmtMoney } from '../format.js';

const DESKS = [
  ['Alumni Chapters', 'Find the chapter in your city, see who leads it and join. Managers keep each chapter record current.', 'Students and alumni'],
  ['Student Mentorship', 'Students describe what they need. The mentorship team assigns an alumnus and tracks the request to completion.', 'Students request, alumni mentor'],
  ['Giving Desk', 'Pledge a contribution to scholarships, chapters or campus facilities. Each pledge gets a reference and a visible status.', 'Alumni and students'],
  ['Events', 'Reunions, talks and chapter meetups with live seat counts. Register and cancel from your own account.', 'Everyone signed in'],
];

export default function Landing() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api('/public/stats/').then(setStats).catch(() => setStats(null));
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <h1>Chanakya students and alumni, in one network.</h1>
          <p>
            ARMS brings alumni chapters, mentoring, giving and events into a single portal run by the
            university, so a first-year student and a 2015 graduate can find each other.
          </p>
          <div className="row">
            <Link className="btn primary lg" to="/register">Create an account</Link>
            <Link className="btn lg" to="/login">Sign in</Link>
          </div>
        </div>
      </section>

      <section className="stats">
        <div className="stats-inner">
          {stats ? (
            <>
              <div><b>{stats.alumni}</b><span>Alumni registered</span></div>
              <div><b>{stats.chapters}</b><span>Chapters</span></div>
              <div><b>{stats.upcoming_events}</b><span>Upcoming events</span></div>
              <div><b>{stats.mentorships_completed}</b><span>Mentorships completed</span></div>
              <div><b>{fmtMoney(stats.funds_received)}</b><span>Contributions received</span></div>
            </>
          ) : (
            <p className="muted">Live figures appear here when the server is running.</p>
          )}
        </div>
      </section>

      <section id="features" className="section">
        <div className="section-inner">
          <h2>What the portal does</h2>
          <table className="plain">
            <thead><tr><th>Desk</th><th>What you can do</th><th>Who uses it</th></tr></thead>
            <tbody>
              {DESKS.map(([name, text, who]) => (
                <tr key={name}><th scope="row">{name}</th><td>{text}</td><td>{who}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="about" className="section alt">
        <div className="section-inner narrow">
          <h2>About this portal</h2>
          <p>
            ARMS is a BCA fifth-semester capstone for Full Stack Development at Chanakya University. Personal
            data is handled under India&apos;s Digital Personal Data Protection Act, 2023 and the principles of the
            EU GDPR. You can read how in the <Link to="/privacy">privacy policy</Link>, and download or erase your
            data at any time from your account page.
          </p>
        </div>
      </section>
    </>
  );
}
