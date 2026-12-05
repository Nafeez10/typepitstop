import { Flag, Keyboard, LogIn, LogOut, Palette, Settings, User as UserIcon } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import BrandLogo from '@/components/common/BrandLogo';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';

const Navbar = () => {
  const { isAuthenticated, displayName, logout } = useAuth();
  const { themeId, allThemes, isFocusDimmed, setThemeId } = usePreferences();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out. You are now racing as a guest.');
    navigate('/');
  };

  return (
    <header className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-4 px-6 py-6 sm:px-12">
      <div className="flex items-center gap-5">
        <Link
          to="/"
          aria-label="TypePitStop Home"
          className={`flex items-center text-[var(--tp-logo)] no-underline transition-opacity duration-300 ${
            isFocusDimmed ? 'opacity-35' : 'opacity-100'
          }`}
        >
          <BrandLogo className="h-8 w-auto sm:h-9" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className={`flex items-center gap-1 transition-opacity duration-300 ${
            isFocusDimmed ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <NavLink
            to="/"
            end
            title="Solo Practice"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'text-[var(--tp-accent)]'
                  : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
              }`
            }
          >
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Solo</span>
          </NavLink>
          <NavLink
            to="/race"
            title="Pit Race Rooms"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'text-[var(--tp-accent)]'
                  : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
              }`
            }
          >
            <Flag className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Pit Race</span>
          </NavLink>
          <NavLink
            to="/settings"
            title="Settings & Custom Themes"
            aria-label="Settings and themes"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'text-[var(--tp-accent)]'
                  : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
              }`
            }
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Settings</span>
          </NavLink>
        </nav>
      </div>

      <div
        className={`flex items-center gap-3 transition-opacity duration-300 ${
          isFocusDimmed ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <div className="hidden items-center gap-1.5 rounded-lg bg-[var(--tp-bg-subtle)] px-2.5 py-1.5 sm:flex">
          <Palette className="h-3.5 w-3.5 text-[var(--tp-subtext)]" aria-hidden="true" />
          <label htmlFor="theme-selector" className="sr-only">
            Color theme
          </label>
          <select
            id="theme-selector"
            value={themeId}
            onChange={(event) => setThemeId(event.target.value)}
            className="cursor-pointer bg-transparent text-xs font-medium text-[var(--tp-text)] outline-none"
          >
            {allThemes.map((themeOption) => (
              <option
                key={themeOption.id}
                value={themeOption.id}
                className="bg-[#0b0b0d] text-[#e4e4e7]"
              >
                {themeOption.label}
              </option>
            ))}
          </select>
        </div>

        {isAuthenticated ? (
          <div className="flex items-center gap-2">
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--tp-bg-subtle)] px-3 py-1.5 text-sm font-medium text-[var(--tp-text)] transition-colors hover:text-[var(--tp-accent)]"
            >
              <UserIcon className="h-4 w-4 text-[var(--tp-accent)]" aria-hidden="true" />
              <span>{displayName}</span>
            </Link>
            <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span
              className="hidden rounded-lg bg-[var(--tp-bg-subtle)] px-2.5 py-1.5 font-mono-typing text-xs text-[var(--tp-subtext)] md:inline-block"
              title="Guest session identified via browser cookie"
            >
              <strong className="text-[var(--tp-text)]">{displayName}</strong>
            </span>
            <Link to="/login">
              <Button variant="secondary" size="sm">
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Sign In
              </Button>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
