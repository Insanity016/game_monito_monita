import { useState } from 'react';
import { supabase, usernameToEmail, USERNAME_RULE, cleanUsername, friendlyError } from '../lib/supabase.js';

/** Log in / Register screen. Only a username and a password. */
export default function Auth({ notice }) {
  const [mode, setMode] = useState('register');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setConfirm('');
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const name = cleanUsername(username);

    if (!USERNAME_RULE.test(name)) {
      setError('Username must be 3 to 20 letters, numbers, dots (.) or underscores (_). No spaces.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: usernameToEmail(name),
          password,
        });
        if (err) throw err;
        return; // App switches screens by itself once signed in.
      }

      // Register: check first, so we can show a clear message.
      const { data: game, error: gameErr } = await supabase.from('game').select('status').eq('id', 1).single();
      if (gameErr) throw gameErr;
      if (game.status !== 'lobby') {
        setError('Sorry, the draw has already started. New players can no longer join.');
        return;
      }
      const { data: taken, error: takenErr } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', name)
        .maybeSingle();
      if (takenErr) throw takenErr;
      if (taken) {
        setError('That username is already taken. Try another one, or log in if it is yours.');
        return;
      }

      const { data, error: err } = await supabase.auth.signUp({
        email: usernameToEmail(name),
        password,
        options: { data: { username: name } },
      });
      if (err) throw err;
      if (!data.session) {
        // Happens only if "Confirm email" is still ON in Supabase.
        setError(
          'Your account was created, but Supabase is asking for email confirmation. Ask the admin to turn off "Confirm email" in Supabase, then log in.',
        );
      }
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  const isRegister = mode === 'register';

  return (
    <main className="auth-page">
      <div className="hero">
        <div className="hero-icon">🎁</div>
        <h1>Monito Monita</h1>
        <p>Our Christmas name draw. Join, wait for the admin, then spin to find out who you got!</p>
      </div>

      <div className="card auth-card">
        {notice && <div className="alert alert-info">{notice}</div>}

        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={isRegister ? 'tab is-active' : 'tab'}
            onClick={() => switchMode('register')}
          >
            Join the game
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={!isRegister ? 'tab is-active' : 'tab'}
            onClick={() => switchMode('login')}
          >
            Log in
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span>Username</span>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. juan"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              maxLength={20}
              required
            />
            {isRegister && <small>This is the name everyone will see on the wheel.</small>}
          </label>

          <label className="field">
            <span>Password</span>
            <div className="input-wrap">
              <input
                className="input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                required
              />
              <button
                type="button"
                className="input-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>

          {isRegister && (
            <label className="field">
              <span>Confirm password</span>
              <input
                className="input"
                type={showPassword ? 'text' : 'password'}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Type it again"
                autoComplete="new-password"
                required
              />
            </label>
          )}

          {error && <div className="alert alert-error">{error}</div>}

          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Join the game 🎄' : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? (
            <>
              Already joined?{' '}
              <button type="button" className="link" onClick={() => switchMode('login')}>
                Log in
              </button>
            </>
          ) : (
            <>
              New here?{' '}
              <button type="button" className="link" onClick={() => switchMode('register')}>
                Join the game
              </button>
            </>
          )}
        </p>
      </div>
    </main>
  );
}
