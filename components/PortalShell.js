'use client';
import { useEffect, useRef, useState } from 'react';
import Brand from './Brand';

const links = [
  ['#dashboard', 'Dashboard'], ['#pathway', 'My pathway'], ['#bookshelf', 'My bookshelf'],
  ['#teachings', 'Audio & video'], ['#reflections', 'Reflection journal'],
  ['#assignments', 'Assignments'], ['#progress', 'My progress'],
  ['#sessions', 'Sessions'], ['#inbox', 'Inbox'], ['#profile', 'Profile & settings'],
];

export default function PortalShell({ member, children }) {
  const [drawer, setDrawer] = useState(false);
  const [account, setAccount] = useState(false);
  const [active, setActive] = useState('#dashboard');
  const accountRef = useRef(null);
  const initials = (member.name || 'TB').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();

  useEffect(() => {
    const update = () => { setActive(location.hash || '#dashboard'); setDrawer(false); };
    const outside = e => { if (!accountRef.current?.contains(e.target)) setAccount(false); };
    const escape = e => { if (e.key === 'Escape') { setDrawer(false); setAccount(false); } };
    update();
    window.addEventListener('hashchange', update);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('hashchange', update);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, []);

  const avatar = <span className="portal-avatar">{member.avatar_display_url
    ? <img src={member.avatar_display_url} alt="" /> : initials}</span>;
  return <>
    <header className="site-header portal-header">
      <div className="wrap nav">
        <button type="button" className="portal-menu-toggle" aria-label="Open navigation" aria-expanded={drawer} aria-controls="member-sidebar" onClick={() => { setDrawer(v => !v); setAccount(false); }}>Menu</button>
        <Brand sub="MEMBER PORTAL" href="/portal#dashboard" />
        <div className="portal-account" ref={accountRef}>
          <button type="button" className="portal-account-button" aria-label="Account menu" aria-expanded={account} onClick={() => { setAccount(v => !v); setDrawer(false); }}>
            {avatar}<span className="portal-account-name">{member.name || 'Member'}</span><span aria-hidden="true">⌄</span>
          </button>
          {account && <div className="portal-account-menu">
            <strong>{member.name || 'Member'}</strong>
            <a href="#profile" onClick={() => setAccount(false)}>My profile</a>
            <a href="#dashboard" onClick={() => setAccount(false)}>Dashboard</a>
            <a href="#inbox" onClick={() => setAccount(false)}>Inbox</a>
            {member.role === 'admin' && <a href="/admin">Founder dashboard</a>}
            <a href="/">Public site</a>
            <a href="/" data-signout>Sign out</a>
          </div>}
        </div>
      </div>
    </header>
    <div className="app portal-app">
      {drawer && <button className="portal-backdrop" aria-label="Close navigation" onClick={() => setDrawer(false)} />}
      <aside id="member-sidebar" className={'sidebar portal-sidebar' + (drawer ? ' is-open' : '')}>
        <div className="side-user"><strong>{member.name || 'Trailblazer'}</strong><span>Member · The Trailblazers</span></div>
        <nav aria-label="Member navigation"><ul className="side-nav">
          {links.map(([href, label]) => <li key={href}><a className={active === href ? 'active' : ''} aria-current={active === href ? 'location' : undefined} href={href} onClick={() => { setActive(href); setDrawer(false); }}>{label}</a></li>)}
        </ul></nav>
      </aside>
      {children}
    </div>
  </>;
}