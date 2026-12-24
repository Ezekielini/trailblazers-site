'use client';
import { useState, useEffect } from 'react';
import { db } from '../../lib/supabase';
import Brand from '../../components/Brand';

export default function Login() {
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    db.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: p } = await db.from('profiles').select('role,status').eq('id', data.user.id).single();
      if (p?.status === 'active') location.href = p.role === 'admin' ? '/admin' : '/portal';
      else if (p) setMsg('Your account is waiting for admin approval. You can open /portal to see your waiting screen.');
    });
  }, []);

  async function submit(e) {
    e.preventDefault();
    setErr(''); setMsg(''); setBusy(true);
    const { email, password } = Object.fromEntries(new FormData(e.target));
    const { data, error } = await db.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setBusy(false);
    if (error) {
      if (/email not confirmed/i.test(error.message)) return setErr('Your email is not confirmed yet. Ask the admin to approve/confirm your account, then try signing in again.');
      if (/rate limit/i.test(error.message)) return setErr('Too many attempts right now. Please wait a moment and try again.');
      return setErr(error.message);
    }
    const { data: p } = await db.from('profiles').select('role,status').eq('id', data.user.id).single();
    if (p?.status === 'active') {
      location.href = p.role === 'admin' ? '/admin' : '/portal';
    } else {
      setMsg('Signed in, but your membership is still pending admin approval. Open /portal to see your waiting screen.');
    }
  }

  return (
    <main className="auth-wrap" style={{ minHeight: '100vh', padding: '40px 20px' }}>
      <div className="auth-card">
        <Brand sub="MEMBER PORTAL" />
        <h1>Welcome back.</h1>
        <p className="muted">Sign in to your personal learning space.</p>
        <form onSubmit={submit} style={{ marginTop: 22 }}>
          <div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" required placeholder="you@example.com" autoComplete="email" /></div>
          <div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" required placeholder="Your password" autoComplete="current-password" /></div>
          <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%', marginTop: 6 }}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginTop: 16, fontSize: '.88rem' }}>
          <a href="/join" style={{ color: 'var(--gold-2)', fontWeight: 700 }}>Request an invitation →</a>
          <a href="/reset-password" className="muted">Forgot password?</a>
        </div>
        <p style={{ borderTop: '1px solid var(--line)', marginTop: 20, paddingTop: 14, fontSize: '.84rem' }}>
          <a href="/" className="muted">← Back to the public site</a>
        </p>
        {msg && <div className="callout" style={{ marginTop: 12 }} role="status">{msg}</div>}
        {err && <div className="notice" style={{ marginTop: 12, color: 'var(--danger)' }} role="alert">{err}</div>}
      </div>
    </main>
  );
}
