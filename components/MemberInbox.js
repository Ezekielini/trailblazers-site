'use client';
import { useEffect, useState } from 'react';

export default function MemberInbox({ announcements, memberId }) {
  const [read, setRead] = useState([]);
  const storageKey = 'trailblazers:read-announcements:' + memberId;
  useEffect(() => {
    try { setRead(JSON.parse(localStorage.getItem(storageKey) || '[]')); }
    catch { setRead([]); }
  }, [storageKey]);
  function markRead(id) {
    const next = [...new Set([...read, id])];
    setRead(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
  }
  const unread = announcements.filter(a => !read.includes(a.id)).length;
  return <section className="panel" id="inbox">
    <div className="panel-head"><h2>Inbox</h2><span className="status pending">{unread} unread</span></div>
    {announcements.length ? <div className="list">{announcements.map(a =>
      <div className="list-row" key={a.id}>
        <div><div className="title">{a.title}</div><div>{a.body}</div><div className="meta">{new Date(a.created_at).toLocaleDateString()}</div></div>
        {!read.includes(a.id) && <button type="button" className="btn btn-outline btn-sm" onClick={() => markRead(a.id)}>Mark read</button>}
      </div>
    )}</div> : <div className="empty">No announcements yet.</div>}
  </section>;
}