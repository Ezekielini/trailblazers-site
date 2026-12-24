'use client';
import { useEffect, useState } from 'react';
import { db } from '../lib/supabase';
import Brand from './Brand';

export default function SiteHeader({ sub, onOpenEnquiry }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    db.auth.getUser().then(async ({ data }) => {
      if (!active) return;
      setUser(data.user || null);
      if (data.user) {
        const { data: p } = await db.from('profiles').select('name,role,status').eq('id', data.user.id).single();
        if (active) setProfile(p || null);
      }
    });
    const { data: subData } = db.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user || null);
      if (!session) setProfile(null);
    });
    return () => { active = false; subData.subscription.unsubscribe(); };
  }, []);

  const authed = !!user;
  const admin = profile?.role === 'admin' && profile?.status === 'active';

  return (
    <header className="site-header public-header">
      <div className="wrap nav">
        <Brand sub={sub} />
        <button
          className="menu-toggle"
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="navLinks"
          onClick={() => setOpen((v) => !v)}
        >Menu</button>
        <ul className={`nav-links${open ? ' open' : ''}`} id="navLinks" onClick={() => setOpen(false)}>
          <li><a href="/#about">About</a></li>
          <li><a href="/#founder">Founder</a></li>
          <li><a href="/#learning">Learning</a></li>
          <li><a href="/#books">Books</a></li>
          <li><a href="/camp-out">Camp Out</a></li>
          <li><a href="/#faq">FAQ</a></li>
          <li className="mobile-invite"><a href="/join">Request an invite</a></li>
        </ul>
        <div className="nav-cta">
          {authed ? (
            <>
              <a className="btn btn-ghost" href={admin ? '/admin' : '/portal'}>{admin ? 'Founder dashboard' : 'My portal'}</a>
              <a className="btn btn-outline btn-sm" href="/login" data-signout>Sign out</a>
            </>
          ) : (
            <>
              <a className="btn btn-ghost" href="/login">Sign in</a>
              <button className="btn btn-primary btn-sm" type="button" onClick={onOpenEnquiry || (() => { location.href = '/join'; })}>
                Request an invite
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
