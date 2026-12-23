'use client';
import { useState, useEffect } from 'react';
import { db } from '../../lib/supabase';
import Brand from '../../components/Brand';

export default function ResetPassword() {
  const [mode, setMode] = useState('request');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes('type=recovery')) setMode('set');
    const { data } = db.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setMode('set');
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function request(e) {
    e.preventDefault();
    setErr(''); setBusy(true);
    const { email } = Object.fromEntries(new FormData(e.target));
    const { error } = await db.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: location.origin + '/reset-password',
    });
    setBusy(false);
    if (error) return setErr(error.message);
    setMsg('If an account exists for that email, a password reset link has been sent.');
  }

  async function update(e) {
    e.preventDefault();
    setErr(''); setBusy(true);
    const { password } = Object.fromEntries(new FormData(e.target));
    const { error } = await db.auth.updateUser({ password });
    setBusy(false);
    if (error) return setErr(error.message);
    setMsg('Password updated. You can now sign in.');
    setMode('done');
  }

  return (
    <main className="auth-wrap" style={{ minHeight: '100vh', padding: '40px 20px' }}>
      <div className="auth-card">
        <Brand sub="ACCOUNT RECOVERY" />
        <h1>{mode === 'set' ? 'Set a new password' : 'Reset your password'}</h1>
        <p className="muted">We’ll send a secure link to your email address.</p>
        {(mode === 'request' || mode === 'done') && (
          <form onSubmit={request} style={{ marginTop: 18 }}>
            <div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" required placeholder="you@example.com" /></div>
            <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'Sending…' : 'Send reset link'}</button>
          </form>
        )}
        {mode === 'set' && (
          <form onSubmit={update} style={{ marginTop: 18 }}>
            <div className="field"><label htmlFor="pw">New password (8+ characters)</label><input id="pw" name="password" type="password" minLength={8} required placeholder="New password" autoComplete="new-password" /></div>
            <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'Saving…' : 'Update password'}</button>
          </form>
        )}
        {msg && <div className="callout" style={{ marginTop: 14 }} role="status">{msg}</div>}
        {err && <div className="notice" style={{ marginTop: 14, color: 'var(--danger)' }} role="alert">{err}</div>}
        <p style={{ borderTop: '1px solid var(--line)', marginTop: 22, paddingTop: 14, fontSize: '.84rem' }}><a href="/login" className="muted">← Back to sign in</a></p>
      </div>
    </main>
  );
}
