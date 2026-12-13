import { useAuth } from './context/AuthContext.jsx';
import { useHashRoute } from './hooks/useHashRoute.js';
import Navbar from './components/Navbar.jsx';
import AnnouncementBar from './components/AnnouncementBar.jsx';
import Footer from './components/Footer.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Menu from './pages/Menu.jsx';
import Cart from './pages/Cart.jsx';
import MyOrders from './pages/MyOrders.jsx';
import Kitchen from './pages/Kitchen.jsx';
import AdminMenu from './pages/AdminMenu.jsx';
import AdminCategories from './pages/AdminCategories.jsx';
import AdminUsers from './pages/AdminUsers.jsx';
import AdminFeedback from './pages/AdminFeedback.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import Contact from './pages/Contact.jsx';
import Feedback from './pages/Feedback.jsx';

const PUBLIC_ROUTES = {
  '/login': Login,
  '/register': Register,
  '/menu': Menu,
  '/contact': Contact,
  '/feedback': Feedback,
};

const PROTECTED_ROUTES = {
  '/cart': Cart,
  '/orders': MyOrders,
  '/kitchen': Kitchen,
  '/admin/dashboard': AdminDashboard,
  '/admin/menu': AdminMenu,
  '/admin/categories': AdminCategories,
  '/admin/users': AdminUsers,
  '/admin/feedback': AdminFeedback,
};

export function resolveRoute(path, user) {
  if (path === '/') return { redirect: user ? user.homeRoute : '/menu' };
  if ((path === '/login' || path === '/register') && user) return { redirect: user.homeRoute };
  if (PUBLIC_ROUTES[path]) return { Page: PUBLIC_ROUTES[path] };
  if (PROTECTED_ROUTES[path]) {
    if (!user) return { Page: Login, message: 'Please log in to continue.' };
    if (!user.canAccess(path)) return { Page: Forbidden };
    return { Page: PROTECTED_ROUTES[path] };
  }
  return { Page: NotFound };
}

export default function App() {
  const { user } = useAuth();
  const path = useHashRoute();
  const { Page, redirect, message } = resolveRoute(path, user);

  if (redirect) {
    window.location.replace(`#${redirect}`);
    return null;
  }

  return (
    <>
      <AnnouncementBar />
      <Navbar path={path} />
      <main className="container">
        {message && <p className="info banner">{message}</p>}
        <Page />
      </main>
      <Footer />
    </>
  );
}

function Forbidden() {
  return (
    <section className="card empty">
      <h1>Access denied</h1>
      <p className="muted">Your account doesn’t have permission to view this page.</p>
      <a href="#/" className="btn">Go home</a>
    </section>
  );
}

function NotFound() {
  return (
    <section className="card empty">
      <h1>Page not found</h1>
      <a href="#/" className="btn">Go home</a>
    </section>
  );
}
