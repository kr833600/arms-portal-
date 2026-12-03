import { Link } from 'react-router-dom';

export default function Terms() {
  return (
    <div className="doc">
      <h1>Terms and conditions</h1>
      <p className="muted">These terms apply to everyone who uses the ARMS portal.</p>
      <h2>Account responsibility</h2>
      <p>You are responsible for everything done under your username and password. Keep your password private and sign out on shared computers. Tell the university at once if you suspect misuse of your account.</p>
      <h2>Acceptable use</h2>
      <p>You must not scrape the portal with automated tools, reverse engineer it, probe it for vulnerabilities, or submit malicious content. Accounts that do so can be suspended.</p>
      <h2>Intellectual property</h2>
      <p>The software, design and logos of the portal remain the intellectual property of the institution and the developer. Content you submit stays yours, and you allow the portal to display it to the people who are meant to see it.</p>
      <h2>Contributions</h2>
      <p>A contribution recorded in the portal is a pledge. It becomes a received contribution only after the Giving Desk confirms the payment.</p>
      <h2>Limitation of liability</h2>
      <p>The portal is provided as it is. The university is not liable for outages or data delays caused by events outside its control, such as network failures.</p>
      <h2>Governing law</h2>
      <p>Any dispute is subject to the jurisdiction of the competent courts in Bengaluru, Karnataka, India.</p>
      <p>How we handle your personal data is described in the <Link to="/privacy">privacy policy</Link>.</p>
    </div>
  );
}
