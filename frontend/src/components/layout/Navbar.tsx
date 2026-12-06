import type { ComponentPropsWithoutRef } from 'react';
import { Flag, Keyboard, LogIn, LogOut, Palette, Settings, User as UserIcon } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import BrandLogo from '@/components/common/BrandLogo';
import { Button } from '@/components/ui/button';
import { GlideSelect } from '@/components/ui/glide-select';
import { PillNav, type PillNavItem } from '@/components/ui/pill-nav';
import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';

interface RouterPillLinkProps extends Omit<ComponentPropsWithoutRef<typeof Link>, 'to'> {
  href?: string;
}

const RouterPillLink = ({ href = '/', ...props }: RouterPillLinkProps) => (
  <Link to={href} {...props} />
);

const NAV_ITEMS: readonly PillNavItem[] = [
  {
    label: 'Solo',
    href: '/',
    icon: <Keyboard aria-hidden="true" />,
    ariaLabel: 'Solo Practice',
  },
  {
    label: 'Pit Race',
    href: '/race',
    icon: <Flag aria-hidden="true" />,
    ariaLabel: 'Pit Race Rooms',
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: <Settings aria-hidden="true" />,
    ariaLabel: 'Settings and themes',
  },
];

const Navbar = () => {
  const { isAuthenticated, displayName, logout } = useAuth();
  const { themeId, allThemes, isFocusDimmed, setThemeId } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();

  const activeNavHref = location.pathname.startsWith('/room/')
    ? '/race'
    : location.pathname;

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

        <PillNav
          items={NAV_ITEMS}
          activeHref={activeNavHref}
          linkComponent={RouterPillLink}
          theme="tp"
          size="sm"
          surface="solid"
          itemStyle="plain"
          hoverEffect="glide"
          indicator="pill"
          collapse="never"
          ariaLabel="Primary navigation"
          className={`transition-opacity duration-300 ${
            isFocusDimmed ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        />
      </div>

      <div
        className={`flex items-center gap-3 transition-opacity duration-300 ${
          isFocusDimmed ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <div className="hidden items-center gap-1.5 sm:flex">
          <Palette className="h-3.5 w-3.5 text-[var(--tp-subtext)]" aria-hidden="true" />
          <label htmlFor="theme-selector" className="sr-only">
            Color theme
          </label>
          <GlideSelect
            id="theme-selector"
            ariaLabel="Color theme"
            value={themeId}
            onChange={(nextThemeId) => setThemeId(nextThemeId)}
            options={allThemes.map((themeOption) => ({
              value: themeOption.id,
              textValue: themeOption.label,
              tag: themeOption.isCustom ? 'custom' : undefined,
              label: (
                <span className="inline-flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-block size-2.5 shrink-0 rounded-full border border-[var(--tp-border)]"
                    style={{ backgroundColor: themeOption.accent }}
                  />
                  <span>{themeOption.label}</span>
                </span>
              ),
            }))}
            size="md"
            radius={10}
            menuWidth={210}
            align="right"
          />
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
