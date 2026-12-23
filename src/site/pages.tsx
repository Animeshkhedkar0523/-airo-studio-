import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight, Box, Building2, ChevronLeft, ChevronRight, Compass, CookingPot, Eye, Hammer, House, MoveHorizontal, Pause, Play, Ruler, Star as StarIcon, Trees, Users, Wallet, X } from 'lucide-react';
import { CATEGORIES, TYPES } from '../../shared/schema';
import { Pic, Reveal, Star, imgUrl, label, paras, srcSet, useDialog, useSite, vidUrl, type Media } from '../lib';
import { EnquiryForm, tel } from './App';

const ICON: any = { home: House, office: Building2, kitchen: CookingPot, exterior: Trees, cube: Box, tools: Hammer, star: StarIcon, compass: Compass, wallet: Wallet, eye: Eye, people: Users, ruler: Ruler };
const Ico = ({ n, size = 20 }: { n: string; size?: number }) => { const I = ICON[n] || House; return <I size={size} strokeWidth={1.4} aria-hidden="true" />; };
const Arrow = () => <svg className="arr" width="46" height="10" viewBox="0 0 46 10" fill="none" stroke="currentColor" aria-hidden="true"><path d="M0 5h44M40 1l4 4-4 4" /></svg>;
function Go({ to, children }: { to: string; children: ReactNode }) { return /^\//.test(to) ? <Link className="go" to={to}><span>{children}</span><Arrow /></Link> : <a className="go" href={to} target="_blank" rel="noopener"><span>{children}</span><Arrow /></a>; }
const Num = ({ n }: { n?: number }) => n ? <span className="num" aria-hidden="true">{String(n).padStart(2, '0')} /</span> : null;
const pad = (i: number) => String(i + 1).padStart(2, '0');

/* ---------- Home ---------- */
const NUMBERED = ['approach', 'expertise', 'projects', 'process', 'reviews', 'contact'];
export function Home() {
  const { docs, media } = useSite(), B: any = { hero: Hero, strip: Strip, approach: Approach, expertise: Expertise, projects: Work, process: Process, why: Why, build: Build, beforeAfter: Before, reviews: Reviews, contact: Talk };
  const ba = docs.beforeafter, hasBa = ba.on && ba.pairs.some((p: any) => media[p.before] && media[p.after]);
  const list = docs.home.order.filter((o: any) => o.show && B[o.id] && (o.id !== 'beforeAfter' || hasBa)); let n = 0, tone = 0;
  return <>{!list.some((o: any) => o.id === 'hero') && <div className="gap" />}{list.map((o: any) => { const C = B[o.id]; return <C key={o.id} d={docs.home[o.id]} n={NUMBERED.includes(o.id) ? ++n : 0} tone={o.id === 'hero' || o.id === 'strip' || o.id === 'build' ? '' : tone++ % 2 ? 'alt' : ''} />; })}</>;
}
function Loop({ id }: { id: string }) {
  const m = useSite().media[id], v = useRef<HTMLVideoElement>(null), [on, setOn] = useState(false);
  useEffect(() => { const e = v.current; if (!e || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const o = new IntersectionObserver(x => x[0].isIntersecting ? e.play().catch(() => {}) : e.pause()); o.observe(e); return () => o.disconnect(); }, [id]);
  if (!m || m.kind !== 'video') return null;
  return <><video ref={v} src={vidUrl(m)} poster={imgUrl(m, 480)} muted loop playsInline preload="none" aria-label={m.alt} onPlay={() => setOn(true)} onPause={() => setOn(false)} /><button className="vidbtn" onClick={() => on ? v.current!.pause() : v.current!.play()} aria-label={on ? 'Pause video' : 'Play video'}>{on ? <Pause size={15} /> : <Play size={15} />}</button></>;
}
function Hero({ d }: any) {
  const { theme, media } = useSite(), [both, setBoth] = useState(false), first = useRef(theme);
  useEffect(() => { const t = setTimeout(() => setBoth(true), 2500); return () => clearTimeout(t); }, []);
  const show = (t: string) => both || t === first.current || t === theme;
  return <section className="hero"><div className="wrap">
    <div className="hl"><h1 className="word"><span aria-hidden="true"><i>{d.word.slice(0, 1)}</i>{d.word.slice(1)}</span><small aria-hidden="true">{d.sub}</small><span className="sr">{d.word} {d.sub}. {d.caption}</span></h1>
      <div className="plate">{['light', 'dark'].map(t => show(t) && <Pic key={t} id={d[t] && media[d[t]] ? d[t] : d.light} eager={t === first.current} ratio="auto" sizes="(max-width: 800px) 92vw, 66vw" className={t === theme ? 'on' : ''} alt={t === theme ? undefined : ''} />)}</div>
      <div className="under"><p className="lab">{d.caption}</p>{d.btn && <Go to={d.btnLink}>{d.btn}</Go>}</div></div>
    <div className="hr"><div className="panel"><p className="tag">{d.tagline}</p><hr /><p>{d.text}</p>{d.btn2 && <Go to={d.btn2Link}>{d.btn2}</Go>}</div>
      {media[d.video] && <div className="tile"><Loop id={d.video} />{d.videoCredit && <small>{d.videoCredit}</small>}</div>}</div>
  </div></section>;
}
function Strip({ d }: any) {
  const { docs } = useSite(), r = docs.reviews, items: ReactNode[] = d.items.map((x: string) => x);
  if (r.rating) items.splice(1, 0, <a href={docs.contact.mapUrl} target="_blank" rel="noopener"><StarIcon size={13} fill="currentColor" /> {r.rating} on Google{r.count && ` (${r.count} reviews)`}</a>);
  return <section className="strip" aria-label="At a glance"><ul className="wrap">{items.map((x, i) => <li key={i}>{x}</li>)}</ul></section>;
}
function Approach({ d, n, tone }: any) {
  const { docs, media } = useSite(), a = docs.about, r = docs.reviews, stats = a.stats.filter((s: any) => s.value);
  return <section className={`sec ${tone}`}><div className="wrap appr">
    <Reveal><Num n={n} /><h2 className="big"><Star t={d.title} /></h2><p className="lead">{d.text}</p>
      {a.founder.name && <div className="fnd"><p className="lab">{a.founder.role}</p><h3>{a.founder.name}</h3><p>{a.founder.bio}</p></div>}
      <dl className="stats">{r.rating && <div><dt>Google rating{r.count && ` (${r.count})`}</dt><dd>{r.rating}<StarIcon size={18} fill="currentColor" /></dd></div>}{stats.map((s: any) => <div key={s.id}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl>
      {d.btn && <Go to={d.btnLink}>{d.btn}</Go>}</Reveal>
    <Reveal className="duo"><Pic id={d.photo1} sizes="(max-width: 900px) 80vw, 45vw" ratio="4/3" />{media[d.photo2] && <Pic id={d.photo2} sizes="(max-width: 900px) 45vw, 25vw" ratio="4/5" className="over" />}{d.caption && <p className="lab">{d.caption}</p>}</Reveal>
  </div></section>;
}
function Expertise({ d, n, tone }: any) {
  const s = useSite().docs.services.items;
  return <section className={`sec ${tone}`}><div className="wrap"><Reveal className="mid"><Num n={n} /><p className="lab">{d.label}</p><h2><Star t={d.title} /></h2></Reveal>
    <div className="cards">{s.map((x: any, i: number) => <Reveal key={x.id}><Link to={`/services#${x.slug}`} className="card"><span className="shot"><Pic id={x.photo} ratio="4/3" sizes="(max-width: 640px) 92vw, (max-width: 1000px) 46vw, 30vw" alt="" /><b>{pad(i)}</b></span><Ico n={x.icon} /><h3>{x.title}</h3><ArrowUpRight size={16} aria-hidden="true" /><p>{x.short}</p></Link></Reveal>)}</div></div></section>;
}
function Tabs({ list, v, set }: { list: [string, string][]; v: string; set: (s: string) => void }) { return <div className="tabs" role="group" aria-label="Filter">{list.map(([k, l]) => <button key={k} aria-pressed={v === k} onClick={() => set(k)}>{l}</button>)}</div>; }
const tabsFor = (cats: string[]): [string, string][] => [['', 'All'], ...CATEGORIES.filter(c => cats.includes(c[0]))];
const metaOf = (p: any) => [label(CATEGORIES, p.category), p.place, p.type !== 'none' && label(TYPES, p.type)].filter(Boolean).join(' · ');
function PCard({ p, i, sizes, ratio = '4/3' }: any) { return <Link to={`/projects/${p.slug}`} className="proj"><span className="shot"><Pic id={p.cover} ratio={ratio} sizes={sizes} /></span><b>{pad(i)}.</b><div><h3>{p.title}</h3><p className="lab">{metaOf(p)}</p></div></Link>; }
function Work({ d, n, tone }: any) {
  const { docs } = useSite(), all = docs.projects.items.filter((p: any) => p.featured), [c, setC] = useState(''), list = all.filter((p: any) => !c || p.category === c);
  if (!all.length) return null;
  return <section className={`sec ${tone}`}><div className="wrap"><Reveal className="three"><p className="lab">{d.label}</p><div><Num n={n} /><h2 className="big"><Star t={d.title} /></h2></div>{d.btn && <Go to="/projects">{d.btn}</Go>}</Reveal>
    <Tabs list={tabsFor(all.map((p: any) => p.category))} v={c} set={setC} />
    <div className="pgrid" aria-live="polite">{list.map((p: any, i: number) => <PCard key={p.id} p={p} i={i} sizes="(max-width: 640px) 92vw, (max-width: 1000px) 46vw, 30vw" />)}</div></div></section>;
}
function Process({ d, n, tone }: any) {
  return <section className={`sec ${tone}`}><div className="wrap"><Reveal><Num n={n} /><p className="lab">{d.label}</p><h2 className="ten"><Star t={d.title} /></h2></Reveal><ol className="steps">{d.steps.map((s: any, i: number) => <Reveal as="li" key={s.id}><b aria-hidden="true">{pad(i)}.</b><h3>{s.title}</h3><div><p>{s.text}</p><p className="lab">{s.tags}</p></div></Reveal>)}</ol></div></section>;
}
function Why({ d, tone }: any) {
  return <section className={`sec ${tone}`}><div className="wrap why"><Reveal className="stick"><p className="lab">{d.label}</p><h2><Star t={d.title} /></h2><p className="lead">{d.text}</p></Reveal><div className="quad">{d.items.map((x: any) => <Reveal key={x.id}><Ico n={x.icon} size={22} /><h3>{x.title}</h3><p>{x.text}</p></Reveal>)}</div></div></section>;
}
function ClickVideo({ id, credit }: { id: string; credit?: string }) {
  const m = useSite().media[id], [on, setOn] = useState(false); if (!m || m.kind !== 'video') return null;
  return <figure className="click">{on ? <video src={vidUrl(m)} poster={imgUrl(m, 960)} controls autoPlay playsInline aria-label={m.alt} /> : <button onClick={() => setOn(true)}><Pic id={id} ratio="9/16" sizes="(max-width: 800px) 92vw, 25vw" alt="" /><span className="playb"><Play size={20} fill="currentColor" /></span><span className="sr">Play video: {m.alt}</span></button>}{credit && <figcaption className="lab">{credit}</figcaption>}</figure>;
}
function Build({ d }: any) {
  const { media } = useSite(), ph = d.photos.filter((p: string) => media[p]).slice(0, 3);
  return <section className="sec build"><div className="wrap"><Reveal className="split"><div><p className="lab">{d.label}</p><h2 className="big"><Star t={d.title} /></h2></div><p className="lead">{d.text}</p></Reveal><div className="bgrid">{ph.map((p: string) => <Pic key={p} id={p} ratio="auto" sizes="(max-width: 800px) 92vw, 33vw" />)}<ClickVideo id={d.video} credit={d.videoCredit} /></div></div></section>;
}
function Before({ d, tone }: any) {
  const { docs, media } = useSite(), pairs = docs.beforeafter.pairs.filter((p: any) => media[p.before] && media[p.after]), [k, setK] = useState(0), [x, setX] = useState(50), p = pairs[k] || pairs[0];
  return <section className={`sec ${tone}`}><div className="wrap"><Reveal className="split"><div><p className="lab">{d.label}</p><h2><Star t={d.title} /></h2></div>{pairs.length > 1 && <Tabs list={pairs.map((q: any, i: number) => [String(i), q.title || `Pair ${i + 1}`])} v={String(k)} set={v => { setK(+v); setX(50); }} />}</Reveal>
    <div className="ba" style={{ '--x': x + '%' } as any}><Pic id={p.after} ratio="16/9" sizes="92vw" /><div className="bf"><Pic id={p.before} ratio="16/9" sizes="92vw" /></div><b className="l">{p.beforeLabel || 'Before'}</b><b className="r">{p.afterLabel || 'After'}</b><span className="hand"><MoveHorizontal size={18} /></span><input type="range" min={0} max={100} value={x} onChange={e => setX(+e.target.value)} aria-label="Slide to compare before and after" /></div>{p.text && <p className="lead">{p.text}</p>}</div></section>;
}
function Reviews({ d, n, tone }: any) {
  const { docs } = useSite(), r = docs.reviews, [i, setI] = useState(0), q = r.items[i % (r.items.length || 1)]; if (!q && !r.rating) return null;
  const move = (s: number) => setI((i + s + r.items.length) % r.items.length);
  return <section className={`sec ${tone}`}><div className="wrap"><Reveal><Num n={n} /><p className="lab">{d.label}</p><h2><Star t={d.title} /></h2></Reveal><div className="revs">
    {r.rating && <div className="score"><p className="lab">Google rating</p><p className="n">{r.rating}<small>/ 5.0</small></p>{r.count && <p>Based on {r.count} Google reviews for {docs.contact.name}.</p>}{docs.contact.mapUrl && <a className="btn" href={docs.contact.mapUrl} target="_blank" rel="noopener">{d.btn}</a>}</div>}
    {q && <figure className="quote"><blockquote aria-live="polite">“{q.text}”</blockquote><figcaption><div>{q.stars > 0 && <span className="st" aria-label={`${q.stars} out of 5 stars`}>{Array.from({ length: q.stars }, (_, s) => <StarIcon key={s} size={13} fill="currentColor" />)}</span>}<b>{q.name}</b><small>{q.when}</small></div>{r.items.length > 1 && <div className="pg"><span>{i + 1} / {r.items.length}</span><button onClick={() => move(-1)} aria-label="Previous review"><ChevronLeft size={18} /></button><button onClick={() => move(1)} aria-label="Next review"><ChevronRight size={18} /></button></div>}</figcaption></figure>}
  </div></div></section>;
}
function Details() { const c = useSite().docs.contact; return <><dl className="det">{[['Address', c.address], ['Phone', c.phone && <a href={tel(c.phone)}>{c.phone}</a>], ['Email', c.email && <a href={`mailto:${c.email}`}>{c.email}</a>], ['Hours', c.hours]].filter(x => x[1]).map(([k, v]) => <div key={k as string}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>{c.mapUrl && <a className="go mapgo" href={c.mapUrl} target="_blank" rel="noopener"><span>Open in Google Maps</span><Arrow /></a>}</>; }
function Talk({ d, n, tone }: any) { return <section className={`sec ${tone}`} id="contact"><div className="wrap talk"><Reveal><Num n={n} /><h2 className="big"><Star t={d.title} /></h2><p className="lead">{d.text}</p><Details /></Reveal><Reveal><EnquiryForm /></Reveal></div></section>; }

/* ---------- Other pages ---------- */
const Head = ({ lab, title, intro }: any) => <div className="wrap phead">{lab && <p className="lab">{lab}</p>}<h1><Star t={title} /></h1>{intro && <p>{intro}</p>}</div>;
export function About() {
  const { docs, media } = useSite(), a = docs.about, f = a.founder, stats = [docs.reviews.rating && { id: 'g', value: docs.reviews.rating, label: `Google rating (${docs.reviews.count} reviews)` }, ...a.stats].filter((s: any) => s && s.value), team = a.team.filter((t: any) => t.name);
  return <><div className="wrap abtop"><div><p className="lab">{a.label}</p><h1><Star t={a.title} /></h1><p className="lead">{a.intro}</p></div><Pic id={a.photo} ratio="4/5" sizes="(max-width: 800px) 92vw, 42vw" eager /></div>
    <section className="sec alt"><div className="wrap story"><Pic id={a.photo2} ratio="1/1" sizes="(max-width: 800px) 92vw, 40vw" /><Reveal><h2><Star t={a.storyTitle} /></h2><div className="lead">{paras(a.story)}</div>{stats.length > 0 && <dl className="stats">{stats.map((s: any) => <div key={s.id}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl>}</Reveal></div></section>
    {f.name && <section className="sec"><div className="wrap story">{media[f.photo] && <Pic id={f.photo} ratio="4/5" sizes="(max-width: 800px) 92vw, 40vw" />}<div><p className="lab">{f.role}</p><h2>{f.name}</h2><div className="lead">{paras(f.bio)}</div></div></div></section>}
    {team.length > 0 && <section className="sec"><div className="wrap"><h2>The team</h2><div className="cards">{team.map((t: any) => <div key={t.id} className="mate"><Pic id={t.photo} ratio="4/5" sizes="(max-width: 640px) 92vw, 30vw" /><h3>{t.name}</h3><p>{t.role}</p></div>)}</div></div></section>}
    {a.areas.length > 0 && <section className="sec"><div className="wrap areas"><h2>Where we work</h2><div><ul>{a.areas.map((x: string) => <li key={x}>{x}</li>)}</ul><Go to="/projects">See our projects</Go></div></div></section>}</>;
}
export function Services() {
  const { docs, enquire } = useSite(), s = docs.services;
  return <><Head title={s.title} intro={s.intro} /><div className="wrap serv"><nav className="idx" aria-label="Services">{s.items.map((x: any, i: number) => <a key={x.id} href={`#${x.slug}`}><span>{pad(i)}</span>{x.title}</a>)}</nav>
    <div>{s.items.map((x: any, i: number) => <article key={x.id} id={x.slug}><Pic id={x.photo} ratio="16/10" sizes="(max-width: 900px) 92vw, 60vw" eager={!i} /><div className="srow"><b>{pad(i)}.</b><div><h2>{x.title}</h2><p className="lead">{x.text}</p><ul>{x.points.map((p: string) => <li key={p}>{p}</li>)}</ul><div className="btns"><button className="btn" onClick={() => enquire()}>Enquire</button><Go to={x.category ? `/projects?show=${x.category}` : '/projects'}>See projects</Go></div></div></div></article>)}</div></div></>;
}
export function Projects() {
  const { docs } = useSite(), p = docs.projects, tabs = tabsFor(p.items.map((x: any) => x.category)), q = new URLSearchParams(location.search).get('show') || '', [c, setC] = useState(tabs.some(t => t[0] === q) ? q : ''), list = p.items.filter((x: any) => !c || x.category === c);
  return <><Head title={p.title} intro={p.intro} /><div className="wrap pb"><Tabs list={tabs} v={c} set={setC} /><div className="p2" aria-live="polite">{list.map((x: any, i: number) => <PCard key={x.id} p={x} i={i} sizes="(max-width: 700px) 92vw, 46vw" ratio={i % 4 === 1 || i % 4 === 2 ? '4/5' : '4/3'} />)}</div></div></>;
}
export function Project() {
  const { slug } = useParams(), { docs, media } = useSite(), all = docs.projects.items, i = all.findIndex((p: any) => p.slug === slug), p = all[i], [at, setAt] = useState(-1);
  if (!p) return <Missing />;
  const ph: Media[] = [...new Set([p.cover, ...p.photos])].map(x => media[x as string]).filter(Boolean), nx = all[(i + 1) % all.length], rest = ph.slice(1);
  const facts = [['Type', label(CATEGORIES, p.category)], ['Shown here', p.type !== 'none' && label(TYPES, p.type)], ['Location', p.place], ['Size', p.area], ['Year', p.year], ['Credit', p.credit]].filter(f => f[1]);
  return <article className="one"><div className="wrap phead left"><Link className="back" to="/projects"><ChevronLeft size={15} />All projects</Link><h1>{p.title}</h1></div>
    {ph[0] && <div className="wrap"><button className={`cover ${ph[0].h > ph[0].w ? 'tall' : ''}`} onClick={() => setAt(0)} aria-label={`Open photo: ${ph[0].alt}`}><Pic id={ph[0].id} eager sizes="92vw" /></button></div>}
    <div className="wrap info"><div className="lead">{paras(p.text)}</div><dl className="facts">{facts.map(f => <div key={f[0]}><dt>{f[0]}</dt><dd>{f[1]}</dd></div>)}</dl></div>
    <div className={`wrap shots ${rest.length === 1 && rest[0].w > rest[0].h ? 'single' : ''}`}>{rest.map((m, k) => <button key={m.id} onClick={() => setAt(k + 1)} aria-label={`Open photo: ${m.alt}`}><Pic id={m.id} sizes="(max-width: 700px) 92vw, 46vw" /></button>)}{media[p.video] && <ClickVideo id={p.video} credit={media[p.video].credit} />}</div>
    {nx && nx !== p && <Link className="next" to={`/projects/${nx.slug}`}><div className="wrap"><span className="lab">Next project</span><span className="t">{nx.title}</span><Arrow /></div></Link>}
    <Lightbox list={ph} at={at} set={setAt} /></article>;
}
export function Gallery() {
  const { docs, media } = useSite(), g = docs.pages.gallery, all = useMemo(() => Object.values(media).filter(m => m.gallery).sort((a, b) => b.at - a.at), [media]), [c, setC] = useState(''), [at, setAt] = useState(-1), [cols, setCols] = useState(3);
  const list = all.filter(m => !c || (c === 'video' ? m.kind === 'video' : m.category === c)), tabs: [string, string][] = [...tabsFor(all.map(m => m.category)), ...(all.some(m => m.kind === 'video') ? [['video', 'Videos'] as [string, string]] : [])];
  useEffect(() => { const f = () => setCols(innerWidth < 600 ? 2 : innerWidth < 1000 ? 3 : 4); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  // Each picture goes to the shortest column, so reading order stays close to left-to-right.
  const col: { m: Media; i: number }[][] = Array.from({ length: cols }, () => []), hs = Array(cols).fill(0); list.forEach((m, i) => { const k = hs.indexOf(Math.min(...hs)); col[k].push({ m, i }); hs[k] += m.h / m.w; });
  return <><Head lab={g.label} title={g.title} intro={g.intro} /><div className="wrap pb"><div className="gbar"><Tabs list={tabs} v={c} set={setC} /><p className="lab" aria-live="polite">{list.length} / {all.length} items</p></div><div className="mas">{col.map((k, x) => <div key={x}>{k.map(({ m, i }) => <button key={m.id} onClick={() => setAt(i)} aria-label={`${m.kind === 'video' ? 'Play video' : 'Open photo'}: ${m.alt}`}><Pic id={m.id} sizes="(max-width: 600px) 46vw, 23vw" eager={i < cols} />{m.kind === 'video' && <span className="playb"><Play size={18} fill="currentColor" /></span>}</button>)}</div>)}</div></div><Lightbox list={list} at={at} set={setAt} /></>;
}
function Lightbox({ list, at, set }: { list: Media[]; at: number; set: (n: number) => void }) {
  const open = at >= 0 && !!list[at], ref = useDialog(open, () => set(-1)), sx = useRef(0), m = list[at], go = (d: number) => set((at + d + list.length) % list.length);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).tagName === 'VIDEO') return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  if (!open) return null;
  return <div className="lb" ref={ref} role="dialog" aria-modal="true" aria-label="Photo viewer" onTouchStart={e => { sx.current = e.touches[0].clientX; }} onTouchEnd={e => { const d = e.changedTouches[0].clientX - sx.current; if (Math.abs(d) > 50 && list.length > 1) go(d < 0 ? 1 : -1); }}>
    <button className="round x" data-first onClick={() => set(-1)} aria-label="Close"><X size={20} /></button>
    <div className="lbm" onClick={e => e.target === e.currentTarget && set(-1)}>{m.kind === 'video' ? <video key={m.id} src={vidUrl(m)} poster={imgUrl(m, 960)} controls autoPlay playsInline aria-label={m.alt} /> : <img key={m.id} src={imgUrl(m, 1600)} srcSet={srcSet(m)} sizes="94vw" alt={m.alt} />}</div>
    <div className="lbf"><p>{m.alt}{m.credit && <small>{m.credit}</small>}</p>{list.length > 1 && <div className="pg"><span>{at + 1} / {list.length}</span><button onClick={() => go(-1)} aria-label="Previous"><ChevronLeft size={18} /></button><button onClick={() => go(1)} aria-label="Next"><ChevronRight size={18} /></button></div>}</div></div>;
}
export function Contact() {
  const { docs } = useSite(), p = docs.pages.contact, c = docs.contact, r = useRef<HTMLDivElement>(null), [map, setMap] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { setMap(true); o.disconnect(); } }, { rootMargin: '200px' }); if (r.current) o.observe(r.current); return () => o.disconnect(); }, []);
  return <><div className="wrap talk cpage"><div><p className="lab">{p.label}</p><h1><Star t={p.title} /></h1><p className="lead">{p.intro}</p><Details /></div><EnquiryForm /></div>{c.mapEmbed && <div className="map" ref={r}>{map && <iframe src={c.mapEmbed} title={`Map showing ${c.name}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />}</div>}</>;
}
export function Missing() { const m = useSite().docs.pages.missing; return <div className="wrap phead lost"><h1>{m.title}</h1><p>{m.text}</p><Link className="btn" to="/">{m.btn}</Link></div>; }
