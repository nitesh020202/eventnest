import { Routes, Route } from 'react-router-dom';
import RequireAuth from './components/RequireAuth.jsx';
import AppLayout from './components/AppLayout.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Events from './pages/Events.jsx';
import CreateEvent from './pages/CreateEvent.jsx';
import ManageEvent from './pages/manage/ManageEvent.jsx';
import Overview from './pages/manage/Overview.jsx';
import Details from './pages/manage/Details.jsx';
import PageBuilder from './pages/manage/PageBuilder.jsx';
import FormBuilder from './pages/manage/FormBuilder.jsx';
import Tickets from './pages/manage/Tickets.jsx';
import Participants from './pages/manage/Participants.jsx';
import Settings from './pages/manage/Settings.jsx';
import PublicEvent from './pages/public/PublicEvent.jsx';
import Ticket from './pages/public/Ticket.jsx';
import AdminLogin from './pages/admin/AdminLogin.jsx';
import AdminPanel from './pages/admin/AdminPanel.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route path="/event/:slug" element={<PublicEvent />} />
      <Route path="/ticket/:code" element={<Ticket />} />

      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<AdminPanel />} />

      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/new" element={<CreateEvent />} />
        <Route path="/events/:id" element={<ManageEvent />}>
          <Route index element={<Overview />} />
          <Route path="details" element={<Details />} />
          <Route path="page" element={<PageBuilder />} />
          <Route path="form" element={<FormBuilder />} />
          <Route path="tickets" element={<Tickets />} />
          <Route path="participants" element={<Participants />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
