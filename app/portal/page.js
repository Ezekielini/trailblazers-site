'use client';
import { useEffect, useState, useCallback } from 'react';
import { db } from '../../lib/supabase';
import Brand from '../../components/Brand';

const empty = { me: null, items: [], chapters: [], chDone: [], done: [], reflections: [], pathways: [], pathwayItems: [], myPathways: [], assignments: [], submissions: [], announcements: [], sessions: [] };

export default function Portal() {
  const [d, setD] = useState(empty);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [refl, setRefl] = useState({ item_id: '', body: '', submitted: false });
  const [sub, setSub] = useState({ assignment_id: '', body: '', file: null });
  const [nameEdit, setNameEdit] = useState('');

  const load = useCallback(async () => {
    const { data: { user } } = await db.auth.getUser();
    if (!user) return (location.href = '/login');
    const [p, i, ch, chd, pr, re, pa, pi, mp, as, su, an, se] = await Promise.all([
      db.from('profiles').select().eq('id', user.id).single(),
      db.from('items').select().order('sort_order').order('created_at'),
      db.from('chapters').select().order('sort_order'),
      db.from('chapter_progress').select().eq('user_id', user.id),
      db.from('progress').select().eq('user_id', user.id),
      db.from('reflections').select().eq('user_id', user.id).order('created_at', { ascending: false }),
      db.from('pathways').select().eq('published', true),
      db.from('pathway_items').select(),
      db.from('member_pathways').select().eq('user_id', user.id),
      db.from('assignments').select().eq('published', true).order('created_at'),
      db.from('assignment_submissions').select().eq('user_id', user.id),
      db.from('announcements').select().eq('published', true).order('created_at', { ascending: false }),
      db.from('sessions').select().eq('published', true).order('starts_at'),
    ]);
    let me = p.data;
    if (me?.avatar_url && !String(me.avatar_url).startsWith('http')) {
      const signed = await db.storage.from('member-files').createSignedUrl(me.avatar_url, 3600);
      me = { ...me, avatar_display_url: signed.data?.signedUrl || '', avatar_path: me.avatar_url };
    } else {
      me = { ...me, avatar_display_url: me?.avatar_url || '', avatar_path: me?.avatar_url || '' };
    }
    setD({
      me, items: i.data || [], chapters: ch.data || [], chDone: (chd.data || []).map(x => x.chapter_id),
      done: (pr.data || []).map(x => x.item_id), reflections: re.data || [],
      pathways: pa.data || [], pathwayItems: pi.data || [], myPathways: mp.data || [],
      assignments: as.data || [], submissions: su.data || [], announcements: an.data || [], sessions: se.data || [],
    });
    setNameEdit(p.data?.name || '');
    return user;
  }, []);

  useEffect(() => { load(); }, [load]);

  const flash = (m, isErr = false) => { setMsg(isErr ? '' : m); setErr(isErr ? m : ''); };

  async function markComplete(item_id) {
    const { error } = await db.from('progress').upsert({ item_id }, { onConflict: 'user_id,item_id' });
    if (error) return flash(error.message, true);
    flash('Marked complete. Remember to add a reflection so your progress is honest.');
    load();
  }

  async function saveReflection(e) {
    e.preventDefault();
    const { error } = await db.from('reflections').insert({
      item_id: refl.item_id,
      body: refl.body.trim(),
      shared: refl.submitted,
      status: refl.submitted ? 'submitted' : 'private',
    });
    if (error) return flash(error.message, true);
    setRefl({ item_id: '', body: '', submitted: false });
    flash('Reflection saved.');
    load();
  }

  async function submitAssignment(e) {
    e.preventDefault();
    const payload = { assignment_id: sub.assignment_id, body: sub.body.trim() };
    if (sub.file) {
      const path = `submissions/${d.me.id}/${Date.now()}-${sub.file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const up = await db.storage.from('member-files').upload(path, sub.file);
      if (up.error) return flash(up.error.message, true);
      payload.file_path = path;
    }
    const { error } = await db.from('assignment_submissions').upsert(payload, { onConflict: 'assignment_id,user_id' });
    if (error) return flash(error.message, true);
    setSub({ assignment_id: '', body: '', file: null });
    flash('Assignment submitted.');
    load();
  }

  async function downloadBook(item) {
    if (!item.storage_path) return flash('No download file has been added for this title yet.');
    const { data, error } = await db.storage.from('member-files').createSignedUrl(item.storage_path, 120);
    if (error) return flash(error.message, true);
    window.open(data.signedUrl, '_blank');
  }

  async function saveName(e) {
    e.preventDefault();
    const { error } = await db.from('profiles').update({ name: nameEdit.trim() }).eq('id', d.me.id);
    if (error) return flash(error.message, true);
    flash('Profile updated.'); load();
  }

  async function uploadAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return flash('Please choose an image file.', true);
    if (file.size > 3 * 1024 * 1024) return flash('Please use an image under 3 MB.', true);
    const path = `avatars/${d.me.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
    const up = await db.storage.from('member-files').upload(path, file, { upsert: true });
    if (up.error) return flash(up.error.message, true);
    const { error } = await db.from('profiles').update({ avatar_url: path }).eq('id', d.me.id);
    if (error) return flash(error.message, true);
    flash('Profile picture updated.');
    load();
  }

  async function closeAccount() {
    if (!confirm('Request account closure? Your access will be paused and the founder will be notified.')) return;
    const { error } = await db.from('profiles').update({ status: 'inactive' }).eq('id', d.me.id);
    if (error) return flash(error.message, true);
    await db.auth.signOut();
    location.href = '/';
  }

  if (!d.me) return <main className="auth-wrap" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}><div className="auth-card">Loading your learning space…</div></main>;
  if (d.me.status !== 'active') {
    return <main className="auth-wrap" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <div className="auth-card">
        <Brand sub="MEMBER PORTAL" />
        <h1>Welcome, {d.me.name || 'Trailblazer'}.</h1>
        <div className="callout"><strong>Your account is waiting for activation.</strong> The founder reviews invitation requests personally. Once approved, your full library and pathway will appear here automatically.</div>
        <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
          <a className="btn btn-outline" href="/" data-signout>Sign out</a>
          <a className="btn btn-ghost" href="/camp-out">View Camp Out gallery</a>
        </div>
      </div>
    </main>;
  }

  const itemsById = Object.fromEntries(d.items.map(x => [x.id, x]));
  const chaptersByItem = d.chapters.reduce((m, c) => ((m[c.item_id] ||= []).push(c), m), {});
  const books = d.items.filter(x => x.type === 'book');
  const teachings = d.items.filter(x => x.type !== 'book');
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const totalCh = d.chapters.length;
  const overallPct = pct(d.chDone.length + d.done.filter(id => itemsById[id]?.type !== 'book').length, totalCh + teachings.length);
  const activePathway = d.pathways.find(p => d.myPathways.some(mp => mp.pathway_id === p.id)) || d.pathways[0];
  const pathwayIds = activePathway ? d.pathwayItems.filter(x => x.pathway_id === activePathway.id).sort((a, b) => a.sort_order - b.sort_order).map(x => x.item_id) : [];
  const orderedItems = [...pathwayIds.map(id => itemsById[id]).filter(Boolean), ...d.items.filter(x => !pathwayIds.includes(x.id))];
  const initials = (d.me.name || 'TB').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <>
      <header className="site-header">
        <div className="wrap nav">
          <Brand sub="MEMBER PORTAL" />
          <div className="nav-cta">
            <a className="btn btn-ghost" href="/">Public site</a>
            <a className="btn btn-ghost" href="/camp-out">Camp Out</a>
            {d.me.role === 'admin' && <a className="btn btn-outline btn-sm" href="/admin">Founder dashboard</a>}
            <a className="btn btn-outline btn-sm" href="/" data-signout>Sign out</a>
          </div>
        </div>
      </header>
      <div className="app">
        <aside className="sidebar">
          <div className="side-user">
            <div className="avatar">{initials}</div>
            <strong>{d.me.name || 'Trailblazer'}</strong>
            <span>Member · The Trailblazers</span>
          </div>
          <ul className="side-nav">
            {[
              ['#dashboard', 'Dashboard'], ['#pathway', 'My pathway'], ['#bookshelf', 'My bookshelf'],
              ['#teachings', 'Audio & video'], ['#reflections', 'Reflection journal'],
              ['#assignments', 'Assignments'], ['#progress', 'My progress'],
              ['#sessions', 'Sessions'], ['#announcements', 'Announcements'], ['#profile', 'Profile & settings'],
            ].map(([href, label], i) => <li key={href}><a className={i === 0 ? 'active' : ''} href={href}>{label}</a></li>)}
          </ul>
          <div className="callout" style={{ marginTop: 22 }}><strong>No end date.</strong> This is your ongoing journey — move at your pace.</div>
        </aside>

        <main className="main">
          <div className="page-title" id="dashboard">
            <div>
              <div className="eyebrow">Welcome back</div>
              <h1>Keep becoming, <span style={{ color: 'var(--gold-2)' }}>{(d.me.name || 'Trailblazer').split(' ')[0]}</span>.</h1>
              <p>Your next step is ready. Small, consistent steps count.</p>
            </div>
            <a className="btn btn-primary" href="#pathway">Continue learning</a>
          </div>

          <div className="stats">
            <div className="stat"><div className="label">Overall progress</div><div className="value">{overallPct}%</div><div className="sub">{d.chDone.length + d.done.filter(id => itemsById[id]?.type !== 'book').length} of {totalCh + teachings.length} activities</div><div className="progress-bar"><span style={{ width: `${overallPct}%` }} /></div></div>
            <div className="stat"><div className="label">Books in library</div><div className="value">{books.length}</div><div className="sub">{d.chDone.length} chapters completed</div></div>
            <div className="stat"><div className="label">Teachings completed</div><div className="value">{d.done.filter(id => itemsById[id]?.type !== 'book').length}</div><div className="sub">{teachings.length} available</div></div>
            <div className="stat"><div className="label">Reflections submitted</div><div className="value">{d.reflections.length}</div><div className="sub">{d.reflections.filter(r => r.status === 'submitted').length} awaiting review</div></div>
          </div>
          {(msg || err) && <div className={err ? 'notice' : 'callout'} style={{ marginBottom: 18 }} role="status">{err || msg}</div>}

          <div className="two-col">
            <div className="panel" id="pathway">
              <div className="panel-head">
                <div><h2>Continue learning</h2><p className="muted" style={{ margin: '4px 0 0', fontSize: '.84rem' }}>Your pathway: <strong style={{ color: 'var(--navy)' }}>{activePathway?.title || 'The founder’s library'}</strong></p></div>
                <span className="pill">Assigned by founder</span>
              </div>
              <div className="list">
                {orderedItems.length ? orderedItems.map(x => {
                  const isDone = d.done.includes(x.id) || (x.type === 'book' && (chaptersByItem[x.id] || []).length > 0 && (chaptersByItem[x.id] || []).every(c => d.chDone.includes(c.id)));
                  return <div className="list-row" key={x.id}>
                    <div><div className="title">{x.type === 'book' ? 'Read' : x.type === 'spotify' ? 'Listen' : 'Watch'}: {x.title}</div><div className="meta">{x.type === 'book' ? `${(chaptersByItem[x.id] || []).length} chapters` : x.type} {x.duration ? `· ${x.duration}` : ''} {x.topic ? `· ${x.topic}` : ''} · Reflection encouraged</div></div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span className={`status ${isDone ? 'done' : 'pending'}`}>{isDone ? 'Completed' : 'Up next'}</span>
                      {x.type === 'book'
                        ? <a className="btn btn-outline btn-sm" href={`/read/${x.id}`}>Open reader</a>
                        : <>
                          {x.url && <a className="btn btn-outline btn-sm" href={x.url} target="_blank" rel="noreferrer">Open</a>}
                          {!isDone && <button className="btn btn-ghost btn-sm" onClick={() => markComplete(x.id)}>Mark complete</button>}
                        </>}
                    </div>
                  </div>;
                }) : <div className="empty">No teachings have been added yet.</div>}
              </div>
            </div>

            <div>
              <div className="panel" id="announcements">
                <div className="panel-head"><h2>Announcements</h2></div>
                <div className="list">
                  {d.announcements.length ? d.announcements.map(a => <div className="list-row" key={a.id}><div><div className="title">{a.title}</div><div className="meta">{a.body}</div><div className="meta">{new Date(a.created_at).toLocaleDateString()}</div></div></div>) : <div className="empty">No announcements yet.</div>}
                </div>
              </div>
              <div className="panel" id="sessions" style={{ marginTop: 20 }}>
                <div className="panel-head"><h2>Mentorship sessions</h2></div>
                {d.sessions.length ? <div className="list">{d.sessions.map(s => <div className="list-row" key={s.id}><div><div className="title">{s.title}</div><div className="meta">{s.starts_at ? new Date(s.starts_at).toLocaleString() : 'Date to be announced'}{s.notes ? ` · ${s.notes}` : ''}</div></div>{s.meeting_url && <a className="btn btn-outline btn-sm" href={s.meeting_url} target="_blank" rel="noreferrer">Join</a>}</div>)}</div>
                  : <div className="empty">No session scheduled yet. When a session is scheduled, you'll see the date, time and joining link here.</div>}
              </div>
            </div>
          </div>

          <div className="two-col" style={{ marginTop: 20 }}>
            <div className="panel" id="bookshelf">
              <div className="panel-head"><h2>My bookshelf</h2><span className="pill sage">Read online or download</span></div>
              {books.length ? books.map(b => {
                const chs = chaptersByItem[b.id] || [];
                const doneCh = chs.filter(c => d.chDone.includes(c.id)).length;
                const bpct = pct(doneCh, chs.length);
                return <div className="content-card" key={b.id} style={{ marginBottom: 14 }}>
                  <div className="top"><div><h3>{b.title}</h3><div className="meta" style={{ fontSize: '.8rem', color: 'var(--muted)' }}>{b.topic || 'Book'} · {b.author || 'Oluwaferanmi Famawode'}</div></div><span className="tag">Book</span></div>
                  <div className="progress-bar"><span style={{ width: `${bpct}%` }} /></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 10, fontSize: '.78rem', color: 'var(--muted)' }}><span>{doneCh} of {chs.length} chapters completed</span><span>{bpct}%</span></div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                    <a className="btn btn-primary btn-sm" href={`/read/${b.id}`}>Read online</a>
                    {b.allow_download && b.storage_path
                      ? <button className="btn btn-outline btn-sm" onClick={() => downloadBook(b)}>Download</button>
                      : <span className="help" style={{ alignSelf: 'center' }}>Download not enabled for this title</span>}
                    <a className="btn btn-ghost btn-sm" href="#reflections">Notes &amp; reflections</a>
                  </div>
                </div>;
              }) : <div className="empty">No books added yet.</div>}
            </div>

            <div className="panel" id="teachings">
              <div className="panel-head"><h2>Audio &amp; video teachings</h2></div>
              {teachings.length ? teachings.map(t => <div className="content-card" key={t.id} style={{ marginBottom: 14 }}>
                <div className="top"><div><h3>{t.title}</h3><div className="meta" style={{ fontSize: '.8rem', color: 'var(--muted)' }}>{t.type === 'spotify' ? 'Spotify' : 'YouTube'} {t.duration ? `· ${t.duration}` : ''} {t.topic ? `· ${t.topic}` : ''}</div></div><span className={`tag ${t.type === 'spotify' ? 'audio' : 'video'}`}>{t.type === 'spotify' ? 'Audio' : 'Video'}</span></div>
                <p style={{ fontSize: '.84rem', color: 'var(--muted)', marginBottom: 12 }}>{t.description}</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {t.url ? <a className="btn btn-outline btn-sm" href={t.url} target="_blank" rel="noreferrer">Open {t.type === 'spotify' ? 'Spotify' : 'YouTube'}</a> : <span className="help">Link to be added by the founder</span>}
                  <button className="btn btn-ghost btn-sm" onClick={() => { setRefl({ item_id: t.id, body: '', submitted: false }); location.hash = 'reflections'; }}>Mark &amp; reflect</button>
                </div>
              </div>) : <div className="empty">No teachings added yet.</div>}
              <p className="help" style={{ marginTop: 14 }}>Playback opens on Spotify/YouTube. Completion is confirmed by you and supported by your reflection — not claimed as perfect proof of full listening/watching.</p>
            </div>
          </div>

          <div className="two-col" style={{ marginTop: 20 }}>
            <div className="panel" id="reflections">
              <div className="panel-head"><h2>Reflection journal</h2><span className="pill">Private by default</span></div>
              <p className="help" style={{ marginTop: -6 }}>Write a reflection per activity. Choose “Submit for founder review” to share it with the founder for feedback; otherwise only you can see it.</p>
              <form onSubmit={saveReflection} style={{ marginBottom: 18 }}>
                <div className="field"><label htmlFor="reflItem">Activity</label>
                  <select id="reflItem" value={refl.item_id} onChange={e => setRefl({ ...refl, item_id: e.target.value })} required>
                    <option value="">Choose an activity…</option>
                    {d.items.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}
                  </select>
                </div>
                <div className="field"><label htmlFor="reflBody">What stood out, and what will you apply?</label><textarea id="reflBody" value={refl.body} onChange={e => setRefl({ ...refl, body: e.target.value })} required placeholder="Write an honest reflection..." /></div>
                <label className="check-row" style={{ marginBottom: 12 }}><input type="checkbox" checked={refl.submitted} onChange={e => setRefl({ ...refl, submitted: e.target.checked })} /> Submit for founder review &amp; feedback</label>
                <button className="btn btn-primary btn-sm" type="submit">Save reflection</button>
              </form>
              <div className="list">
                {d.reflections.length ? d.reflections.map(r => <div className="list-row" key={r.id}>
                  <div><div className="title">{itemsById[r.item_id]?.title || 'Reflection'}</div><div className="meta">{r.body.slice(0, 140)}{r.body.length > 140 ? '…' : ''}</div><div className="meta">{new Date(r.created_at).toLocaleDateString()}</div>{r.feedback && <div className="callout" style={{ marginTop: 8, padding: 10 }}><strong>Founder feedback:</strong> {r.feedback}</div>}</div>
                  <span className={`status ${r.status === 'reviewed' ? 'done' : r.status === 'submitted' ? 'pending' : 'progress'}`}>{r.status === 'reviewed' ? 'Feedback received' : r.status === 'submitted' ? 'Submitted' : 'Private'}</span>
                </div>) : <div className="empty">No reflections yet — your journal starts with one honest entry.</div>}
              </div>
            </div>

            <div className="panel" id="assignments">
              <div className="panel-head"><h2>Assignments</h2></div>
              {d.assignments.length ? d.assignments.map(a => {
                const s = d.submissions.find(x => x.assignment_id === a.id);
                return <div className="content-card" key={a.id} style={{ marginBottom: 14 }}>
                  <div className="top"><div><h3>{a.title}</h3><div className="meta" style={{ fontSize: '.8rem', color: 'var(--muted)' }}>No fixed due date{a.due_date ? ` · Suggested: ${new Date(a.due_date).toLocaleDateString()}` : ''}</div></div><span className={`status ${s ? 'done' : 'pending'}`}>{s ? 'Submitted' : 'Open'}</span></div>
                  <p style={{ fontSize: '.86rem', color: 'var(--muted)' }}>{a.instructions}</p>
                  {s ? <>{s.body && <p style={{ fontSize: '.86rem' }}><strong>Your submission:</strong> {s.body}</p>}{s.feedback && <div className="callout" style={{ padding: 10 }}><strong>Founder feedback:</strong> {s.feedback}</div>}</>
                    : <form onSubmit={submitAssignment}>
                      <input type="hidden" name="assignment_id" value={a.id} />
                      <div className="field"><textarea name="body" placeholder="Your submission..." value={sub.assignment_id === a.id ? sub.body : ''} onFocus={() => setSub({ ...sub, assignment_id: a.id })} onChange={e => setSub({ ...sub, assignment_id: a.id, body: e.target.value })} required={a.submission_type !== 'file'} /></div>
                      {a.submission_type !== 'text' && <div className="field"><label>Attach a file (optional)</label><input type="file" onChange={e => setSub({ ...sub, assignment_id: a.id, file: e.target.files?.[0] || null })} /></div>}
                      <button className="btn btn-outline btn-sm" type="submit">Submit assignment</button>
                    </form>}
                </div>;
              }) : <div className="empty">No assignments yet.</div>}
            </div>
          </div>

          <div className="panel" id="progress" style={{ marginTop: 20 }}>
            <div className="panel-head"><h2>My progress</h2><span className="pill">Personal · not a leaderboard</span></div>
            <div className="grid-4" style={{ marginBottom: 8 }}>
              {[
                ['Books', pct(d.chDone.length, totalCh), `${d.chDone.length}/${totalCh} chapters`],
                ['Audio teachings', pct(d.done.filter(id => itemsById[id]?.type === 'spotify').length, teachings.filter(x => x.type === 'spotify').length), `${d.done.filter(id => itemsById[id]?.type === 'spotify').length}/${teachings.filter(x => x.type === 'spotify').length}`],
                ['Video teachings', pct(d.done.filter(id => itemsById[id]?.type === 'youtube').length, teachings.filter(x => x.type === 'youtube').length), `${d.done.filter(id => itemsById[id]?.type === 'youtube').length}/${teachings.filter(x => x.type === 'youtube').length}`],
                ['Assignments', pct(d.submissions.length, d.assignments.length), `${d.submissions.length}/${d.assignments.length}`],
              ].map(([label, value, subLabel]) => <div key={label}>
                <div className="muted" style={{ fontSize: '.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em' }}>{label}</div>
                <div style={{ fontFamily: 'Manrope', fontWeight: 800, fontSize: '1.4rem', color: 'var(--navy)' }}>{value}%</div>
                <div className="progress-bar"><span style={{ width: `${value}%` }} /></div>
                <div className="help" style={{ marginTop: 4 }}>{subLabel}</div>
              </div>)}
            </div>
            <p className="help" style={{ margin: '10px 0 0' }}>Progress reflects your confirmations and submitted reflections/assignments. Completing all currently assigned material does not close your membership.</p>
          </div>

          <div className="panel" id="profile" style={{ marginTop: 20 }}>
            <div className="panel-head"><h2>Profile &amp; settings</h2></div>
            <div className="grid-2">
              <div>
                <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:16}}>
                  <div className="avatar" style={{width:64,height:64,fontSize:'1rem',...(d.me.avatar_display_url?{padding:0,overflow:'hidden',background:'transparent'}:{})}}>
                    {d.me.avatar_display_url ? <img src={d.me.avatar_display_url} alt={d.me.name || 'Profile'} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}} /> : initials}
                  </div>
                  <div>
                    <label className="btn btn-outline btn-sm" style={{cursor:'pointer',display:'inline-block'}}>
                      {d.me.avatar_display_url ? 'Change photo' : 'Add profile photo'}
                      <input type="file" accept="image/*" onChange={uploadAvatar} style={{display:'none'}} />
                    </label>
                    <div className="help" style={{marginTop:6}}>Optional. JPG/PNG/WebP, under 3 MB.</div>
                  </div>
                </div>
                <form onSubmit={saveName}>
                  <div className="field"><label htmlFor="pName">Name</label><input id="pName" value={nameEdit} onChange={e => setNameEdit(e.target.value)} required /></div>
                  <button className="btn btn-outline btn-sm" type="submit">Save name</button>
                </form>
                <p style={{ margin: '14px 0 8px' }}><strong style={{ color: 'var(--navy)' }}>Email</strong><br /><span className="muted">{d.me.email}</span></p>
                <p style={{ margin: '0 0 8px' }}><strong style={{ color: 'var(--navy)' }}>Membership</strong><br /><span className="muted">Active • Free • By invitation • Age {d.me.age_range || '—'}</span></p>
              </div>
              <div>
                <p style={{ margin: '0 0 8px' }}><strong style={{ color: 'var(--navy)' }}>Account</strong><br /><span className="muted">You may request account closure at any time; your records are handled per the privacy notice.</span></p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                  <a className="btn btn-outline btn-sm" href="/reset-password">Change password</a>
                  <button className="btn btn-ghost btn-sm" onClick={closeAccount}>Request account closure</button>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                  <a className="btn btn-ghost btn-sm" href="/camp-out">Camp Out gallery →</a>
                  <a className="btn btn-ghost btn-sm" href="/privacy">Privacy notice</a>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
