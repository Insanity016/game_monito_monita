import { useCallback, useEffect, useState } from 'react';
import { supabase, friendlyError } from '../lib/supabase.js';
import { useGame } from '../lib/useGame.js';
import Wheel from '../components/Wheel.jsx';
import { ConfirmDialog, Loading, Toast, TopBar } from '../components/ui.jsx';
import { ErrorScreen } from './Player.jsx';

const MIN_PLAYERS = 3;

const formatTime = (iso) =>
  new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/**
 * The admin's control room: who joined, the big START button,
 * the hidden list of pairs, remove a player, reset the game.
 */
export default function Admin({ profile, onSignOut }) {
  const { players, game, loaded, error, reload } = useGame();
  const [pairs, setPairs] = useState([]);
  const [showPairs, setShowPairs] = useState(false);
  const [dialog, setDialog] = useState(null); // 'start' | 'reset' | { remove: player }
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const clearToast = useCallback(() => setToast(''), []);

  const started = game?.status === 'started';
  const enough = players.length >= MIN_PLAYERS;

  // Load all pairs (only the admin is allowed to read them).
  useEffect(() => {
    setShowPairs(false);
    if (!started) {
      setPairs([]);
      return undefined;
    }
    let cancelled = false;
    supabase
      .from('draws')
      .select('giver_id, receiver_id')
      .then(({ data, error: err }) => {
        if (cancelled) return;
        if (err) setToast(friendlyError(err));
        else setPairs(data);
      });
    return () => {
      cancelled = true;
    };
  }, [started, game?.started_at]);

  async function run(action, successMessage) {
    setBusy(true);
    const { error: err } = await action();
    setBusy(false);
    setDialog(null);
    if (err) setToast(`⚠️ ${friendlyError(err)}`);
    else setToast(successMessage);
    reload();
  }

  const startDraw = () => run(() => supabase.rpc('start_draw'), '🎉 The draw has started! Players can now spin.');
  const resetGame = () => run(() => supabase.rpc('reset_game'), 'The game was reset. The lobby is open again.');
  const removePlayer = (player) =>
    run(() => supabase.rpc('remove_player', { p_player_id: player.id }), `${player.username} was removed.`);

  async function copyInvite() {
    const link = window.location.origin;
    try {
      await navigator.clipboard.writeText(link);
      setToast('Invite link copied! Paste it in your group chat.');
    } catch {
      window.prompt('Copy this link and send it to the players:', link);
    }
  }

  if (!loaded) return error ? <ErrorScreen message={error} onSignOut={onSignOut} /> : <Loading />;

  const nameOf = (id) => players.find((p) => p.id === id)?.username ?? '(removed)';
  const sortedPairs = [...pairs].sort((a, b) => nameOf(a.giver_id).localeCompare(nameOf(b.giver_id)));

  return (
    <div className="page page-wide">
      <TopBar username={profile.username} role="admin" onSignOut={onSignOut} />
      <Toast message={toast} onDone={clearToast} />

      <div className="admin-grid">
        {/* Left: control panel */}
        <div className="admin-col">
          <section className="card">
            <div className="card-head">
              <h2>Admin control</h2>
              <span className={started ? 'pill pill-green' : 'pill pill-gold'}>
                {started ? '● Draw started' : '● Lobby open'}
              </span>
            </div>

            <div className="stats">
              <div className="stat">
                <span className="stat-num">{players.length}</span>
                <span className="stat-label">players joined</span>
              </div>
              <div className="stat">
                <span className="stat-num">{started ? pairs.length : '—'}</span>
                <span className="stat-label">pairs drawn</span>
              </div>
            </div>

            {!started ? (
              <div className="start-zone">
                <button
                  type="button"
                  className="start-btn"
                  disabled={!enough}
                  onClick={() => setDialog('start')}
                >
                  START
                </button>
                <p className="muted center">
                  {enough
                    ? 'When everyone has joined, press START. Nobody can join after that.'
                    : `Waiting for players: at least ${MIN_PLAYERS} are needed (${players.length} so far).`}
                </p>
                <button type="button" className="btn btn-gold" onClick={copyInvite}>
                  🔗 Copy invite link
                </button>
              </div>
            ) : (
              <div className="start-zone">
                <div className="started-badge">✅ Started {game.started_at && formatTime(game.started_at)}</div>
                <p className="muted center">Every player can now open the site and tap SPIN to see their monito/monita.</p>
                <button type="button" className="btn btn-danger-outline" onClick={() => setDialog('reset')}>
                  ↺ Reset game
                </button>
              </div>
            )}
          </section>

          {started && (
            <section className="card">
              <div className="card-head">
                <h3>Who drew whom</h3>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowPairs((v) => !v)}>
                  {showPairs ? '🙈 Hide pairs' : '👀 Show pairs'}
                </button>
              </div>
              {!showPairs ? (
                <p className="muted">
                  The pairs are hidden so you don't spoil your own surprise. Tap <b>Show pairs</b> only if you need
                  to check.
                </p>
              ) : (
                <ul className="pairs">
                  {sortedPairs.map((pair) => (
                    <li key={pair.giver_id}>
                      <span className="pair-name">{nameOf(pair.giver_id)}</span>
                      <span className="pair-arrow">🎁 →</span>
                      <span className="pair-name">{nameOf(pair.receiver_id)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section className="card">
            <div className="card-head">
              <h3>Players</h3>
              <span className="pill">{players.length}</span>
            </div>
            {players.length === 0 ? (
              <p className="muted">No one has joined yet. Send the invite link to your group.</p>
            ) : (
              <ul className="player-list">
                {players.map((p, i) => (
                  <li key={p.id}>
                    <span className="player-num">{i + 1}</span>
                    <span className="player-name">{p.username}</span>
                    <span className="player-time">{formatTime(p.created_at)}</span>
                    {!started && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setDialog({ remove: p })}
                        aria-label={`Remove ${p.username}`}
                      >
                        Remove
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {started && <p className="mini">To remove someone, reset the game first.</p>}
          </section>
        </div>

        {/* Right: the live wheel */}
        <div className="admin-col">
          <section className="wheel-panel">
            <h3 className="on-dark">Live wheel</h3>
            <Wheel names={players.map((p) => p.username)} />
            <p className="on-dark small center">Names appear here the moment someone joins.</p>
          </section>
        </div>
      </div>

      {dialog === 'start' && (
        <ConfirmDialog
          title="Start the draw?"
          confirmLabel="Yes, START!"
          busy={busy}
          onConfirm={startDraw}
          onCancel={() => setDialog(null)}
        >
          <p>
            This draws names for all <b>{players.length} players</b> at once. Nobody gets their own name.
          </p>
          <p>After this, new players can no longer join.</p>
        </ConfirmDialog>
      )}

      {dialog === 'reset' && (
        <ConfirmDialog
          title="Reset the game?"
          confirmLabel="Yes, reset"
          danger
          busy={busy}
          onConfirm={resetGame}
          onCancel={() => setDialog(null)}
        >
          <p>This deletes the current draw and opens the lobby again.</p>
          <p>
            Players stay registered, but everyone will get a <b>new</b> monito/monita when you press START again.
          </p>
        </ConfirmDialog>
      )}

      {dialog?.remove && (
        <ConfirmDialog
          title={`Remove ${dialog.remove.username}?`}
          confirmLabel="Yes, remove"
          danger
          busy={busy}
          onConfirm={() => removePlayer(dialog.remove)}
          onCancel={() => setDialog(null)}
        >
          <p>Their account is deleted and their name leaves the wheel. They can register again while the lobby is open.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
