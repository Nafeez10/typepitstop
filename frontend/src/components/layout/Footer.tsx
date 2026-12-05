import { Palette } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePreferences } from '@/context/PreferencesContext';

const Footer = () => {
  const { theme, isFocusDimmed } = usePreferences();

  return (
    <footer
      className={`mx-auto mt-auto flex w-full max-w-5xl flex-col items-center gap-4 px-4 py-6 text-xs text-[var(--tp-subtext)] transition-opacity duration-300 ${
        isFocusDimmed ? 'opacity-10' : 'opacity-100'
      }`}
    >
      <div className="flex flex-wrap items-center justify-center gap-2">
        <kbd className="rounded bg-[var(--tp-bg-subtle)] px-2 py-0.5 font-mono-typing text-[11px] text-[var(--tp-text)]">
          tab
        </kbd>
        <span>+</span>
        <kbd className="rounded bg-[var(--tp-bg-subtle)] px-2 py-0.5 font-mono-typing text-[11px] text-[var(--tp-text)]">
          enter
        </kbd>
        <span>— restart test</span>
      </div>

      <div className="flex w-full flex-wrap items-center justify-between gap-3 text-[11px]">
        <span>TypePitStop • Max 4 players per pit race • Guest cookie session</span>
        <Link
          to="/settings"
          className="inline-flex items-center gap-1.5 text-[var(--tp-subtext)] transition-colors hover:text-[var(--tp-accent)]"
        >
          <Palette className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="lowercase">{theme.label}</span>
        </Link>
      </div>
    </footer>
  );
};

export default Footer;
