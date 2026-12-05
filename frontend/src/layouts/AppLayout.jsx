import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { BriefcaseBusiness, FileSearch, FileText, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import ApiStatusBadge from '../components/ApiStatusBadge';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/master-resume', label: 'Master resume', icon: FileText },
  { to: '/job-analysis', label: 'Job analysis', icon: FileSearch },
  { to: '/applications', label: 'Applications', icon: BriefcaseBusiness },
];

function Brand() {
  return (
    <Link to="/" className="inline-flex min-h-11 items-center gap-2.5 rounded-control font-semibold text-ink lg:min-h-10">
      <span className="grid size-8 shrink-0 place-items-center rounded-control bg-primary text-white">
        <FileText className="size-4" aria-hidden="true" />
      </span>
      CareerCraft AI
    </Link>
  );
}

function Navigation({ onSelect }) {
  return (
    <nav aria-label="Main" className="space-y-1">
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          onClick={onSelect}
          className={({ isActive }) =>
            `flex min-h-11 items-center gap-3 rounded-control px-3 text-sm font-medium lg:min-h-10 ${
              isActive ? 'bg-info-tint font-semibold text-info' : 'text-secondary hover:bg-canvas hover:text-ink'
            }`
          }
        >
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function AppLayout() {
  const { user, status, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const signedIn = status === 'signed_in' && user;
  const drawer = useRef(null);
  const menu = useRef(null);
  const closeMenu = useRef(null);
  const main = useRef(null);
  const context = pathname.startsWith('/tailored-resumes/') ? 'Tailored resume' :
    NAV.find(({ to }) => pathname === to || pathname.startsWith(to + '/'))?.label ?? 'Workspace';

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)');
    const closeOnDesktop = ({ matches }) => {
      if (matches && drawer.current?.open) {
        drawer.current.close();
        main.current?.focus();
      }
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  useEffect(() => {
    if (drawer.current?.open) {
      drawer.current.close();
      main.current?.focus();
    }
  }, [pathname]);

  function closeDrawer(event) {
    if (event) event.preventDefault();
    drawer.current.close();
    menu.current.focus();
  }

  async function signOut() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className={`min-h-screen ${
      signedIn ? 'lg:grid lg:grid-cols-[224px_minmax(0,1fr)]' : ''
    }`}>
      <a href="#workspace-content" className="sr-only z-50 rounded-control bg-surface p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      {signedIn && (
        <aside className="hidden h-screen border-r border-divider bg-surface p-4 lg:sticky lg:top-0 lg:block">
          <div className="mb-6 px-2"><Brand /></div>
          <Navigation />
        </aside>
      )}

      <div className="min-w-0">
        <header className="border-b border-divider bg-surface">
          <div className={`mx-auto flex min-h-16 items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 ${
            signedIn ? 'max-w-screen-2xl' : 'max-w-6xl'
          }`}>
            {signedIn ? (
              <>
                <Button ref={menu} variant="ghost" aria-haspopup="dialog" aria-controls="workspace-navigation" className="-ml-2 lg:hidden" onClick={() => {
                  drawer.current.showModal();
                  closeMenu.current.focus();
                }}>
                  <Menu className="size-4" aria-hidden="true" /> Menu
                </Button>
                <span className="min-w-0 truncate text-sm font-semibold text-ink">{context}</span>
                <div className="flex min-w-0 items-center gap-2 sm:gap-4">
                  <span className="hidden max-w-40 truncate text-sm text-secondary lg:inline" title={user.name}>{user.name}</span>
                  <span className="hidden sm:inline-flex"><ApiStatusBadge /></span>
                  <Button variant="ghost" aria-label="Sign out" onClick={signOut} className="-mr-2">
                    <LogOut className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Sign out</span>
                  </Button>
                </div>
              </>
            ) : (
              <><Brand /><ApiStatusBadge /></>
            )}
          </div>
        </header>
        <main id="workspace-content" ref={main} tabIndex={-1} className="mx-auto min-w-0 max-w-screen-2xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      {signedIn && (
        <dialog
          id="workspace-navigation"
          ref={drawer}
          aria-label="Workspace navigation"
          onCancel={closeDrawer}
          className="workspace-dialog fixed inset-y-0 left-0 m-0 h-dvh max-h-dvh w-72 max-w-[calc(100%-2rem)] overflow-y-auto rounded-none p-4 lg:hidden"
        >
          <div className="mb-5 flex items-center justify-between gap-1">
            <Brand />
            <Button ref={closeMenu} variant="ghost" aria-label="Close navigation" onClick={() => closeDrawer()}>
              <X className="size-5" aria-hidden="true" />
            </Button>
          </div>
          <Navigation onSelect={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if (event.currentTarget.getAttribute('aria-current') === 'page') closeDrawer();
          }} />
          <div className="mt-5 space-y-3 border-t border-divider px-3 pt-4">
            <p className="break-words text-sm text-secondary">{user.name}</p>
            <ApiStatusBadge />
          </div>
        </dialog>
      )}
    </div>
  );
}
