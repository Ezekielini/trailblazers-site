'use client';
import { useEffect, useState } from 'react';

export default function CampOutGallery({ initial }) {
  const [photos, setPhotos] = useState(initial);
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const r = await fetch('/api/campout', { cache: 'no-store' });
      const d = await r.json();
      setPhotos(d.photos || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setInterval(refresh, 12000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <div className="panel-head" style={{ marginBottom: 8 }}>
        <div>
          <h2 style={{ marginBottom: 4 }}>The photo gallery</h2>
          <p className="muted" style={{ margin: 0, fontSize: '.88rem' }}>
            {photos.length ? `${photos.length} photo${photos.length === 1 ? '' : 's'} · click any photo to view it full size` : 'No photos yet — drop image files into public/camp-out and they will appear here automatically.'}
          </p>
        </div>
        <button className="btn btn-outline btn-sm" type="button" onClick={refresh} disabled={loading}>
          {loading ? 'Checking…' : 'Refresh gallery'}
        </button>
      </div>

      {photos.length ? (
        <div className="campout-grid">
          {photos.map((p) => (
            <figure key={p.file}>
              <img data-zoom data-caption={p.caption} src={`${p.url}?v=${encodeURIComponent(p.file)}`} alt={p.alt} loading="lazy" />
              <figcaption>{p.caption}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="empty" style={{ padding: '48px 24px', textAlign: 'center' }}>
          <p style={{ fontSize: '2rem', marginBottom: 8 }}>✦</p>
          <p style={{ marginBottom: 0 }}>The gallery is ready for the Camp Out pictures. Check back soon.</p>
        </div>
      )}

      <p className="help" style={{ marginTop: 22, textAlign: 'center' }}>
        Adding more pictures? Drop them into <code>public/camp-out</code> — this page picks them up automatically (no code changes needed).
      </p>
    </>
  );
}
