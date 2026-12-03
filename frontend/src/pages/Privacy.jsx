import { Link } from 'react-router-dom';

export default function Privacy() {
  return (
    <div className="doc">
      <h1>Privacy policy</h1>
      <p className="muted">
        Chanakya University acts as the data fiduciary under India&apos;s Digital Personal Data Protection Act, 2023,
        and follows the principles of the EU GDPR for any users in the European Union.
      </p>
      <h2>What we collect and why</h2>
      <p>When you register we collect your name, email, username, member type, graduation year and programme. We use them to run your account, match students with mentors, register you for events and record your contributions. We ask for your consent at registration and store the date you gave it.</p>
      <h2>Purpose limitation</h2>
      <p>Your data is used only for the alumni and mentoring activities described here. It is not sold or passed to outside advertisers.</p>
      <h2>Who can see your data</h2>
      <p>Students and alumni see only their own mentorship requests and contributions. Department managers see records belonging to their department. Super Admins can see all records. Contributions marked anonymous hide your name from everyone except you.</p>
      <h2>Your rights</h2>
      <p>From <Link to="/account">My account</Link> you can correct your details, download a copy of your data, and erase your account.</p>
      <h2>Retention and erasure</h2>
      <p>We keep your data while your account is active. When you erase your account, your profile, mentorship requests and event registrations are deleted. Contribution records are kept for accounting, without a link to you.</p>
      <h2>Cookies</h2>
      <p>Essential cookies keep you signed in and protect forms against cross-site request forgery. Optional analytics cookies are off unless you allow them in the cookie banner.</p>
      <h2>Grievances</h2>
      <p>Contact the Grievance Redressal Officer (Data Protection Officer) listed in the footer of every page.</p>
    </div>
  );
}
