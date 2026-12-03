import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Forbidden() {
  const { user } = useAuth();
  return (
    <div className="state-page">
      <h1>Access not permitted</h1>
      <p>
        Your account{user ? ` (${user.role === 'MANAGER' ? 'Department Manager' : user.role === 'ADMIN' ? 'Super Admin' : 'Member'})` : ''} does
        not have clearance for this page. If you believe this is a mistake, contact your department manager.
      </p>
      <Link className="btn primary" to={user ? '/dashboard' : '/'}>
        {user ? 'Back to the dashboard' : 'Back to the start page'}
      </Link>
    </div>
  );
}
