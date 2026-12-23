import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';

export default function LegalPage({ title, intro, sections, note }) {
  return (
    <>
      <SiteHeader sub="LEARN • GROW • BECOME" />
      <main className="section">
        <div className="wrap" style={{ maxWidth: 820 }}>
          <div className="eyebrow">Legal</div>
          <h1 style={{ fontSize: '2.4rem' }}>{title}</h1>
          <p className="muted">{intro}</p>
          <div className="card" style={{ marginTop: 24 }}>
            {sections.map(([h, body]) => <div key={h}><h3>{h}</h3><p>{body}</p></div>)}
            {note && <p style={{ margin: 0 }}><strong style={{ color: 'var(--navy)' }}>Note:</strong> {note}</p>}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
