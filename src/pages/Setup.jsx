/** Shown only when the Supabase keys are missing, so the site never shows a blank page. */
export default function Setup() {
  return (
    <div className="center-screen">
      <div className="card narrow">
        <div className="hero-icon small">🔌</div>
        <h2>Almost ready: connect Supabase</h2>
        <p className="muted">The website is running, but it is not connected to the database yet.</p>
        <ol className="steps">
          <li>
            Follow <b>docs/SUPABASE-SETUP.md</b> to create the free database.
          </li>
          <li>
            Add these two values:
            <ul>
              <li>
                <code>VITE_SUPABASE_URL</code>
              </li>
              <li>
                <code>VITE_SUPABASE_KEY</code>
              </li>
            </ul>
            On your computer, put them in a file named <code>.env.local</code>. On Vercel, add them under{' '}
            <b>Settings → Environment Variables</b>.
          </li>
          <li>Restart the site (on Vercel: Redeploy).</li>
        </ol>
      </div>
    </div>
  );
}
