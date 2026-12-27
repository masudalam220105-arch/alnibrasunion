'use client';

import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useTheme, type ThemeMode } from '@/context/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
  variant?: 'default' | 'navbar' | 'sidebar';
}

export function ThemeToggle({ compact = false, variant = 'default' }: ThemeToggleProps) {
  const { theme, mounted, setTheme } = useTheme();

  const options: {
    value: ThemeMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  const containerClass =
    variant === 'sidebar'
      ? 'inline-flex items-center gap-0.5 p-1 rounded-lg bg-white/10 border border-white/15'
      : 'inline-flex items-center gap-0.5 p-1 rounded-lg bg-[#FFF7ED] dark:bg-[#1E293B] border border-[#EAD8C8] dark:border-[#4A1D2D]';

  return (
    <div
      role="group"
      aria-label="Theme preference"
      data-testid="theme-toggle"
      className={containerClass}
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = mounted ? theme === opt.value : opt.value === 'light';
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setTheme(opt.value)}
            aria-label={`${opt.label} theme`}
            aria-pressed={active}
            title={`Switch to ${opt.label} theme`}
            className={`relative press-scale inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? variant === 'sidebar'
                  ? 'text-[#1E293B] font-semibold'
                  : 'text-white dark:text-[#1E293B] font-semibold'
                : variant === 'sidebar'
                ? 'text-white/75 hover:text-white'
                : 'text-[#64748B] dark:text-[#CBD5E1] hover:text-[#1E293B] dark:hover:text-white'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`theme-pill-${variant}`}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className={`absolute inset-0 rounded-md shadow-xs ${
                  variant === 'sidebar'
                    ? 'bg-[#D4A72C]'
                    : 'bg-[#9F1239] dark:bg-[#D4A72C]'
                }`}
                aria-hidden="true"
              />
            )}
            <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" />
            {!compact && <span className="relative z-10">{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

interface FloatingThemeToggleProps {
  className?: string;
  onDarkSurface?: boolean;
}

/**
 * Floating dark/light mode toggle button for the navigation header & utility controls.
 */
export function FloatingThemeToggle({
  className = '',
  onDarkSurface = false,
}: FloatingThemeToggleProps) {
  const { resolvedTheme, mounted, toggleTheme } = useTheme();
  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileHover={{ y: -1, scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      data-testid="floating-theme-toggle"
      className={`relative inline-flex items-center justify-center gap-1.5 sm:gap-2 p-2 sm:px-3 sm:py-2 rounded-xl backdrop-blur-md border shadow-xs transition-colors shrink-0 cursor-pointer ${
        onDarkSurface
          ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
          : 'bg-white/95 dark:bg-[#1E293B]/95 border-[#EAD8C8] dark:border-[#4A1D2D] text-[#9F1239] dark:text-[#D4A72C] hover:border-[#9F1239]/45 dark:hover:border-[#D4A72C]'
      } ${className}`}
    >
      <span className="relative flex items-center justify-center w-4 h-4">
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="sun"
              initial={{ opacity: 0, rotate: -45, scale: 0.75 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 45, scale: 0.75 }}
              transition={{ duration: 0.16 }}
              className="inline-flex items-center justify-center"
            >
              <Sun className="w-4 h-4 text-[#D4A72C]" />
            </motion.span>
          ) : (
            <motion.span
              key="moon"
              initial={{ opacity: 0, rotate: 45, scale: 0.75 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: -45, scale: 0.75 }}
              transition={{ duration: 0.16 }}
              className="inline-flex items-center justify-center"
            >
              <Moon className={`w-4 h-4 ${onDarkSurface ? 'text-[#D4A72C]' : 'text-[#9F1239]'}`} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <span
        className={`hidden sm:inline text-xs font-semibold tracking-tight whitespace-nowrap ${
          onDarkSurface ? 'text-white' : 'text-[#1E293B] dark:text-[#FFF7ED]'
        }`}
      >
        {isDark ? 'Light' : 'Dark'}
      </span>
    </motion.button>
  );
}

/**
 * Global layout Floating Action Button (FAB) for manual light/dark mode toggling.
 */
export function FloatingThemeFab({ className = '' }: FloatingThemeToggleProps) {
  const { resolvedTheme, mounted, toggleTheme } = useTheme();
  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileHover={{ y: -2, scale: 1.05 }}
      whileTap={{ scale: 0.94 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      data-testid="floating-theme-fab"
      className={`fixed bottom-5 right-5 z-40 print:hidden inline-flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/95 dark:bg-[#1E293B]/95 backdrop-blur-md border border-[#EAD8C8] dark:border-[#4A1D2D] text-[#9F1239] dark:text-[#D4A72C] shadow-[0_8px_24px_-4px_rgba(88,28,45,0.25)] dark:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.72)] hover:border-[#9F1239]/50 dark:hover:border-[#D4A72C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239] dark:focus-visible:ring-[#D4A72C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF7ED] dark:focus-visible:ring-offset-[#14090E] transition-colors cursor-pointer ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="fab-sun"
            initial={{ opacity: 0, rotate: -45, scale: 0.75 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 45, scale: 0.75 }}
            transition={{ duration: 0.16 }}
            className="inline-flex items-center justify-center"
          >
            <Sun className="w-5 h-5 text-[#D4A72C]" />
          </motion.span>
        ) : (
          <motion.span
            key="fab-moon"
            initial={{ opacity: 0, rotate: 45, scale: 0.75 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: -45, scale: 0.75 }}
            transition={{ duration: 0.16 }}
            className="inline-flex items-center justify-center"
          >
            <Moon className="w-5 h-5 text-[#9F1239]" />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

export default ThemeToggle;
