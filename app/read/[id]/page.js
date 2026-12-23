'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { db } from '../../../lib/supabase';
import Brand from '../../../components/Brand';

export default function Reader() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [done, setDone] = useState([]);
  const [active, setActive] = useState(0);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      const { data: { user } } = await db.auth.getUser();
      if (!user) return (location.href = '/login');
      const [i, c, cp] = await Promise.all([
        db.from('items').select().eq('id', id).single(),
        db.from('chapters').select().eq('item_id', id).order('sort_order'),
        db.from('chapter_progress').select().eq('user_id', user.id),
      ]);
      if (i.error) return setErr(i.error.message);
      setItem(i.data);
      setChapters(c.data || []);
      setDone((cp.data || []).map(x => x.chapter_id));
    })();
  }, [id]);

  async function completeChapter(chapter_id) {
    const { error } = await db.from('chapter_progress').upsert({ chapter_id }, { onConflict: 'user_id,chapter_id' });
    if (error) return setErr(error.message);
    setDone(d => d.includes(chapter_id) ? d : [...d, chapter_id]);
    setMsg('Chapter marked complete. Add a reflection in your journal to make it count.');
  }

  async function download() {
    const { data, error } = await db.storage.from('member-files').createSignedUrl(item.storage_path, 120);
    if (error) return setErr(error.message);
    window.open(data.signedUrl, '_blank');
  }

  if (err) return <main className="section"><div className="wrap"><div className="notice">{err}</div><a className="btn btn-outline" href="/portal">Back to portal</a></div></main>;
  if (!item) return <main className="section"><div className="wrap">Loading reader…</div></main>;

  const ch = chapters[active];
  return (
    <>
      <header className="site-header">
        <div className="wrap nav">
          <Brand sub="SECURE READER" />
          <div className="nav-cta">
            <a className="btn btn-ghost" href="/portal">Back to portal</a>
            <a className="btn btn-outline btn-sm" href="/" data-signout>Sign out</a>
          </div>
        </div>
      </header>
      <main className="section" style={{ paddingTop: 40 }}>
        <div className="wrap">
          <div className="panel-head" style={{ marginBottom: 24 }}>
            <div><div className="eyebrow">Founder’s library</div><h1 style={{ fontSize: '2rem', margin: 0 }}>{item.title}</h1><p className="muted" style={{ margin: '6px 0 0' }}>{item.author || 'Oluwaferanmi Famawode'} · Read online or download</p></div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {item.allow_download && item.storage_path && <button className="btn btn-outline btn-sm" onClick={download}>Download copy</button>}
              <a className="btn btn-ghost btn-sm" href="/portal#reflections">Reflections</a>
            </div>
          </div>
          {msg && <div className="callout" style={{ marginBottom: 16 }}>{msg}</div>}
          <div className="two-col" style={{ alignItems: 'start' }}>
            <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '22px 26px', borderBottom: '1px solid var(--line)' }}>
                <div className="eyebrow">Chapter {active + 1} of {chapters.length || 1}</div>
                <h2 style={{ margin: 0, fontSize: '1.5rem' }}>{ch?.title || 'Chapters coming soon'}</h2>
              </div>
              <div className="reader-body" style={{ padding: '26px' }}>
                {ch ? ch.body.split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>) : <p className="muted">The approved chapters for this title will appear here when added by the founder.</p>}
                {ch && <div className="chapter-nav">
                  <button className={`btn btn-sm ${done.includes(ch.id) ? 'btn-outline' : 'btn-primary'}`} onClick={() => completeChapter(ch.id)}>
                    {done.includes(ch.id) ? '✓ Chapter completed' : 'Mark chapter complete'}
                  </button>
                  {active < chapters.length - 1 && <button className="btn btn-ghost btn-sm" onClick={() => { setActive(active + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Next chapter →</button>}
                </div>}
              </div>
            </div>
            <div className="panel">
              <div className="panel-head"><h2>Contents</h2><span className="pill sage">{done.length}/{chapters.length} done</span></div>
              <div className="list">
                {chapters.map((c, i) => <button key={c.id} className="list-row" style={{ width: '100%', textAlign: 'left', border: 0, background: i === active ? '#f7f2e8' : 'transparent', cursor: 'pointer' }} onClick={() => setActive(i)}>
                  <div><div className="title">{c.title}</div><div className="meta">Chapter {i + 1}</div></div>
                  <span className={`status ${done.includes(c.id) ? 'done' : 'pending'}`}>{done.includes(c.id) ? 'Done' : 'Read'}</span>
                </button>)}
                {!chapters.length && <div className="empty">No chapters yet.</div>}
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
