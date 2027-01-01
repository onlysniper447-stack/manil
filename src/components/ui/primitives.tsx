"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, X } from "lucide-react";

export function ManilLogo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Manil mark">
      <rect x="1" y="1" width="34" height="34" rx="8" fill="#102236" stroke="rgba(126, 196, 234, 0.35)" strokeWidth="1.25" />
      <path d="M10 24.5V12.4C10 11.7 10.82 11.32 11.36 11.76L18 17.25L24.64 11.76C25.18 11.32 26 11.7 26 12.4V24.5" stroke="#7EC4EA" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="18" cy="23.5" r="2.1" fill="#3DCDC0" />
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
  const base = "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer select-none whitespace-nowrap";
  const sizes: Record<ButtonSize, string> = {
    sm: "px-2.5 py-1.5 text-xs",
    md: "px-3.5 py-2 text-sm",
  };
  const variants: Record<ButtonVariant, string> = {
    primary: "manil-btn-primary",
    shield: "bg-[var(--shield-emerald-dim)] text-[var(--shield-emerald)] border border-[#3DCDC0]/30 hover:bg-[#3DCDC0]/18 hover:border-[#3DCDC0]/45",
    secondary: "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]",
    ghost: "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.05]",
    danger: "bg-[var(--danger-coral-dim)] text-[var(--danger-coral)] border border-[#F87171]/25 hover:bg-[#F87171]/18",
  };
  return (
    <button className={[base, sizes[size], variants[variant], className].filter(Boolean).join(" ")} {...props}>
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={["rounded-xl manil-surface", className].filter(Boolean).join(" ")}>{children}</div>;
}

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={["w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-sky)] focus:bg-[#0b1828] transition-colors", className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}

type BadgeTone = "neutral" | "shield" | "sand" | "danger" | "warn";

export function Badge({ children, tone = "neutral", className = "" }: { children: React.ReactNode; tone?: BadgeTone; className?: string }) {
  const tones: Record<BadgeTone, string> = {
    neutral: "bg-white/[0.04] text-[var(--text-secondary)] border-[var(--border-subtle)]",
    shield: "bg-[var(--shield-emerald-dim)] text-[var(--shield-emerald)] border-[#3DCDC0]/25",
    sand: "bg-[var(--accent-sky-dim)] text-[var(--accent-sky)] border-[#7EC4EA]/25",
    danger: "bg-[var(--danger-coral-dim)] text-[var(--danger-coral)] border-[#F87171]/25",
    warn: "bg-[var(--warn-amber-dim)] text-[var(--warn-amber)] border-[#F5B942]/25",
  };
  return (
    <span className={["inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap", tones[tone], className].filter(Boolean).join(" ")}>
      {children}
    </span>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={["rounded-md manil-skeleton", className].filter(Boolean).join(" ")} aria-hidden="true" />;
}

export function CopyChip({ value, label, className = "" }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const short = value.length > 22 ? value.slice(0, 10) + "…" + value.slice(-6) : value;
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
      className={["inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-input)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-2.5 py-1 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer", className].filter(Boolean).join(" ")}
      title={value}
      aria-label={"Copy " + (label ?? short)}
    >
      <span>{label ?? short}</span>
      {copied ? <Check className="w-3 h-3 text-[#3DCDC0]" /> : <Copy className="w-3 h-3 opacity-65" />}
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
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030912]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <div>
            <h3 id="modal-title" className="text-base font-semibold tracking-tight text-[var(--text-primary)]">{title}</h3>
            {subtitle && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon: React.ReactNode; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-7 px-5 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-input)]">
      <div className="w-9 h-9 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] mb-2.5">
        {icon}
      </div>
      <p className="text-sm font-medium text-[var(--text-primary)]">{title}</p>
      <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
