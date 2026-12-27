import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, friendlyError } from '../lib/supabase.js';
import { useGame } from '../lib/useGame.js';
import Wheel from '../components/Wheel.jsx';
import { Confetti, Loading, Toast, TopBar } from '../components/ui.jsx';

/**
 * What a player sees.
 * Lobby: the wheel with everyone's names, waiting for the admin.
 * Started: SPIN, then their own monito/monita (and nobody else's).
 */
export default function Player({ profile, onSignOut, onRemoved }) {
  const { players, game, loaded, error } = useGame();
  const wheelRef = useRef(null);
  const [receiverId, setReceiverId] = useState(null);
  const [drawState, setDrawState] = useState('none'); // none | loading | ready | missing
  const [phase, setPhase] = useState('idle'); // idle | spinning | revealed
  const [hidden, setHidden] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [toast, setToast] = useState('');
  const clearToast = useCallback(() => setToast(''), []);

  const started = game?.status === 'started';
  const revealKey = started ? `mm-revealed:${game.started_at}:${profile.id}` : '';
  const receiverIndex = players.findIndex((p) => p.id === receiverId);
  const receiver = receiverIndex >= 0 ? players[receiverIndex] : null;

  // The admin removed this player.
  useEffect(() => {
    if (loaded && !players.some((p) => p.id === profile.id)) onRemoved();
  }, [loaded, players, profile.id, onRemoved]);

  // Tell the player when the admin starts or resets the game.
  const prevStatus = useRef(null);
  useEffect(() => {
    const now = game?.status;
    if (prevStatus.current === 'lobby' && now === 'started') setToast('🎉 The admin started the draw! Tap SPIN.');
    if (prevStatus.current === 'started' && now === 'lobby') setToast('The admin reset the game. Waiting for a new draw…');
    prevStatus.current = now ?? null;
  }, [game?.status]);

  // Fetch this player's own draw once the game has started.
  useEffect(() => {
    setPhase('idle');
    setConfetti(false);
    setHidden(false);
    if (!started) {
      setReceiverId(null);
      setDrawState('none');
      return undefined;
    }
    let cancelled = false;
    setDrawState('loading');
    supabase
      .from('draws')
      .select('receiver_id')
      .eq('giver_id', profile.id)
      .maybeSingle()
      .then(({ data, error: err }) => {
        if (cancelled) return;
        if (err) {
          setToast(friendlyError(err));
          setDrawState('missing');
          return;
        }
        setReceiverId(data?.receiver_id ?? null);
        setDrawState(data ? 'ready' : 'missing');
      });
    return () => {
      cancelled = true;
    };
  }, [started, game?.started_at, profile.id]);

  // Already spun before (on this phone)? Show the result straight away.
  useEffect(() => {
    if (drawState === 'ready' && receiverIndex >= 0 && phase === 'idle' && localStorage.getItem(revealKey)) {
      setPhase('revealed');
      requestAnimationFrame(() => wheelRef.current?.showAt(receiverIndex));
    }
  }, [drawState, receiverIndex, phase, revealKey]);

  async function handleSpin() {
    if (receiverIndex < 0 || phase === 'spinning') return;
    setConfetti(false);
    setHidden(false);
    setPhase('spinning');
    await wheelRef.current.spin(receiverIndex);
    localStorage.setItem(revealKey, '1');
    setPhase('revealed');
    setConfetti(true);
    setTimeout(() => setConfetti(false), 5000);
  }

  if (!loaded) return error ? <ErrorScreen message={error} onSignOut={onSignOut} /> : <Loading />;

  const names = players.map((p) => p.username);
  const canSpin = started && drawState === 'ready' && receiverIndex >= 0 && phase !== 'spinning';

  return (
    <div className="page page-narrow">
      <TopBar username={profile.username} onSignOut={onSignOut} />
      <Toast message={toast} onDone={clearToast} />
      {confetti && <Confetti />}

      <section className="status-card">
        {!started && (
          <>
            <h2>
              Waiting for the admin<span className="dots" />
            </h2>
            <p>You're in! The draw starts when the admin presses START. Keep this page open.</p>
          </>
        )}
        {started && phase === 'idle' && drawState === 'ready' && (
          <>
            <h2>The draw has started! 🎉</h2>
            <p>Tap the big SPIN button to find out who your monito/monita is.</p>
          </>
        )}
        {started && phase === 'spinning' && (
          <>
            <h2>
              Spinning<span className="dots" />
            </h2>
            <p>Who will it be?</p>
          </>
        )}
        {started && drawState === 'loading' && <h2>Getting your draw…</h2>}
        {started && drawState === 'missing' && (
          <>
            <h2>You're not in this draw</h2>
            <p>The draw happened without you. Please ask the admin to reset and start it again.</p>
          </>
        )}
        {phase === 'revealed' && receiver && (
          <div className="result">
            <p className="result-label">Your Monito / Monita is</p>
            <button
              type="button"
              className={hidden ? 'result-name is-hidden' : 'result-name'}
              onClick={() => setHidden((h) => !h)}
              title={hidden ? 'Tap to show' : 'Tap to hide'}
            >
              {receiver.username}
            </button>
            <p className="result-hint">
              🤫 Keep it a secret until the party! Tap the name to {hidden ? 'show' : 'hide'} it.
            </p>
          </div>
        )}
      </section>

      <Wheel ref={wheelRef} names={names} idle={phase === 'idle'} highlight={phase === 'revealed' ? receiverIndex : -1} />

      <div className="spin-area">
        {phase === 'revealed' ? (
          <button type="button" className="btn btn-ghost-light" onClick={handleSpin}>
            ↻ Spin again (same result)
          </button>
        ) : (
          <button type="button" className={canSpin ? 'spin-btn is-ready' : 'spin-btn'} onClick={handleSpin} disabled={!canSpin}>
            {phase === 'spinning' ? '…' : 'SPIN'}
          </button>
        )}
        {!started && <p className="on-dark small">The SPIN button unlocks when the admin starts the game.</p>}
      </div>

      <section className="card">
        <div className="card-head">
          <h3>Players</h3>
          <span className="pill">{players.length} joined</span>
        </div>
        <ul className="chips">
          {players.map((p) => (
            <li key={p.id} className={p.id === profile.id ? 'chip is-me' : 'chip'}>
              {p.username}
              {p.id === profile.id && ' (you)'}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ErrorScreen({ message, onSignOut }) {
  return (
    <div className="center-screen">
      <div className="card narrow">
        <h2>Something went wrong</h2>
        <p className="muted">{message}</p>
        <div className="row">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Try again
          </button>
          <button type="button" className="btn btn-ghost" onClick={onSignOut}>
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}

export { ErrorScreen };
