'use client';
import { useEffect, useState } from 'react';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import EnquiryModal from '../components/EnquiryModal';
import { db } from '../lib/supabase';

const FAQ = [
  ['Is The Trailblazers a course with a graduation date?', 'No. There is no graduation, no fixed end date, and no compulsory final stage. The Trailblazers is an ongoing mentorship community. You remain a member for as long as you want to participate, even after completing all currently assigned materials.'],
  ['How much does it cost?', 'Membership is free. Access is by invitation so the founder can welcome members intentionally.'],
  ['Who can join?', 'The Trailblazers is open to people aged 16 and above. You request an invitation, and the founder reviews and approves requests.'],
  ['What will I learn from?', 'You’ll learn from the founder’s own body of work — his books, Spotify audio teachings and YouTube video teachings — organised into learning pathways with reflections and practical assignments.'],
  ['Do I have to finish at a certain pace?', 'No. Members progress at different speeds. The platform shows you what’s next, but it doesn’t force a fixed calendar. The journey is personal.'],
  ['How is progress tracked?', 'You mark chapters and teachings as complete, and you submit a reflection after each activity. For some items the founder may also add a check-in or assignment. We don’t claim that opening a Spotify or YouTube link proves you listened to or watched the whole thing — your reflection is the meaningful evidence of engagement.'],
  ['Can I read the books online or download them?', 'Both, where the founder permits it. You can read inside the platform, and you may also download a copy when that option is made available for a title. How you engage is your choice.'],
  ['What happens when new books or teachings are added?', 'The founder can add new material at any time and include it in a pathway. As a member, you’ll see new assignments or recommendations — the journey keeps growing.'],
];

const BOOKS = [
  { cover: '', title: 'Things I Wish I Knew Before 20', by: 'Volume 1 · Oluwaferanmi Famawode', desc: 'Lessons and perspective for building a wiser foundation earlier — the kind of clarity that shapes the years ahead.', tag: 'Chapters + reflections' },
  { cover: 'alt1', title: 'The Letter That Completes', by: 'Oluwaferanmi Famawode', desc: 'A work that speaks to wholeness and meaning — inviting the reader to pause, reflect, and see more clearly.', tag: 'Chapters + reflections' },
  { cover: 'alt2', title: 'The Vow: Letters I Wrote to Many Lovers', by: 'Oluwaferanmi Famawode', desc: 'An intimate collection of letters — honest, reflective writing that invites personal examination and growth.', tag: 'Letters + reflections' },
];

export default function Home() {
  const [enquiry, setEnquiry] = useState(false);
  const [campout, setCampout] = useState([]);
  const [contact, setContact] = useState({ msg: '', err: '', sending: false });
  const openEnquiry = () => setEnquiry(true);

  useEffect(() => {
    fetch('/api/campout', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setCampout(d.photos || []))
      .catch(() => {});
  }, []);

  async function sendContact(e) {
    e.preventDefault();
    setContact({ ...contact, msg: '', err: '', sending: true });
    const form = Object.fromEntries(new FormData(e.target));
    const { error } = await db.from('contact_messages').insert({
      name: form.name.trim(), email: form.email.trim().toLowerCase(), message: form.message.trim(),
    });
    setContact(error
      ? { msg: '', err: error.message, sending: false }
      : { msg: 'Message received. The founder/team will respond using the approved contact channel.', err: '', sending: false });
    if (!error) e.target.reset();
  }

  const teaserPhotos = campout.length >= 2
    ? campout.slice(0, 2)
    : [campout[0] || { url: '/img/retreat.jpg', caption: 'December Camp Out — Retreat, Reset, Go' },
       { url: '/img/teaching.jpg', caption: 'Teaching at the retreat' }];

  return (
    <>
      <SiteHeader sub="LEARN • GROW • BECOME" onOpenEnquiry={openEnquiry} />

      <section className="hero" id="home">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">A founder-led learning community</div>
            <h1>There is more <br />to become.</h1>
            <p className="lead">The Trailblazers is a continuous mentorship and learning community shaped by the books, teachings and guidance of <strong>Oluwaferanmi Famawode</strong>. Read, listen, watch, reflect — and keep growing at your own pace.</p>
            <div className="hero-actions">
              <button className="btn btn-primary" type="button" onClick={openEnquiry}>Request an invitation</button>
              <a className="btn btn-outline" href="#learning">See how it works</a>
            </div>
            <div className="hero-note"><span>◆</span><div><strong>No graduation. No fixed end date.</strong> The Trailblazers is an ongoing journey — you remain for as long as you want to participate, and you move at your own pace.</div></div>
            <a className="hero-scroll" href="#about"><i></i> Scroll to explore</a>
          </div>
          <div className="hero-visual">
            <div className="hero-frame" data-tilt>
              <img className="pic" data-zoom data-caption="December Camp Out — Retreat, Reset, Go" src="/img/retreat.jpg" alt="December Camp Out poster: Retreat, Reset, Go" />
              <div className="hero-badge top">December Camp Out<small>Retreat · Reset · Go</small></div>
              <div className="hero-badge bottom">The Trailblazers<small>Learn · Grow · Become</small></div>
            </div>
          </div>
        </div>
      </section>

      <div className="trust-strip">
        <div className="wrap trust-grid">
          <div className="trust-item"><strong>Founder-led</strong>Learn directly from the founder's own work and teaching.</div>
          <div className="trust-item"><strong>3 learning formats</strong>Books, Spotify audio and YouTube video teachings.</div>
          <div className="trust-item"><strong>Your own pace</strong>Move through the journey in the way that fits your life.</div>
          <div className="trust-item"><strong>Free, by invitation</strong>A curated community for people aged 16 and above.</div>
        </div>
      </div>
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...Array(2)].map((_, k) => [
            'Learn · Grow · Become', 'Free & by Invitation', 'Ages 16+', 'No Graduation · No End Date',
            'Read · Listen · Watch · Reflect', 'Founder-Led Mentorship',
          ].map((w) => <span key={`${k}-${w}`}>{w}</span>))}
        </div>
      </div>

      <section className="section" id="about">
        <div className="wrap grid-2" style={{ alignItems: 'start', gap: 48 }}>
          <div>
            <div className="eyebrow">About The Trailblazers</div>
            <h2>A place built for people who want to become more.</h2>
            <p className="muted" style={{ fontSize: '1.02rem' }}>The Trailblazers exists to give people a structured, honest space to grow — through the real work, words and teachings of Oluwaferanmi Famawode. It is not a course you rush through. It is a living library and mentorship community you can return to as you grow.</p>
            <p className="muted">Every book, every audio teaching, every video and every reflection is part of one coherent journey: to help you think clearly, live intentionally and keep becoming.</p>
            <div style={{ marginTop: 22, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <span className="pill">Intentional learning</span>
              <span className="pill sage">Personal growth</span>
              <span className="pill navy">Ongoing journey</span>
            </div>
          </div>
          <div className="grid-2" style={{ gap: 16 }}>
            <div className="card soft"><div className="icon">◓</div><h3>Vision</h3><p>A community where people are continually shaped by wisdom, reflection and practical growth.</p></div>
            <div className="card soft"><div className="icon">✎</div><h3>Mission</h3><p>To make the founder's books and teachings accessible in a structured way that leads to real-life application.</p></div>
            <div className="card soft"><div className="icon">✦</div><h3>Purpose</h3><p>To create a permanent digital home for mentorship, not a one-off programme.</p></div>
            <div className="card soft"><div className="icon">∞</div><h3>Promise</h3><p>No finish line. You stay as long as the journey is serving you.</p></div>
          </div>
        </div>
      </section>

      <section className="section alt" id="founder">
        <div className="wrap founder-grid">
          <div className="founder-photo"><img className="pic" data-zoom src="/img/founder.jpg" alt="Oluwaferanmi Famawode seated with a laptop" loading="lazy" /></div>
          <div>
            <div className="eyebrow">Meet the founder</div>
            <h2>Oluwaferanmi Famawode</h2>
            <p className="muted" style={{ fontSize: '1.02rem' }}>The Trailblazers is built around the life work, writings and teachings of Oluwaferanmi Famawode is the primary mentor, teacher and content owner of this community.</p>
            <p className="muted">Through his books, Spotify audio teachings and YouTube teachings, he invites people into an honest process of learning, reflection and personal becoming. The platform brings that body of work into one place — so members don't just consume content, they engage with it deeply and apply it.</p>
            <div className="callout" style={{ margin: '20px 0' }}>
              <strong>A note on this profile.</strong> The final approved biography, portrait, credentials and public links will be supplied by the founder before launch. This page is structured to hold that approved content.
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <a className="btn btn-outline btn-sm" href="#books">Explore the library</a>
              <button className="btn btn-ghost btn-sm" type="button" onClick={openEnquiry}>Join the journey →</button>
            </div>
            <div className="signature">Oluwaferanmi Famawode <span>Founder &amp; Primary Mentor, The Trailblazers</span></div>
          </div>
        </div>
      </section>

      <section className="section" id="gallery">
        <div className="wrap">
          <div className="section-head center">
            <div className="eyebrow">From the retreat</div>
            <h2>Moments from the journey.</h2>
          </div>
          <div className="gallery">
            <figure><img className="pic" data-zoom src="/img/teaching.jpg" alt="Teaching at the retreat" loading="lazy" /><figcaption>Teaching at the retreat</figcaption></figure>
            <figure><img className="pic" data-zoom src="/img/speaking.jpg" alt="Speaking with a headset microphone" loading="lazy" /><figcaption>Speaking with a headset microphone</figcaption></figure>
          </div>
        </div>
      </section>

      <section className="section alt campout-teaser-wrap" id="camp-out-intro">
        <div className="wrap campout-teaser">
          <div>
            <div className="eyebrow">December Camp Out</div>
            <h2>Retreat. Reset. Go.</h2>
            <p className="muted" style={{ fontSize: '1.02rem' }}>A glimpse into the Camp Out — the teaching, the conversations, the quiet moments and the people who showed up ready to grow. We’re gathering the photos here as a living record of the journey.</p>
            <p className="muted">{campout.length > 0 ? `${campout.length} photo${campout.length === 1 ? '' : 's'} in the gallery so far. More will be added as they come in.` : 'The full Camp Out gallery is being prepared — step inside to see what’s there and check back as new photos arrive.'}</p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 22 }}>
              <a className="btn btn-primary" href="/camp-out">Explore the Camp Out gallery →</a>
              <button className="btn btn-outline" type="button" onClick={openEnquiry}>Request an invitation</button>
            </div>
          </div>
          <div className="teaser-shots">
            {teaserPhotos.map((p, i) => (
              <figure key={i}>
                <img data-zoom data-caption={p.caption} src={p.url} alt={p.caption} loading="lazy" />
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="learning">
        <div className="wrap">
          <div className="section-head center">
            <div className="eyebrow">The learning philosophy</div>
            <h2>Read. Listen. Watch. Reflect. Apply.</h2>
            <p className="muted">Learning here is not passive. The platform brings the founder's work together into one structured experience — so you can take it in, think on it, and live it out.</p>
          </div>
          <div className="grid-4">
            <div className="card"><div className="icon">📖</div><h3>Read</h3><p>Work through the founder's books chapter by chapter, with notes and reading progress that stays with you.</p></div>
            <div className="card"><div className="icon">🎙</div><h3>Listen</h3><p>Engage with Spotify audio teachings — organised by topic and pathway, not lost in a feed.</p></div>
            <div className="card"><div className="icon">▶</div><h3>Watch</h3><p>Learn from YouTube teachings brought into the same learning hub alongside books and audio.</p></div>
            <div className="card"><div className="icon">✍</div><h3>Reflect &amp; apply</h3><p>Write reflections per activity, answer check-ins, and complete practical assignments that turn insight into action.</p></div>
          </div>
          <div className="callout" style={{ marginTop: 24, maxWidth: 900 }}>
            <strong>Honest progress.</strong> When you finish a teaching, you confirm it and submit a reflection or check-in. We don't pretend a link click proves you listened to or watched every minute — your reflection is the real evidence of engagement.
          </div>
        </div>
      </section>

      <section className="section alt" id="books">
        <div className="wrap">
          <div className="section-head" style={{ display: 'flex', justifyContent: 'space-between', gap: 24, alignItems: 'end', maxWidth: 'none', flexWrap: 'wrap' }}>
            <div style={{ maxWidth: 680 }}>
              <div className="eyebrow">The founder's library</div>
              <h2>Books at the heart of the journey.</h2>
              <p className="muted">The library begins with these three works by Oluwaferanmi Famawode — and it will keep growing as new books and teachings are published.</p>
            </div>
            <div><span className="pill">Growing library</span></div>
          </div>
          <div className="grid-3">
            {BOOKS.map((b) => (
              <article className="book-card" key={b.title} data-tilt>
                <div className={`book-cover ${b.cover}`}>
                  <span className="book-tag">Founder’s Library</span>
                  <h3>{b.title}</h3>
                  <div className="by">{b.by}</div>
                </div>
                <div className="book-body">
                  <p>{b.desc}</p>
                  <div className="meta-row"><span className="pill">Book</span><span className="pill sage">{b.tag}</span></div>
                </div>
              </article>
            ))}
          </div>
          <p className="muted" style={{ marginTop: 18, fontSize: '.84rem' }}>* Final cover artwork, descriptions and chapter/letter structure will be supplied by the founder. Members access full materials inside the secure portal (read online or download — your choice, as permitted per title).</p>
        </div>
      </section>

      <section className="section" id="how">
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">How it works</div>
            <h2>A simple path into a continuous journey.</h2>
            <p className="muted">No complicated enrolment. No cohort calendar. Just a clear way in — and a meaningful way forward.</p>
          </div>
          <div className="steps">
            {[
              ['01', 'Request an invitation', 'Send a short request. Membership is free and by invitation, for people aged 16 and above.'],
              ['02', 'Get welcomed', 'The founder reviews your request and, when accepted, activates your secure personal learning space.'],
              ['03', 'Follow your pathway', 'Start with the books and teachings arranged for you — in order, at your own pace.'],
              ['04', 'Reflect & apply', 'After each activity, submit a reflection or complete an assignment so the learning becomes real.'],
              ['05', 'Keep becoming', 'There is no graduation. New teachings are added over time, and you stay as long as you want.'],
            ].map(([n, t, d]) => <div className="step" key={n}><div className="num">{n}</div><h3>{t}</h3><p>{d}</p></div>)}
          </div>
        </div>
      </section>

      <section className="section navy">
        <div className="wrap grid-2" style={{ alignItems: 'center', gap: 40 }}>
          <div>
            <div className="eyebrow" style={{ color: '#d8c9a8' }}>The learning experience</div>
            <h2>One library. One journey.<br />Your pace.</h2>
            <p className="muted">Books, Spotify teachings and YouTube teachings live together in one member hub — organised into pathways the founder can grow over time. You can always revisit earlier materials.</p>
          </div>
          <div className="grid-2" style={{ gap: 16 }}>
            {[
              ['Personal dashboard', 'See your next step, your progress and recent announcements in one place.'],
              ['Reflection journal', 'Write a reflection after each activity and keep a private record of your growth.'],
              ['Assignments & feedback', 'Apply what you learn through practical tasks and receive founder feedback.'],
              ['Mentorship sessions', 'See scheduled sessions, joining details and related materials when available.'],
            ].map(([t, d]) => (
              <div className="card" key={t} style={{ background: 'rgba(255,255,255,.06)', borderColor: 'rgba(255,255,255,.12)' }}>
                <h3 style={{ color: '#fff' }}>{t}</h3><p style={{ color: '#c9d5e3' }}>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="join">
        <div className="wrap">
          <div className="join-banner">
            <div>
              <div className="eyebrow" style={{ color: '#d8c9a8' }}>Join The Trailblazers</div>
              <h2>Begin the journey.</h2>
              <p>Membership is <strong style={{ color: '#fff' }}>free</strong> and <strong style={{ color: '#fff' }}>by invitation</strong>, open to people aged <strong style={{ color: '#fff' }}>16 and above</strong>. Request an invitation and the founder will review it personally.</p>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', flexShrink: 0 }}>
              <button className="btn btn-gold" type="button" onClick={openEnquiry}>Request an invitation</button>
              <a className="btn btn-outline" href="#contact" style={{ borderColor: 'rgba(255,255,255,.35)', color: '#fff' }}>Ask a question</a>
            </div>
          </div>
        </div>
      </section>

      <section className="section alt" id="contact">
        <div className="wrap grid-2" style={{ gap: 40, alignItems: 'start' }}>
          <div>
            <div className="eyebrow">Contact</div>
            <h2>Questions? Let's talk.</h2>
            <p className="muted">If you want to know more about The Trailblazers, the learning journey, or the invitation process, send a message. The founder/team will respond using the approved contact channel.</p>
            <div className="card" style={{ marginTop: 22 }}>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: 'var(--navy)' }}>Email</strong><br /><span className="muted">hello@thetrailblazers.com <em>(placeholder — replace with founder's approved email)</em></span></p>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: 'var(--navy)' }}>Membership</strong><br /><span className="muted">Free · by invitation · ages 16+</span></p>
              <p style={{ margin: 0 }}><strong style={{ color: 'var(--navy)' }}>Social / channels</strong><br /><span className="muted">Founder Spotify and YouTube links to be added on approval.</span></p>
            </div>
          </div>
          <div className="card">
            <h3 style={{ marginBottom: 16 }}>Send a message</h3>
            <form onSubmit={sendContact}>
              <div className="field"><label htmlFor="cName">Full name</label><input id="cName" name="name" required placeholder="Your name" /></div>
              <div className="field"><label htmlFor="cEmail">Email address</label><input id="cEmail" name="email" type="email" required placeholder="you@example.com" /></div>
              <div className="field"><label htmlFor="cMsg">Message</label><textarea id="cMsg" name="message" required placeholder="How can we help?" /></div>
              <button className="btn btn-primary" type="submit" disabled={contact.sending}>{contact.sending ? 'Sending…' : 'Send message'}</button>
              {contact.msg && <p className="help" style={{ marginTop: 10, color: 'var(--ok)' }}>{contact.msg}</p>}
              {contact.err && <p className="help" style={{ marginTop: 10, color: 'var(--danger)' }}>{contact.err}</p>}
            </form>
          </div>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="wrap" style={{ maxWidth: 900 }}>
          <div className="section-head center"><div className="eyebrow">FAQ</div><h2>Good questions, honest answers.</h2></div>
          <div className="faq-list">
            {FAQ.map(([q, a]) => (
              <div className="faq-item" key={q}>
                <button className="faq-q" type="button">{q} <span>+</span></button>
                <div className="faq-a">{a}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter onOpenEnquiry={openEnquiry} />
      <EnquiryModal show={enquiry} onClose={() => setEnquiry(false)} />
    </>
  );
}
