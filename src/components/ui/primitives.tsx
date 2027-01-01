"use client";

import React, { useState } from "react";
import { Check, Copy, X } from "lucide-react";

export function ManilLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Manil mark"
    >
      <defs>
        <linearGradient id="manil-bg" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#173552" />
          <stop offset="100%" stopColor="#0C1C2E" />
        </linearGradient>
        <linearGradient id="manil-stroke" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(126, 196, 234, 0.55)" />
          <stop offset="100%" stopColor="rgba(255, 255, 255, 0.1)" />
        </linearGradient>
        <linearGradient id="manil-m" x1="9" y1="10" x2="27" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9AD4F2" />
          <stop offset="100%" stopColor="#4AA3D4" />
        </linearGradient>
      </defs>
      <rect
        x="1.25"
        y="1.25"
        width="33.5"
        height="33.5"
        rx="9.5"
        fill="url(#manil-bg)"
        stroke="url(#manil-stroke)"
        strokeWidth="1.25"
      />
      <path
        d="M9.75 24.5V12.4C9.75 11.65 10.62 11.24 11.2 11.72L18 17.35L24.8 11.72C25.38 11.24 26.25 11.65 26.25 12.4V24.5"
        stroke="url(#manil-m)"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="23.5" r="2.2" fill="#3DCDC0" />
      <circle cx="18" cy="23.5" r="4.2" fill="rgba(61, 205, 192, 0.18)" />
    </svg>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "shield";
type ButtonSize = "sm" | "md";

export function Button({
  children,
  variant = "secondary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  const base =
    "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-all duration-150 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer select-none";
  const sizes: Record<ButtonSize, string> = {
    sm: "px-2.5 py-1.5 text-xs",
    md: "px-3.5 py-2 text-sm",
  };
  const variants: Record<ButtonVariant, string> = {
    primary: "manil-btn-primary",
    shield:
      "bg-[#3DCDC0]/12 text-[#3DCDC0] border border-[#3DCDC0]/30 hover:bg-[#3DCDC0]/20 hover:border-[#3DCDC0]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
    secondary:
      "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]",
    ghost:
      "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.05]",
    danger:
      "bg-[#F87171]/12 text-[#F87171] border border-[#F87171]/25 hover:bg-[#F87171]/20",
  };

  return (
    <button
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl manil-surface ${className}`}>
      {children}
    </div>
  );
}

export function Input({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-xl bg-[#081522] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)] focus:outline-none focus:border-[#7EC4EA]/55 focus:bg-[#0C1C2E] transition-all ${className}`}
      {...props}
    />
  );
}

type BadgeTone = "neutral" | "shield" | "sand" | "danger" | "warn";

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  const tones: Record<BadgeTone, string> = {
    neutral: "bg-white/[0.045] text-[var(--text-secondary)] border-white/[0.08]",
    shield: "bg-[var(--shield-emerald-dim)] text-[var(--shield-emerald)] border-[#3DCDC0]/25",
    sand: "bg-[var(--accent-sand-dim)] text-[var(--accent-sand)] border-[#7EC4EA]/25",
    danger: "bg-[var(--danger-coral-dim)] text-[var(--danger-coral)] border-[#F87171]/25",
    warn: "bg-[var(--warn-amber-dim)] text-[var(--warn-amber)] border-[#F5B942]/25",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`rounded-md manil-skeleton ${className}`} aria-hidden="true" />;
}

export function CopyChip({
  value,
  label,
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const short =
    value.length > 22 ? `${value.slice(0, 10)}…${value.slice(-6)}` : value;

  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
      className={`inline-flex items-center gap-1.5 rounded-lg bg-white/[0.035] hover:bg-white/[0.075] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-2.5 py-1 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all active:scale-[0.98] cursor-pointer ${className}`}
      title={value}
      aria-label={`Copy ${label ?? short}`}
    >
      <span>{label ?? short}</span>
      {copied ? (
        <Check className="w-3 h-3 text-[#3DCDC0]" />
      ) : (
        <Copy className="w-3 h-3 opacity-55" />
      )}
    </button>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl manil-surface border border-[var(--border-strong)] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)] overflow-hidden manil-reveal">
        <div className="flex items-start justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-white/[0.015]">
          <div>
            <h3 id="modal-title" className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-8 px-5 rounded-xl border border-dashed border-[var(--border-strong)] bg-white/[0.012]">
      <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] mb-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
        {icon}
      </div>
      <p className="text-sm font-medium text-[var(--text-primary)]">{title}</p>
      <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
