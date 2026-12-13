import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:text-white'}`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="bg-ink">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-2 px-4 py-3">
        <Link to="/" className="mr-4 font-display text-2xl font-extrabold tracking-tight text-marigold">
          Stubly
        </Link>
        {user && (
          <>
            <NavLink to="/" end className={linkClass}>Events</NavLink>
            <NavLink to="/bookings" className={linkClass}>My bookings</NavLink>
            {isAdmin && <NavLink to="/admin" className={linkClass}>Manage events</NavLink>}
          </>
        )}
        <div className="ml-auto flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden text-sm text-white/70 sm:inline">{user.name}</span>
              <button
                className="btn bg-white/10 text-white hover:bg-white/20"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>Log in</NavLink>
              <Link to="/register" className="btn-accent">Create account</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
