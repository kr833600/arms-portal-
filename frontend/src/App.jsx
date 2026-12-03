import { Route, Routes } from 'react-router-dom';
import { AppLayout, PublicLayout } from './components/Layouts.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Account from './pages/Account.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Directory from './pages/Directory.jsx';
import Forbidden from './pages/Forbidden.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import Privacy from './pages/Privacy.jsx';
import RecordDetail from './pages/RecordDetail.jsx';
import RecordForm from './pages/RecordForm.jsx';
import Register from './pages/Register.jsx';
import Terms from './pages/Terms.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/forbidden" element={<Forbidden />} />
      </Route>

      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/records/new" element={<RecordForm />} />
        <Route path="/records/:type" element={<Directory />} />
        <Route path="/records/:type/:id" element={<RecordDetail />} />
        <Route path="/records/:type/:id/edit" element={<RecordForm />} />
        <Route path="/account" element={<Account />} />
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
