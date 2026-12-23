'use client';
import { useEffect, useState, useCallback } from 'react';
import { db } from '../../lib/supabase';
import Brand from '../../components/Brand';

export default function Admin() {
  const [me, setMe] = useState(null);
  const [d, setD] = useState({ profiles: [], applications: [], items: [], chapters: [], pathways: [], pathwayItems: [], memberPathways: [], assignments: [], submissions: [], reflections: [], sessions: [], announcements: [], messages: [], audit: [], progress: [], chapterProgress: [] });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('overview');
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    const { data: { user } } = await db.auth.getUser();
    if (!user) return (location.href = '/login');
    const { data: profile } = await db.from('profiles').select().eq('id', user.id).single();
    if (!profile || profile.role !== 'admin' || profile.status !== 'active') return setMe({ denied: true, ...profile });
    let meProfile = profile;
    if (meProfile?.avatar_url && !String(meProfile.avatar_url).startsWith('http')) {
      const signed = await db.storage.from('member-files').createSignedUrl(meProfile.avatar_url, 3600);
      meProfile = { ...meProfile, avatar_display_url: signed.data?.signedUrl || '' };
    } else {
      meProfile = { ...meProfile, avatar_display_url: meProfile?.avatar_url || '' };
    }
    setMe(meProfile);
    const [pr, ap, it, ch, pa, pi, mp, as, su, re, se, an, co, au, pg, cpg] = await Promise.all([
      db.from('profiles').select().order('created_at', { ascending: false }),
      db.from('applications').select().order('created_at', { ascending: false }),
      db.from('items').select().order('sort_order').order('created_at'),
      db.from('chapters').select().order('sort_order'),
      db.from('pathways').select().order('created_at'),
      db.from('pathway_items').select().order('sort_order'),
      db.from('member_pathways').select(),
      db.from('assignments').select().order('created_at', { ascending: false }),
      db.from('assignment_submissions').select().order('created_at', { ascending: false }),
      db.from('reflections').select().order('created_at', { ascending: false }),
      db.from('sessions').select().order('starts_at'),
      db.from('announcements').select().order('created_at', { ascending: false }),
      db.from('contact_messages').select().order('created_at', { ascending: false }),
      db.from('audit_log').select().order('created_at', { ascending: false }).limit(40),
      db.from('progress').select(),
      db.from('chapter_progress').select(),
    ]);
    setD({
      profiles: pr.data || [], applications: ap.data || [], items: it.data || [], chapters: ch.data || [],
      pathways: pa.data || [], pathwayItems: pi.data || [], memberPathways: mp.data || [],
      assignments: as.data || [], submissions: su.data || [], reflections: re.data || [],
      sessions: se.data || [], announcements: an.data || [], messages: co.data || [], audit: au.data || [],
      progress: pg.data || [], chapterProgress: cpg.data || [],
    });
  }, []);

  useEffect(() => { load(); }, [load]);

  const flash = (m, isErr = false) => { setMsg(isErr ? '' : m); setErr(isErr ? m : ''); };
  async function uploadAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return flash('Please choose an image file.', true);
    if (file.size > 3 * 1024 * 1024) return flash('Please use an image under 3 MB.', true);
    const path = `avatars/${me.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
    const up = await db.storage.from('member-files').upload(path, file, { upsert: true });
    if (up.error) return flash(up.error.message, true);
    const { error } = await db.from('profiles').update({ avatar_url: path }).eq('id', me.id);
    if (error) return flash(error.message, true);
    flash('Profile picture updated.');
    load();
  }
  const audit = (action, target) => db.from('audit_log').insert({ action, target });
  const itemById = Object.fromEntries(d.items.map(x => [x.id, x]));
  const profileById = Object.fromEntries(d.profiles.map(x => [x.id, x]));

  if (!me) return <main className="section"><div className="wrap">Loading founder dashboard…</div></main>;
  if (me.denied) return <main className="auth-wrap" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}><div className="auth-card"><Brand sub="FOUNDER DASHBOARD" /><h1>Admin access only.</h1><p className="muted">This area is restricted to the founder/admin account.</p><a className="btn btn-primary" href="/portal">Go to member portal</a></div></main>;

  async function setProfileStatus(id, status) {
    const { error } = await db.from('profiles').update({ status }).eq('id', id);
    if (error) return flash(error.message, true);
    audit('profile_status', `${id}:${status}`);
    flash('Member access updated.'); load();
  }
  async function setRole(id, role) {
    const { error } = await db.from('profiles').update({ role }).eq('id', id);
    if (error) return flash(error.message, true);
    audit('profile_role', `${id}:${role}`);
    flash('Role updated.'); load();
  }
  async function reviewApplication(id, status) {
    if (status === 'approved') {
      const { error } = await db.rpc('approve_application', { app_id: id });
      if (error) return flash(error.message, true);
      audit('approve_application', id);
      flash('Invitation approved and member activated.');
    } else {
      const { error } = await db.from('applications').update({ status, reviewed_by: me.id, reviewed_at: new Date() }).eq('id', id);
      if (error) return flash(error.message, true);
      flash('Invitation rejected.');
    }
    load();
  }
  async function saveItem(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const payload = Object.fromEntries(form.entries());
    payload.allow_download = form.get('allow_download') === 'on';
    payload.published = form.get('published') === 'on';
    ['description', 'url', 'topic', 'duration', 'storage_path'].forEach(k => { if (!payload[k]) payload[k] = null; });
    const id = payload.id;
    const file = form.get('file');
    if (file && file.size) {
      const path = `books/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const up = await db.storage.from('member-files').upload(path, file);
      if (up.error) return flash(up.error.message, true);
      payload.storage_path = path;
    } else if (id) {
      // Editing without choosing a new file must keep the existing private file path.
      payload.storage_path = d.items.find(x => x.id === id)?.storage_path || null;
    }
    delete payload.id;
    delete payload.file;
    const { error } = id
      ? await db.from('items').update(payload).eq('id', id)
      : await db.from('items').insert(payload);
    if (error) return flash(error.message, true);
    audit('save_item', payload.title);
    flash(id ? 'Content updated.' : 'Content added.');
    e.target.reset(); setEditing(null); load();
  }
  async function deleteItem(id) {
    if (!confirm('Delete this item and its chapters/progress?')) return;
    const { error } = await db.from('items').delete().eq('id', id);
    if (error) return flash(error.message, true);
    audit('delete_item', id); flash('Item deleted.'); load();
  }
  async function saveChapter(e) {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target));
    payload.sort_order = Number(payload.sort_order) || 0;
    const { error } = payload.id
      ? await db.from('chapters').update(payload).eq('id', payload.id)
      : await db.from('chapters').insert(payload);
    if (error) return flash(error.message, true);
    flash('Chapter saved.'); e.target.reset(); load();
  }
  async function savePathway(e) {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target));
    payload.published = (new FormData(e.target)).get('published') === 'on';
    const { error } = payload.id
      ? await db.from('pathways').update(payload).eq('id', payload.id)
      : await db.from('pathways').insert(payload);
    if (error) return flash(error.message, true);
    flash('Pathway saved.'); e.target.reset(); load();
  }
  async function togglePathwayItem(pathway_id, item_id, on) {
    if (on) {
      const { error } = await db.from('pathway_items').insert({ pathway_id, item_id, sort_order: d.pathwayItems.filter(x => x.pathway_id === pathway_id).length + 1 });
      if (error) return flash(error.message, true);
    } else {
      const { error } = await db.from('pathway_items').delete().eq('pathway_id', pathway_id).eq('item_id', item_id);
      if (error) return flash(error.message, true);
    }
    load();
  }
  async function assignPathwayToAll(pathway_id) {
    const active = d.profiles.filter(p => p.status === 'active').map(p => ({ user_id: p.id, pathway_id }));
    if (!active.length) return flash('No active members yet.');
    const { error } = await db.from('member_pathways').upsert(active, { onConflict: 'user_id,pathway_id' });
    if (error) return flash(error.message, true);
    audit('assign_pathway', pathway_id);
    flash(`Pathway assigned to ${active.length} active member(s).`); load();
  }
  async function saveAssignment(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const payload = Object.fromEntries(f.entries());
    payload.published = f.get('published') === 'on';
    if (!payload.pathway_id) payload.pathway_id = null;
    const { error } = payload.id
      ? await db.from('assignments').update(payload).eq('id', payload.id)
      : await db.from('assignments').insert(payload);
    if (error) return flash(error.message, true);
    flash('Assignment saved.'); e.target.reset(); load();
  }
  async function reviewSubmission(id, feedback) {
    const { error } = await db.from('assignment_submissions').update({ status: 'reviewed', feedback, reviewed_by: me.id, reviewed_at: new Date() }).eq('id', id);
    if (error) return flash(error.message, true);
    flash('Feedback saved.'); load();
  }
  async function reviewReflection(id, feedback) {
    const { error } = await db.from('reflections').update({ status: 'reviewed', feedback, reviewed_by: me.id, reviewed_at: new Date() }).eq('id', id);
    if (error) return flash(error.message, true);
    flash('Reflection feedback saved.'); load();
  }
  async function saveSimple(table, payload, resetForm) {
    const { error } = await db.from(table).insert(payload);
    if (error) return flash(error.message, true);
    audit('add_' + table, payload.title || '');
    flash('Added.'); if (resetForm) resetForm(); load();
  }
  async function removeSimple(table, id) {
    if (!confirm('Delete this record?')) return;
    const { error } = await db.from(table).delete().eq('id', id);
    if (error) return flash(error.message, true);
    flash('Deleted.'); load();
  }
  function exportCsv() {
    const rows = [['Name', 'Email', 'Role', 'Status', 'Completed activities', 'Reflections']];
    d.profiles.forEach(p => rows.push([
      p.name || '', p.email || '', p.role, p.status,
      d.progress.filter(x => x.user_id === p.id).length + d.chapterProgress.filter(x => x.user_id === p.id).length,
      d.reflections.filter(r => r.user_id === p.id).length,
    ]));
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'trailblazers-members.csv'; a.click();
    audit('export_members_csv', d.profiles.length + ' profiles');
  }

  const edit = d.items.find(x => x.id === editing) || null;
  const pendingApps = d.applications.filter(a => a.status === 'pending');
  const submittedRefls = d.reflections.filter(r => r.status === 'submitted');
  const reviewSubs = d.submissions.filter(s => s.status === 'submitted');

  const NAV = [['overview', 'Overview'], ['members', 'Members & invitations'], ['content', 'Content library'], ['chapters', 'Book chapters'], ['pathways', 'Pathways'], ['assignments', 'Assignments'], ['reflections', 'Reflections'], ['sessions', 'Sessions'], ['announcements', 'Announcements'], ['messages', 'Contact messages'], ['reports', 'Reports & audit']];

  return (
    <>
      <header className="site-header">
        <div className="wrap nav">
          <Brand sub="FOUNDER DASHBOARD" />
          <div className="nav-cta">
            <a className="btn btn-ghost" href="/portal">Member view</a>
            <a className="btn btn-ghost" href="/camp-out">Camp Out</a>
            <a className="btn btn-outline btn-sm" href="/" data-signout>Sign out</a>
          </div>
        </div>
      </header>
      <div className="app">
        <aside className="sidebar">
          <div className="side-user">
            <div className="avatar" style={me?.avatar_display_url?{padding:0,overflow:'hidden',background:'transparent'}:{}}>{me?.avatar_display_url ? <img src={me.avatar_display_url} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /> : (me?.name||'A').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}</div>
            <strong>{me.name || 'Founder'}</strong>
            <span>Founder admin</span>
            <label className="btn btn-ghost btn-sm" style={{marginTop:10,cursor:'pointer',display:'inline-block'}}>
              {me?.avatar_display_url ? 'Change photo' : 'Add photo'}
              <input type="file" accept="image/*" onChange={uploadAvatar} style={{display:'none'}} />
            </label>
          </div>
          <ul className="side-nav">
            {NAV.map(([k, label]) => <li key={k}><a className={tab === k ? 'active' : ''} href={`#${k}`} onClick={() => setTab(k)}>{label}{k === 'members' && pendingApps.length ? <span className="badge">{pendingApps.length}</span> : null}</a></li>)}
          </ul>
          <div className="callout" style={{ marginTop: 22 }}><strong>Admin rule.</strong> Add or edit books, teachings and pathways here — no code changes.</div>
        </aside>

        <main className="main">
          <div className="page-title" id="overview">
            <div><div className="eyebrow">Founder overview</div><h1>Welcome, {(me?.name || 'Founder').split(' ')[0]}.</h1><p>Manage your community, content and learning pathways from one place.</p></div>
            <button className="btn btn-primary" onClick={() => { setTab('content'); location.hash = 'content'; }}>+ Add content</button>
          </div>

          <div className="stats">
            <div className="stat"><div className="label">Active members</div><div className="value">{d.profiles.filter(p => p.status === 'active').length}</div><div className="sub">{pendingApps.length} pending invitations</div></div>
            <div className="stat"><div className="label">Content items</div><div className="value">{d.items.length}</div><div className="sub">{d.items.filter(i => i.type === 'book').length} books · {d.items.filter(i => i.type === 'spotify').length} audio · {d.items.filter(i => i.type === 'youtube').length} video</div></div>
            <div className="stat"><div className="label">Pathways</div><div className="value">{d.pathways.length}</div><div className="sub">{d.pathways.filter(p => p.published).length} published</div></div>
            <div className="stat"><div className="label">To review</div><div className="value">{submittedRefls.length + reviewSubs.length}</div><div className="sub">{submittedRefls.length} reflections · {reviewSubs.length} assignments</div></div>
          </div>
          {(msg || err) && <div className={err ? 'notice' : 'callout'} style={{ marginBottom: 18 }} role="status">{err || msg}</div>}

          <div className="panel" id="members">
            <div className="panel-head"><h2>Invitation requests</h2><span className="pill">{pendingApps.length} pending</span></div>
            {pendingApps.length ? <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Age</th><th>Why</th><th>Action</th></tr></thead><tbody>
              {pendingApps.map(a => <tr key={a.id}><td>{a.name}</td><td>{a.email}</td><td>{a.age_range}</td><td style={{ maxWidth: 320 }}>{a.why}</td><td><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><button className="btn btn-primary btn-sm" onClick={() => reviewApplication(a.id, 'approved')}>Approve</button><button className="btn btn-outline btn-sm" onClick={() => reviewApplication(a.id, 'rejected')}>Decline</button></div></td></tr>)}
            </tbody></table></div> : <div className="empty">No pending invitation requests.</div>}
            <h3 style={{ marginTop: 24 }}>Members</h3>
            <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>
              {d.profiles.map(p => <tr key={p.id}><td>{p.name || '—'}</td><td>{p.email || '—'}</td><td><select value={p.role} onChange={e => setRole(p.id, e.target.value)} style={{ padding: '4px 8px', borderRadius: 8 }}><option value="member">member</option><option value="admin">admin</option></select></td><td><span className={`status ${p.status === 'active' ? 'done' : 'pending'}`}>{p.status}</span></td><td><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{p.status !== 'active' && <button className="btn btn-primary btn-sm" onClick={() => setProfileStatus(p.id, 'active')}>Activate</button>}{p.status === 'active' && <button className="btn btn-outline btn-sm" onClick={() => setProfileStatus(p.id, 'inactive')}>Pause</button>}</div></td></tr>)}
            </tbody></table></div>
          </div>

          <div className="panel" id="content" style={{ marginTop: 20 }}>
            <div className="panel-head"><h2>Content library</h2><span className="pill">{d.items.length} items</span></div>
            <form key={edit?.id || 'new'} onSubmit={saveItem} style={{ marginBottom: 22 }}>
              <input type="hidden" name="id" value={edit?.id || ''} />
              <div className="form-grid">
                <div className="field"><label>Type</label><select name="type" defaultValue={edit?.type || 'book'}><option value="book">Book</option><option value="spotify">Spotify audio</option><option value="youtube">YouTube video</option></select></div>
                <div className="field"><label>Title</label><input name="title" required defaultValue={edit?.title || ''} placeholder="Title" /></div>
                <div className="field"><label>Topic / category</label><input name="topic" defaultValue={edit?.topic || ''} placeholder="e.g. Foundation, Mindset" /></div>
                <div className="field"><label>Duration</label><input name="duration" defaultValue={edit?.duration || ''} placeholder="e.g. 18 min" /></div>
                <div className="field"><label>Author</label><input name="author" defaultValue={edit?.author || 'Oluwaferanmi Famawode'} /></div>
                <div className="field"><label>Link (https://)</label><input name="url" type="url" defaultValue={edit?.url || ''} placeholder="Spotify/YouTube link" /></div>
                <div className="field"><label>Cover style</label><select name="cover_style" defaultValue={edit?.cover_style || ''}><option value="">Default</option><option value="alt1">Alt 1</option><option value="alt2">Alt 2</option></select></div>
                <div className="field"><label>Sort order</label><input name="sort_order" type="number" defaultValue={edit?.sort_order || 0} /></div>
                <div className="field full"><label>Description</label><textarea name="description" defaultValue={edit?.description || ''} placeholder="Short description" /></div>
                <div className="field full"><label>Book file for download (optional, private storage)</label><input name="file" type="file" accept=".pdf,.epub,.doc,.docx,.txt" /><p className="help">Saved privately; members can download only when “Allow download” is checked.</p></div>
              </div>
              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginBottom: 12 }}>
                <label className="check-row"><input type="checkbox" name="allow_download" defaultChecked={edit?.allow_download || false} /> Allow download</label>
                <label className="check-row"><input type="checkbox" name="published" defaultChecked={edit?.published ?? true} /> Published</label>
              </div>
              <div style={{ display: 'flex', gap: 8 }}><button className="btn btn-primary btn-sm" type="submit">{edit ? 'Save changes' : 'Add to library'}</button>{edit && <button className="btn btn-outline btn-sm" type="button" onClick={() => { setEditing(null); location.reload(); }}>Cancel edit</button>}</div>
            </form>
            <div className="table-wrap"><table><thead><tr><th>Title</th><th>Type</th><th>Topic</th><th>File</th><th>Status</th><th>Action</th></tr></thead><tbody>
              {d.items.map(i => <tr key={i.id}><td>{i.title}</td><td><span className={`tag ${i.type === 'spotify' ? 'audio' : i.type === 'youtube' ? 'video' : ''}`}>{i.type}</span></td><td>{i.topic || '—'}</td><td>{i.storage_path ? '✓ private file' : '—'}</td><td><span className={`status ${i.published ? 'done' : 'pending'}`}>{i.published ? 'Published' : 'Draft'}</span></td><td><div style={{ display: 'flex', gap: 6 }}><button className="btn btn-ghost btn-sm" onClick={() => { setEditing(i.id); location.hash = 'content'; }}>Edit</button><button className="btn btn-ghost btn-sm" onClick={() => deleteItem(i.id)}>Delete</button></div></td></tr>)}
            </tbody></table></div>
          </div>

          <div className="panel" id="chapters" style={{ marginTop: 20 }}>
            <div className="panel-head"><h2>Book chapters</h2></div>
            <form onSubmit={saveChapter} style={{ marginBottom: 18 }}>
              <div className="form-grid">
                <div className="field"><label>Book</label><select name="item_id" required><option value="">Choose a book…</option>{d.items.filter(i => i.type === 'book').map(b => <option key={b.id} value={b.id}>{b.title}</option>)}</select></div>
                <div className="field"><label>Chapter title</label><input name="title" required placeholder="Chapter 1 — ..." /></div>
                <div className="field"><label>Order</label><input name="sort_order" type="number" defaultValue="1" /></div>
                <div className="field full"><label>Chapter text</label><textarea name="body" required placeholder="Paste the approved chapter text..." /></div>
              </div>
              <button className="btn btn-primary btn-sm" type="submit">Add chapter</button>
            </form>
            <div className="list">{d.chapters.map(c => <div className="list-row" key={c.id}><div><div className="title">{c.title}</div><div className="meta">{itemById[c.item_id]?.title || ''} · order {c.sort_order}</div></div><button className="btn btn-ghost btn-sm" onClick={() => removeSimple('chapters', c.id)}>Delete</button></div>)}{!d.chapters.length && <div className="empty">No chapters yet.</div>}</div>
          </div>

          <div className="two-col" id="pathways" style={{ marginTop: 20 }}>
            <div className="panel">
              <div className="panel-head"><h2>Learning pathways</h2></div>
              <form onSubmit={savePathway} style={{ marginBottom: 16 }}>
                <div className="field"><label>Pathway title</label><input name="title" required placeholder="Foundation — Becoming Intentional" /></div>
                <div className="field"><label>Description</label><textarea name="description" /></div>
                <label className="check-row" style={{ marginBottom: 10 }}><input type="checkbox" name="published" defaultChecked /> Published</label>
                <button className="btn btn-primary btn-sm" type="submit">Create pathway</button>
              </form>
              <div className="list">{d.pathways.map(p => <div className="list-row" key={p.id}><div><div className="title">{p.title}</div><div className="meta">{d.pathwayItems.filter(x => x.pathway_id === p.id).length} items · {d.memberPathways.filter(x => x.pathway_id === p.id).length} members assigned</div></div><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><button className="btn btn-outline btn-sm" onClick={() => assignPathwayToAll(p.id)}>Assign to all</button><button className="btn btn-ghost btn-sm" onClick={() => removeSimple('pathways', p.id)}>Delete</button></div></div>)}{!d.pathways.length && <div className="empty">No pathways yet.</div>}</div>
            </div>
            <div className="panel">
              <div className="panel-head"><h2>Items in pathway</h2></div>
              {d.pathways.map(p => <div key={p.id} style={{ marginBottom: 16 }}>
                <strong style={{ color: 'var(--navy)' }}>{p.title}</strong>
                <div className="list" style={{ marginTop: 8 }}>
                  {d.items.map(i => {
                    const on = d.pathwayItems.some(x => x.pathway_id === p.id && x.item_id === i.id);
                    return <label className="list-row check-row" key={i.id} style={{ display: 'flex', justifyContent: 'space-between' }}><span><input type="checkbox" checked={on} onChange={e => togglePathwayItem(p.id, i.id, e.target.checked)} /> {i.title}</span><span className="help">{i.type}</span></label>;
                  })}
                </div>
              </div>)}
            </div>
          </div>

          <div className="two-col" style={{ marginTop: 20 }}>
            <div className="panel" id="assignments">
              <div className="panel-head"><h2>Assignments</h2></div>
              <form onSubmit={saveAssignment} style={{ marginBottom: 16 }}>
                <div className="field"><label>Title</label><input name="title" required placeholder="Personal 'before now' note" /></div>
                <div className="field"><label>Instructions</label><textarea name="instructions" required /></div>
                <div className="form-grid">
                  <div className="field"><label>Submission type</label><select name="submission_type"><option value="text">Text</option><option value="file">File</option><option value="either">Text or file</option></select></div>
                  <div className="field"><label>Pathway (optional)</label><select name="pathway_id"><option value="">None</option>{d.pathways.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
                </div>
                <label className="check-row" style={{ marginBottom: 10 }}><input type="checkbox" name="published" defaultChecked /> Published</label>
                <button className="btn btn-primary btn-sm" type="submit">Create assignment</button>
              </form>
              <div className="list">{d.assignments.map(a => <div className="list-row" key={a.id}><div><div className="title">{a.title}</div><div className="meta">{d.submissions.filter(s => s.assignment_id === a.id).length} submissions</div></div><button className="btn btn-ghost btn-sm" onClick={() => removeSimple('assignments', a.id)}>Delete</button></div>)}</div>
              <h3 style={{ marginTop: 20 }}>Submissions to review</h3>
              <div className="list">{d.submissions.map(s => <div className="list-row" key={s.id} style={{ display: 'block' }}>
                <div className="title">{profileById[s.user_id]?.name || 'Member'} — {d.assignments.find(a => a.id === s.assignment_id)?.title || 'Assignment'}</div>
                <div className="meta">{s.body}{s.file_path ? ` · file: ${s.file_path}` : ''}</div>
                {s.status === 'reviewed' ? <div className="help"><strong>Feedback:</strong> {s.feedback}</div> : <FeedbackForm onSave={(fb) => reviewSubmission(s.id, fb)} />}
              </div>)}{!d.submissions.length && <div className="empty">No submissions yet.</div>}</div>
            </div>

            <div className="panel" id="reflections">
              <div className="panel-head"><h2>Reflections</h2><span className="pill">{submittedRefls.length} to review</span></div>
              <p className="help">Private journal entries stay private — only reflections submitted for review appear here.</p>
              <div className="list">{d.reflections.map(r => <div className="list-row" key={r.id} style={{ display: 'block' }}>
                <div className="title">{profileById[r.user_id]?.name || 'Member'} — {itemById[r.item_id]?.title || 'Reflection'}</div>
                <div className="meta">{r.body}</div>
                <div className="meta">{new Date(r.created_at).toLocaleDateString()} · <span className={`status ${r.status === 'reviewed' ? 'done' : r.status === 'submitted' ? 'pending' : 'progress'}`}>{r.status}</span></div>
                {r.status === 'submitted' && <FeedbackForm onSave={(fb) => reviewReflection(r.id, fb)} />}
                {r.feedback && <div className="callout" style={{ padding: 10, marginTop: 6 }}><strong>Your feedback:</strong> {r.feedback}</div>}
              </div>)}{!d.reflections.length && <div className="empty">No reflections submitted for review yet.</div>}</div>
            </div>
          </div>

          <div className="two-col" style={{ marginTop: 20 }}>
            <div className="panel" id="sessions">
              <div className="panel-head"><h2>Mentorship sessions</h2></div>
              <form onSubmit={e => { e.preventDefault(); const f = new FormData(e.target); saveSimple('sessions', { title: f.get('title'), starts_at: f.get('starts_at') || null, meeting_url: f.get('meeting_url') || null, notes: f.get('notes') || null }, () => e.target.reset()); }} style={{ marginBottom: 16 }}>
                <div className="field"><label>Title</label><input name="title" required placeholder="Live reflection session" /></div>
                <div className="field"><label>Date &amp; time</label><input name="starts_at" type="datetime-local" /></div>
                <div className="field"><label>Meeting link (https://)</label><input name="meeting_url" type="url" /></div>
                <div className="field"><label>Notes</label><textarea name="notes" /></div>
                <button className="btn btn-primary btn-sm" type="submit">Add session</button>
              </form>
              <div className="list">{d.sessions.map(s => <div className="list-row" key={s.id}><div><div className="title">{s.title}</div><div className="meta">{s.starts_at ? new Date(s.starts_at).toLocaleString() : 'Date TBA'}{s.meeting_url ? ` · ${s.meeting_url}` : ''}</div></div><button className="btn btn-ghost btn-sm" onClick={() => removeSimple('sessions', s.id)}>Delete</button></div>)}{!d.sessions.length && <div className="empty">No session scheduled yet.</div>}</div>
            </div>
            <div className="panel" id="announcements">
              <div className="panel-head"><h2>Announcements</h2></div>
              <form onSubmit={e => { e.preventDefault(); const f = new FormData(e.target); saveSimple('announcements', { title: f.get('title'), body: f.get('body'), created_by: me.id }, () => e.target.reset()); }} style={{ marginBottom: 16 }}>
                <div className="field"><label>Title</label><input name="title" required placeholder="New pathway available" /></div>
                <div className="field"><label>Message</label><textarea name="body" required /></div>
                <button className="btn btn-primary btn-sm" type="submit">Publish announcement</button>
              </form>
              <div className="list">{d.announcements.map(a => <div className="list-row" key={a.id}><div><div className="title">{a.title}</div><div className="meta">{a.body}</div></div><button className="btn btn-ghost btn-sm" onClick={() => removeSimple('announcements', a.id)}>Delete</button></div>)}{!d.announcements.length && <div className="empty">No announcements yet.</div>}</div>
            </div>
          </div>

          <div className="two-col" style={{ marginTop: 20 }}>
            <div className="panel" id="messages">
              <div className="panel-head"><h2>Contact messages</h2></div>
              <div className="list">{d.messages.map(m => <div className="list-row" key={m.id} style={{ display: 'block' }}><div className="title">{m.name} · {m.email}</div><div className="meta">{m.message}</div><div className="meta">{new Date(m.created_at).toLocaleString()}</div>{!m.resolved && <button className="btn btn-outline btn-sm" onClick={async () => { await db.from('contact_messages').update({ resolved: true }).eq('id', m.id); load(); }}>Mark resolved</button>}</div>)}{!d.messages.length && <div className="empty">No messages yet.</div>}</div>
            </div>
            <div className="panel" id="reports">
              <div className="panel-head"><h2>Reports &amp; audit</h2><button className="btn btn-outline btn-sm" onClick={exportCsv}>Export CSV</button></div>
              <p className="help">Admin-only actions are recorded here.</p>
              <div className="list">{d.audit.map(a => <div className="list-row" key={a.id}><div><div className="title">{a.action}</div><div className="meta">{a.target || '—'} · {new Date(a.created_at).toLocaleString()}</div></div></div>)}{!d.audit.length && <div className="empty">No audit entries yet.</div>}</div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}

function FeedbackForm({ onSave }) {
  const [text, setText] = useState('');
  return <form onSubmit={e => { e.preventDefault(); if (!text.trim()) return; onSave(text.trim()); setText(''); }} style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
    <input value={text} onChange={e => setText(e.target.value)} placeholder="Write feedback…" style={{ flex: 1, minWidth: 180 }} required />
    <button className="btn btn-outline btn-sm" type="submit">Send feedback</button>
  </form>;
}
