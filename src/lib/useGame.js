import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase, friendlyError } from './supabase.js';

/**
 * Live game data shared by every screen: the players (names on the wheel)
 * and the game status (lobby or started). Updates by itself when someone
 * joins, is removed, or the admin presses START or RESET.
 */
export function useGame() {
  const [profiles, setProfiles] = useState([]);
  const [game, setGame] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [p, g] = await Promise.all([
      supabase.from('profiles').select('id, username, is_admin, created_at').order('created_at'),
      supabase.from('game').select('status, started_at').eq('id', 1).single(),
    ]);
    const failed = p.error || g.error;
    if (failed) {
      setError(friendlyError(failed));
      return;
    }
    setError('');
    setProfiles(p.data);
    setGame(g.data);
    setLoaded(true);
  }, []);

  useEffect(() => {
    load();

    // Live updates from Supabase.
    const channel = supabase
      .channel(`game-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'game' }, () => load())
      .subscribe();

    // Phones drop the live connection when the screen is off, so refresh
    // when the page comes back, and every 20 seconds as a safety net.
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    const timer = setInterval(load, 20000);

    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(timer);
    };
  }, [load]);

  // The admin account is not a player and is not on the wheel.
  const players = useMemo(() => profiles.filter((p) => !p.is_admin), [profiles]);

  return { players, game, loaded, error, reload: load };
}
