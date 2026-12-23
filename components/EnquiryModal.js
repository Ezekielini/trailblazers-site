'use client';
import { useState, useEffect } from 'react';
import { db } from '../lib/supabase';

export default function EnquiryModal({ show, onClose }) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!show) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [show, onClose]);

  if (!show) return null;

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSending(true);
    const form = Object.fromEntries(new FormData(e.target));
    const { error } = await db.from('applications').insert({
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      age_range: form.age,
      city: form.city?.trim() || null,
      why: form.why.trim(),
      source: form.source?.trim() || null,
    });
    setSending(false);
    if (error) return setError(error.message);
    setDone(true);
  }

  return (
    <div className="modal show" aria-hidden="false" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="enquiryTitle">
        <div className="modal-head">
          <div>
            <div className="eyebrow">Request an invitation</div>
            <h2 id="enquiryTitle">Join The Trailblazers</h2>
            <p className="muted" style={{ margin: '6px 0 0' }}>Free membership, by invitation, for ages 16+. Tell us a little about yourself.</p>
          </div>
          <button className="close-btn" type="button" onClick={onClose} aria-label="Close">×</button>
        </div>
        {done ? (
          <div>
            <div className="callout"><strong>Request received.</strong> The founder will review it personally. Next, create your account so we can welcome you as soon as you’re approved.</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
              <a className="btn btn-primary" href="/join">Create your account</a>
              <button className="btn btn-outline" type="button" onClick={onClose}>Back to site</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="form-grid">
              <div className="field"><label htmlFor="enqName">Full name</label><input id="enqName" name="name" required placeholder="Your full name" /></div>
              <div className="field"><label htmlFor="enqEmail">Email address</label><input id="enqEmail" name="email" type="email" required placeholder="you@example.com" /></div>
              <div className="field"><label htmlFor="enqAge">Age range</label>
                <select id="enqAge" name="age" required defaultValue="">
                  <option value="">Select...</option>
                  <option>16–17</option><option>18–24</option><option>25–34</option><option>35+</option>
                </select>
              </div>
              <div className="field"><label htmlFor="enqCity">City / Country</label><input id="enqCity" name="city" placeholder="e.g. Lagos, Nigeria" /></div>
              <div className="field full"><label htmlFor="enqWhy">Why do you want to join The Trailblazers?</label><textarea id="enqWhy" name="why" required placeholder="A few lines about what you hope to learn or become..." /></div>
              <div className="field full"><label htmlFor="enqHow">How did you hear about The Trailblazers?</label><input id="enqHow" name="source" placeholder="Instagram, YouTube, a friend, etc." /></div>
            </div>
            <div className="notice" style={{ margin: '6px 0 16px' }}>By submitting, you confirm you are 16 or older and you understand membership is free, by invitation, and reviewed by the founder. Your request is stored securely and never shown publicly.</div>
            {error && <p className="help" style={{ color: 'var(--danger)' }} role="alert">{error}</p>}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn btn-primary" type="submit" disabled={sending}>{sending ? 'Sending…' : 'Submit request'}</button>
              <button className="btn btn-outline" type="button" onClick={onClose}>Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
