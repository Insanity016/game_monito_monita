import { Component, useCallback, useEffect, useState } from 'react';
import { isConfigured, supabase, friendlyError } from './lib/supabase.js';
import Auth from './pages/Auth.jsx';
import Player, { ErrorScreen } from './pages/Player.jsx';
import Admin from './pages/Admin.jsx';
import Setup from './pages/Setup.jsx';
import { Loading, Snow } from './components/ui.jsx';

export default function App() {
  return (
    <>
      <Snow />
      <CrashGuard>{isConfigured ? <Main /> : <Setup />}</CrashGuard>
    </>
  );
}

/** If anything unexpected breaks, show a reload button instead of a blank page. */
class CrashGuard extends Component {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <div className="center-screen">
        <div className="card narrow">
          <h2>Oops, something went wrong</h2>
          <p className="muted">Please reload the page. Your account and the draw are safe.</p>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}

/** Picks the screen: not logged in -> Auth, admin -> Admin, everyone else -> Player. */
function Main() {
  const [session, setSession] = useState(undefined); // undefined = still checking
  const [profile, setProfile] = useState(undefined); // undefined = loading, null = none
  const [profileError, setProfileError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;

  useEffect(() => {
    setProfileError('');
    if (!userId) {
      setProfile(null);
      return undefined;
    }
    let cancelled = false;
    setProfile(undefined);
    supabase
      .from('profiles')
      .select('id, username, is_admin')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setProfile(null);
          setProfileError(friendlyError(error));
        } else if (!data) {
          setProfile(null);
          setNotice('Your account was removed by the admin. You can join again while the lobby is open.');
          supabase.auth.signOut();
        } else {
          setNotice('');
          setProfile(data);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const signOut = useCallback(() => supabase.auth.signOut(), []);
  const onRemoved = useCallback(() => {
    setNotice('Your account was removed by the admin. You can join again while the lobby is open.');
    supabase.auth.signOut();
  }, []);

  if (session === undefined) return <Loading />;
  if (!session) return <Auth notice={notice} />;
  if (profileError) return <ErrorScreen message={profileError} onSignOut={signOut} />;
  if (!profile) return <Loading />;
  if (profile.is_admin) return <Admin profile={profile} onSignOut={signOut} />;
  return <Player profile={profile} onSignOut={signOut} onRemoved={onRemoved} />;
}
