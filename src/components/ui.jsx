import { useEffect, useMemo } from 'react';

/** Yes/No pop-up for important actions (start, reset, remove). */
export function ConfirmDialog({ title, children, confirmLabel = 'Yes', danger = false, busy, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  return (
    <div className="modal-backdrop" onClick={() => !busy && onCancel()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <div className="modal-body">{children}</div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={danger ? 'btn btn-danger' : 'btn btn-primary'}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Small message that slides in at the top and hides by itself. */
export function Toast({ message, onDone }) {
  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(onDone, 5000);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div className="toast" role="status" onClick={onDone}>
      {message}
    </div>
  );
}

const CONFETTI_COLORS = ['#c8102e', '#f2b705', '#14915f', '#fdf8ee', '#e0283f', '#ffe08a'];

/** Falling confetti for the big reveal. */
export function Confetti({ pieces = 90 }) {
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        duration: 2.4 + Math.random() * 2,
        size: 6 + Math.random() * 7,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: Math.random() > 0.6,
        drift: (Math.random() - 0.5) * 160,
      })),
    [pieces],
  );
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <span
          key={i}
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: b.round ? b.size : b.size * 0.45,
            background: b.color,
            borderRadius: b.round ? '50%' : 2,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.duration}s`,
            '--drift': `${b.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

/** Gentle snow in the background. */
export function Snow({ flakes = 36 }) {
  const list = useMemo(
    () =>
      Array.from({ length: flakes }, () => ({
        left: Math.random() * 100,
        size: 2 + Math.random() * 4,
        duration: 9 + Math.random() * 12,
        delay: -Math.random() * 20,
        opacity: 0.25 + Math.random() * 0.5,
      })),
    [flakes],
  );
  return (
    <div className="snow" aria-hidden="true">
      {list.map((f, i) => (
        <span
          key={i}
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

export function TopBar({ username, role, onSignOut }) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-icon">🎄</span>
        <span className="brand-name">Monito Monita</span>
      </div>
      <div className="topbar-user">
        <span className="user-chip">
          {role === 'admin' ? '👑 Admin' : `🙂 ${username}`}
        </span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onSignOut}>
          Log out
        </button>
      </div>
    </header>
  );
}

export function Loading({ text = 'Loading…' }) {
  return (
    <div className="center-screen">
      <div className="spinner" />
      <p className="on-dark">{text}</p>
    </div>
  );
}
