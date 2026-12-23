import SiteHeader from '../../components/SiteHeader';
import SiteFooter from '../../components/SiteFooter';
import CampOutGallery from './CampOutGallery';
import { getCampOutPhotos } from '../../lib/campout';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Camp Out Gallery — The Trailblazers' };

export default function CampOutPage() {
  const initial = getCampOutPhotos();
  return (
    <>
      <SiteHeader sub="CAMP OUT GALLERY" />
      <main>
        <section className="hero" style={{ padding: '72px 0 52px' }}>
          <div className="wrap" style={{ maxWidth: 860 }}>
            <div className="eyebrow">December Camp Out · Retreat, Reset, Go</div>
            <h1>Moments from the Camp Out.</h1>
            <p className="lead">A little record of the teaching, the conversations, the laughter and the quiet in-between moments. Take your time here — and if you were there, let the pictures bring back what you felt and decided to carry forward.</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="/#camp-out-intro">Back to the intro</a>
              <a className="btn btn-outline" href="/join">Join The Trailblazers</a>
            </div>
          </div>
        </section>
        <section className="section" style={{ paddingTop: 30 }}>
          <div className="wrap">
            <CampOutGallery initial={initial} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
