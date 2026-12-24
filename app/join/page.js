'use client';
import { useState } from 'react';
import { db } from '../../lib/supabase';
import Brand from '../../components/Brand';

export default function Join() {
  const [step, setStep] = useState(1);
  const [details, setDetails] = useState(null);
  const [created, setCreated] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function requestInvite(e) {
    e.preventDefault();
    setErr(''); setBusy(true);
    const form = Object.fromEntries(new FormData(e.target));
    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      age_range: form.age,
      city: form.city?.trim() || null,
      why: form.why.trim(),
      source: form.source?.trim() || null,
    };
    const { error } = await db.from('applications').insert(payload);
    setBusy(false);
    if (error) return setErr(error.message);
    setDetails(payload);
    setCreated(null);
    setStep(2);
  }

  async function createAccount(e) {
    e.preventDefault();
    setErr(''); setBusy(true);
    const form = Object.fromEntries(new FormData(e.target));
    const { data, error } = await db.auth.signUp({
      email: details.email,
      password: form.password,
      options: { data: { name: details.name, age_range: details.age_range, city: details.city } },
    });
    setBusy(false);
    if (error) {
      if (/rate limit/i.test(error.message)) {
        return setErr('Email sending is temporarily limited. If you already sent your request, wait a little and try again — the admin approves accounts directly, so no confirmation email is needed once email confirmation is switched off in Supabase.');
      }
      if (/already registered|already been registered/i.test(error.message)) {
        return setErr('An account already exists for this email. Please sign in instead.');
      }
      return setErr(error.message);
    }
    const identities = data?.user?.identities?.length ?? 1;
    const existing = !!data?.user && identities === 0 && !data?.session;
    setCreated({ email: details.email, session: !!data?.session, existing });
    setStep(3);
  }

  return (
    <main className="auth-wrap" style={{ minHeight: '100vh', padding: '40px 20px' }}>
      <div className="auth-card">
        <Brand sub="LEARN • GROW • BECOME" />
        <div className="eyebrow">Free &amp; by invitation · 16+</div>
        <h1>Begin the journey.</h1>

        {step === 1 && (
          <>
            <p className="muted">Tell us a little about yourself. The founder reviews every request personally.</p>
            <form onSubmit={requestInvite} style={{ marginTop: 18 }}>
              <div className="field"><label htmlFor="name">Full name</label><input id="name" name="name" required placeholder="Your full name" /></div>
              <div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" required placeholder="you@example.com" /></div>
              <div className="field"><label htmlFor="age">Age range</label>
                <select id="age" name="age" required defaultValue="">
                  <option value="">Select...</option>
                  <option>16–17</option><option>18–24</option><option>25–34</option><option>35+</option>
                </select>
              </div>
              <div className="field"><label htmlFor="city">City / Country</label><input id="city" name="city" placeholder="e.g. Lagos, Nigeria" /></div>
              <div className="field"><label htmlFor="why">Why do you want to join?</label><textarea id="why" name="why" required placeholder="A few lines about what you hope to learn or become..." /></div>
              <div className="field"><label htmlFor="source">How did you hear about The Trailblazers?</label><input id="source" name="source" placeholder="Instagram, YouTube, a friend, etc." /></div>
              <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'Submitting…' : 'Submit invitation request'}</button>
            </form>
            <p style={{ fontSize: '.84rem', marginTop: 14 }}><a href="/login" className="muted">Already have an account? Sign in →</a></p>
          </>
        )}

        {step === 2 && (
          <>
            <div className="callout" style={{ marginTop: 18 }}><strong>Request received.</strong> Now create your account for <strong>{details.email}</strong>. The founder reviews every request personally and activates approved members directly.</div>
            <form onSubmit={createAccount} style={{ marginTop: 18 }}>
              <div className="field"><label htmlFor="pw">Choose a password (8+ characters)</label><input id="pw" name="password" type="password" minLength={8} required placeholder="Create a password" autoComplete="new-password" /></div>
              <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'Creating…' : 'Create my account'}</button>
            </form>
          </>
        )}

        {step === 3 && created && (
          created.existing ? (
            <>
              <div className="callout" style={{ marginTop: 18 }}>
                <strong>This email already has an account.</strong> Sign in instead — if you already requested an invitation, the admin will approve your access there.
              </div>
              <a className="btn btn-primary" href="/login" style={{ marginTop: 16 }}>Go to sign in</a>
            </>
          ) : created.session ? (
            <>
              <div className="callout" style={{ marginTop: 18 }}>
                <strong>Account created.</strong> You’re signed in as <strong>{created.email}</strong>. No email confirmation is needed — your invitation is now with the admin. Once the admin approves you, your portal will unlock automatically.
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
                <a className="btn btn-primary" href="/portal">Open my portal</a>
                <a className="btn btn-outline" href="/login">Sign in page</a>
              </div>
              <p className="muted" style={{ fontSize: '.84rem', marginTop: 12 }}>While you wait, the portal shows a “waiting for approval” screen. Check back after the admin approves you.</p>
            </>
          ) : (
            <>
              <div className="callout" style={{ marginTop: 18 }}>
                <strong>Almost there.</strong> Check your email to confirm your address (including spam if needed). After confirmation, the admin will review your request and activate your access. <em>(If email confirmation is later turned off in Supabase, you can skip this step.)</em>
              </div>
              <a className="btn btn-primary" href="/login" style={{ marginTop: 16 }}>Go to sign in</a>
            </>
          )
        )}

        {err && <div className="notice" style={{ marginTop: 14, color: 'var(--danger)' }} role="alert">{err}</div>}
        <p style={{ borderTop: '1px solid var(--line)', marginTop: 22, paddingTop: 14, fontSize: '.84rem' }}>
          <a href="/" className="muted">← Back to the public site</a>
        </p>
      </div>
    </main>
  );
}
