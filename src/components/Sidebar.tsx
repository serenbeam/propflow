import { NavLink } from 'react-router-dom';
import { signOut } from '../lib/auth';

const links = [
  { to: '/', label: 'Dashboard' },
  { to: '/campaigns', label: 'Campaigns' },
  { to: '/ai', label: 'AI Caption' },
  { to: '/leads', label: 'Leads' },
];

export function Sidebar() {
  return (
    <aside className="flex w-60 min-h-screen flex-col bg-[var(--color-navy)] text-white">
      <div className="px-6 py-6 text-lg font-semibold">PropFlow</div>
      <nav className="flex-1 space-y-1 px-3">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === '/'}
            className={({ isActive }) =>
              `block rounded px-3 py-2 ${
                isActive
                  ? 'bg-[var(--color-teal)] text-white'
                  : 'hover:bg-white/10'
              }`
            }
          >
            {l.label}
          </NavLink>
        ))}
      </nav>
      <button
        onClick={() => {
          void signOut();
        }}
        className="m-3 rounded px-3 py-2 text-left hover:bg-white/10"
      >
        Sign out
      </button>
    </aside>
  );
}
