import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <strong>ARMS</strong>
          <p>Alumni Relations and Mentorship Network, Chanakya University, Bengaluru.</p>
        </div>
        <div>
          <strong>Grievance Redressal Officer</strong>
          <p>
            Data Protection Officer, Chanakya University<br />
            dpo@chanakya.example (replace with the real address)
          </p>
        </div>
        <div className="footer-links">
          <Link to="/terms">Terms and conditions</Link>
          <Link to="/privacy">Privacy policy</Link>
        </div>
      </div>
    </footer>
  );
}
