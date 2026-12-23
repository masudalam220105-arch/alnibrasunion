'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from 'motion/react';
import { Check, Loader2 } from 'lucide-react';

export const ALNIBRAS_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function subscribeFinePointer(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getFinePointerSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function useFinePointer(): boolean {
  return useSyncExternalStore(subscribeFinePointer, getFinePointerSnapshot, () => false);
}

/**
 * Root MotionConfig wrapper honoring prefers-reduced-motion automatically.
 */
export function PortalMotionConfig({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/**
 * Fixed 2.5px brand accent bar rendered at the top edge of the viewport without continuous scroll listeners.
 */
export function ScrollProgressBar() {
  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#064E3B] via-[#D4AF37] to-[#064E3B] z-[60] pointer-events-none"
    />
  );
}

interface SectionRevealProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  delay?: number;
}

/**
 * Scroll-triggered section entrance animation (transform + opacity only, never blocks tall sections).
 */
export function SectionReveal({
  children,
  className = '',
  id,
  delay = 0,
}: SectionRevealProps) {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) {
    return (
      <section id={id} className={className}>
        {children}
      </section>
    );
  }
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.4, delay, ease: ALNIBRAS_EASE }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

/**
 * Container coordinating crisp staggered grid item reveals without scroll-blocking opacity traps.
 */
export function StaggerGrid({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 'some' }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.045,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Individual staggered grid item using transform + opacity only.
 */
export function StaggerItem({
  children,
  className = '',
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) {
    return (
      <div onClick={onClick} className={className}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      onClick={onClick}
      variants={{
        hidden: { opacity: 0, y: 10 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.34, ease: ALNIBRAS_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Interactive card combining subtle GPU hover lift, hover shine sweep, and crisp press feedback.
 */
export function InteractiveCard({
  children,
  className = '',
  onClick,
  shine = false,
  spotlight = false,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  tilt?: boolean;
  spotlight?: boolean;
  shine?: boolean;
}) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <motion.div
      onClick={onClick}
      whileHover={!shouldReduceMotion && (onClick || shine || spotlight) ? { y: -3 } : undefined}
      whileTap={!shouldReduceMotion && onClick ? { scale: 0.99 } : undefined}
      transition={{ duration: 0.18, ease: ALNIBRAS_EASE }}
      className={`relative overflow-hidden ${spotlight ? 'hover-glow' : ''} ${
        shine ? 'hover-shine' : ''
      } ${className}`}
    >
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

/**
 * Smooth entrance wrapper for Admin & Student workspace tab views (zero click delay).
 */
export function TabTransitionView({
  tabKey,
  children,
  className = '',
}: {
  tabKey: string;
  children: React.ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      key={tabKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: ALNIBRAS_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Lightweight press-responsive CTA wrapper without JS mousemove/spring overhead.
 */
export function MagneticAction({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`inline-block transition-transform duration-150 active:scale-[0.98] ${className}`}>
      {children}
    </div>
  );
}

interface RippleSpec {
  id: number;
  x: number;
  y: number;
  size: number;
}

interface RippleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  shine?: boolean;
  loading?: boolean;
  success?: boolean;
  className?: string;
}

/**
 * Button with crisp click-press scale, coordinate-origin radial ripple,
 * optional hover shine sweep, and loading/success micro-feedback.
 */
export function RippleButton({
  children,
  shine = true,
  loading = false,
  success = false,
  className = '',
  onClick,
  disabled,
  type = 'button',
  ...rest
}: RippleButtonProps) {
  const shouldReduceMotion = useReducedMotion();
  const [ripples, setRipples] = useState<RippleSpec[]>([]);
  const nextId = useRef(0);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!shouldReduceMotion && !disabled && !loading) {
      const rect = e.currentTarget.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX ? e.clientX - rect.left - size / 2 : rect.width / 2 - size / 2;
      const y = e.clientY ? e.clientY - rect.top - size / 2 : rect.height / 2 - size / 2;
      const id = ++nextId.current;
      setRipples((prev) => [...prev.slice(-3), { id, x, y, size }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 600);
    }
    if (onClick) onClick(e);
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={handleClick}
      className={`relative overflow-hidden press-scale ${shine ? 'hover-shine' : ''} ${className}`}
      {...rest}
    >
      {ripples.map((rp) => (
        <span
          key={rp.id}
          aria-hidden="true"
          style={{
            left: rp.x,
            top: rp.y,
            width: rp.size,
            height: rp.size,
          }}
          className="pointer-events-none absolute rounded-full bg-white/30 animate-ripple"
        />
      ))}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : success ? (
          <Check className="w-3.5 h-3.5 shrink-0" />
        ) : null}
        {children}
      </span>
    </button>
  );
}

/**
 * Smooth text entrance animation supporting slide-up, slide-down, blur reveal, or fade.
 */
export function TextReveal({
  children,
  variant = 'slide-up',
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  variant?: 'slide-up' | 'slide-down' | 'blur' | 'fade';
  delay?: number;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) {
    return <span className={`inline-block ${className}`}>{children}</span>;
  }
  const initialY = variant === 'slide-up' ? 10 : variant === 'slide-down' ? -10 : 0;
  return (
    <motion.span
      initial={{ opacity: 0, y: initialY }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: ALNIBRAS_EASE }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.span>
  );
}

/**
 * Crisp immediate kicker text (zero interval scramble churn on initial paint).
 */
export function TextScramble({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  return <span className={className}>{text}</span>;
}

/**
 * Animated metallic emerald/gold shimmer text span for highlight labels.
 */
export function GradientText({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <span className={`animate-text-shimmer ${className}`}>{children}</span>;
}

/**
 * Smooth numeric count-up with tabular numerals for statistics and treasury summaries.
 * Updates strictly inside requestAnimationFrame to avoid synchronous setState in effects.
 */
export function AnimatedCounter({
  value,
  formatter,
  className = '',
}: {
  value: number;
  formatter?: (val: number) => string;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const target = Number.isFinite(value) ? value : 0;
    const start = Number.isFinite(prevRef.current) ? prevRef.current : 0;
    if (shouldReduceMotion || start === target) {
      prevRef.current = target;
      return;
    }

    let rafId = 0;
    const duration = 380;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (target - start) * eased);
      setDisplayValue(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = target;
        setDisplayValue(target);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      prevRef.current = target;
    };
  }, [value, shouldReduceMotion]);

  const shown = shouldReduceMotion ? value : displayValue;
  return (
    <span className={`tabular-nums ${className}`}>
      {formatter ? formatter(shown) : shown}
    </span>
  );
}

/**
 * Fast-decoding image wrapper with lightweight background surface.
 */
export function ShimmerImage({
  src,
  alt,
  className = '',
  containerClassName = '',
}: {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
}) {
  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#E5EAE6]/50 dark:bg-[#102922] ${containerClassName}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className={className}
      />
    </div>
  );
}

/**
 * Lightweight subtle radial glow backdrop (zero continuous animation or blur-3xl paint cost).
 */
export function AmbientBackground({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.12),transparent_48%)] ${className}`}
    />
  );
}

/**
 * Lightweight frame container without heavy per-card scroll listeners.
 */
export function ParallaxLayer({
  children,
  className = '',
}: {
  children: React.ReactNode;
  offset?: number;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

/**
 * Animated accordion panel for expandable details across portal lists.
 */
export function AccordionContent({
  open,
  children,
}: {
  open: boolean;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: ALNIBRAS_EASE }}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
