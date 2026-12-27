import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_KEY;

/** False until the two Supabase values are set (see .env.example). */
export const isConfigured = Boolean(url && key);

export const supabase = isConfigured ? createClient(url, key) : null;

/*
 * Supabase signs people in by email, but players only pick a username.
 * Behind the scenes "juan" becomes "juan@monito-monita.app".
 * No email is ever sent to it.
 */
export const EMAIL_DOMAIN = 'monito-monita.app';
export const usernameToEmail = (username) => `${username}@${EMAIL_DOMAIN}`;

/** Same rule as the database: 3-20 letters, numbers, dots or underscores. */
export const USERNAME_RULE = /^[a-z0-9_.]{3,20}$/;
export const cleanUsername = (value) => value.trim().toLowerCase();

/** Turns Supabase error messages into plain words for players. */
export function friendlyError(err) {
  const m = err?.message || String(err || '');
  if (/Invalid login credentials/i.test(m)) return 'Wrong username or password.';
  if (/already registered|already exists|duplicate key/i.test(m)) return 'That username is already taken.';
  if (/Database error saving new user/i.test(m))
    return 'Could not create the account. The draw may have already started. Please ask the admin.';
  if (/Password should be at least/i.test(m)) return 'Password must be at least 6 characters.';
  if (/rate limit|too many/i.test(m)) return 'Too many attempts. Please wait a minute and try again.';
  if (/Email not confirmed/i.test(m))
    return 'Supabase is still asking for email confirmation. The admin must turn off "Confirm email" in Supabase.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Cannot reach the server. Check your internet connection.';
  return m || 'Something went wrong. Please try again.';
}
