import './site.css';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import { SiteCtx, Star, imgUrl, useDialog, useSite, type Site } from '../lib';
import { lookCss } from '../../shared/schema';
import { About, Contact, Gallery, Home, Missing, Project, Projects, Services } from './pages';

const boot = (() => { const e = document.getElementById('site-data'); try { return e ? JSON.parse(e.textContent!) : null; } catch { return null; } })();

export default function SiteApp() {
  const [data, setData] = useState<any>(boot), [err, setErr] = useState(false);
  const [theme, setT] = useState(document.documentElement.dataset.theme || 'light');
  const [form, setForm] = useState<{ open: boolean; type: string }>({ open: false, type: '' });
  useEffect(() => { if (!data) fetch('/api/content' + location.search).then(r => r.json()).then(setData).catch(() => setErr(true)); }, []);
  const setTheme = (t: string) => { document.documentElement.dataset.theme = t; document.cookie = `theme=${t}; path=/; max-age=31536000; samesite=lax`; setT(t); };
  const enquire = useCallback((type = '') => setForm({ open: true, type }), []);
  if (err) return <p className="oops">The page could not load. Please refresh.</p>;
  if (!data) return null;
  const site: Site = { ...data, theme, setTheme, enquire };
  return <SiteCtx.Provider value={site}>
    {!document.getElementById('look') && <style>{lookCss(data.docs.look)}</style>}
    <a className="skip" href="#main">Skip to content</a>
    <Track /><Header />
    <main id="main" tabIndex={-1}><Routes>
      <Route path="/" element={<Home />} /><Route path="/about" element={<About />} /><Route path="/services" element={<Services />} />
      <Route path="/projects" element={<Projects />} /><Route path="/projects/:slug" element={<Project />} />
      <Route path="/gallery" element={<Gallery />} /><Route path="/contact" element={<Contact />} /><Route path="*" element={<Missing />} />
    </Routes><Band /></main>
    <Footer /><WhatsApp />
    <Drawer open={form.open} type={form.type} close={() => setForm(f => ({ ...f, open: false }))} />
    {data.preview && <div className="previewing">Preview of your draft. Visitors do not see this yet. <a href="/admin">Back to admin</a></div>}
  </SiteCtx.Provider>;
}
function Track() {
  const { pathname, hash } = useLocation(), { docs } = useSite();
  useEffect(() => {
    const p = docs.projects.items.find((x: any) => '/projects/' + x.slug === pathname), s = docs.seo.pages.find((x: any) => x.path === pathname);
    document.title = p ? `${p.title} | ${docs.contact.name}` : s?.title || docs.contact.name;
    const el = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (el) el.scrollIntoView(); else window.scrollTo({ top: 0, behavior: 'instant' as any });
  }, [pathname, hash]);
  return null;
}
export function Logo() {
  const { docs, media, theme } = useSite(), l = docs.look, m = media[theme === 'dark' ? l.logoDark || l.logoLight : l.logoLight];
  return <Link to="/" className="logo" aria-label={`${docs.contact.name}, home`}>{m ? <img src={imgUrl(m, 480)} alt="" width={m.w} height={m.h} /> : <><b>{l.logoWord}</b><small>{l.logoSub}</small></>}</Link>;
}
const wa = (n: string, t = '') => `https://wa.me/${n.replace(/\D/g, '')}${t ? `?text=${encodeURIComponent(t)}` : ''}`;
const tel = (p: string) => 'tel:' + p.replace(/[^\d+]/g, '');
function NavItem({ n, ...p }: any) { return /^\//.test(n.url) ? <NavLink to={n.url} end={n.url === '/'} {...p}>{n.label}</NavLink> : <a href={n.url} {...p}>{n.label}</a>; }

function Header() {
  const { docs, theme, setTheme, enquire } = useSite(), [solid, setSolid] = useState(false), [open, setOpen] = useState(false), { pathname } = useLocation();
  useEffect(() => { const f = () => setSolid(scrollY > 40); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useEffect(() => setOpen(false), [pathname]);
  const ref = useDialog(open, () => setOpen(false)), nav = docs.menu.nav.filter((n: any) => n.show), c = docs.contact;
  const Theme = <button className="round" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Use the light theme' : 'Use the dark theme'}>{theme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}</button>;
  return <><header className={solid ? 'top solid' : 'top'}><div className="wrap">
    <Logo />
    <nav aria-label="Main">{nav.map((n: any) => <NavItem key={n.id} n={n} />)}</nav>
    <div className="tools">{Theme}<button className="pill" onClick={() => enquire()}>{docs.menu.enquire}<ArrowUpRight size={15} /></button><button className="round burger" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><Menu size={19} /></button></div>
  </div></header>
  {open && <div className="sheet" ref={ref} role="dialog" aria-modal="true" aria-label="Menu">
    <div className="sheettop"><Logo /><button className="round" onClick={() => setOpen(false)} aria-label="Close menu"><X size={19} /></button></div>
    <nav>{nav.map((n: any, i: number) => <NavItem key={n.id} n={n} style={{ '--i': i }} />)}</nav>
    <div className="sheetfoot">{c.phone && <a href={tel(c.phone)}>{c.phone}</a>}<button className="btn" onClick={() => { setOpen(false); setTimeout(() => enquire(), 0); }}>{docs.menu.enquire}</button></div>
  </div>}</>;
}
function Band() {
  const { docs } = useSite(), b = docs.menu.cta, c = docs.contact; if (!b.show) return null;
  return <section className="band"><div className="wrap"><div><p className="lab">{b.label}</p><h2><Star t={b.title} /></h2></div><div><p>{b.text}</p><div className="btns">
    {c.phone && <a className="btn" href={tel(c.phone)}>{b.call} · {c.phone}</a>}{c.whatsapp && <a className="btn line" href={wa(c.whatsapp)} target="_blank" rel="noopener">{b.wa}</a>}</div></div></div></section>;
}
function Footer() {
  const { docs } = useSite(), c = docs.contact;
  return <footer className="foot"><div className="wrap">
    <div><Logo /><p>{docs.menu.footerText}</p></div>
    <div><h2>Pages</h2>{docs.menu.nav.filter((n: any) => n.show).map((n: any) => <NavItem key={n.id} n={n} />)}</div>
    <div><h2>Services</h2>{docs.services.items.map((s: any) => <Link key={s.id} to={`/services#${s.slug}`}>{s.title}</Link>)}</div>
    <div><h2>Studio</h2><address>{c.address}</address>{c.phone && <a href={tel(c.phone)}>{c.phone}</a>}{c.email && <a href={`mailto:${c.email}`}>{c.email}</a>}{c.mapUrl && <a href={c.mapUrl} target="_blank" rel="noopener">Google Maps</a>}{c.social.filter((s: any) => s.url).map((s: any) => <a key={s.id} href={s.url} target="_blank" rel="noopener">{s.label}</a>)}</div>
  </div><div className="wrap legal">© {new Date().getFullYear()} {docs.menu.copyright}</div></footer>;
}
export const WaIcon = ({ size = 28 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a9.9 9.9 0 0 0-8.500 15L2 22l5.200-1.400A10 10 0 1 0 12 2Zm0 18.200c-1.500 0-3-.4-4.200-1.200l-.3-.2-3.100.8.8-3-.2-.3A8.200 8.200 0 1 1 12 20.200Zm4.600-6.100c-.3-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.100l-.8 1c-.1.200-.3.200-.5.100a6.800 6.800 0 0 1-3.400-3c-.3-.4.300-.4.700-1.300.1-.2 0-.3 0-.5l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.300-.8.8-1.100 1.900-.8 3a9.600 9.600 0 0 0 3.700 4.500c2 1.200 3.600 1.500 4.800 1.100.7-.2 1.300-.8 1.500-1.400.1-.4.1-.7.100-.8l-.4-.1Z" /></svg>;
function WhatsApp() { const c = useSite().docs.contact; return c.whatsapp ? <a className="wa" href={wa(c.whatsapp)} target="_blank" rel="noopener" aria-label="Message us on WhatsApp"><WaIcon /></a> : null; }

export function EnquiryForm({ type = '' }: { type?: string }) {
  const { docs } = useSite(), f = docs.contact.form, c = docs.contact;
  const [v, set] = useState<any>({ name: '', phone: '', email: '', type, budget: '', message: '', company_url: '' }), [st, setSt] = useState<'idle' | 'busy' | 'done'>('idle'), [er, setEr] = useState<any>({});
  const on = (k: string) => ({ id: `q-${k}`, name: k, value: v[k], onChange: (e: any) => { set({ ...v, [k]: e.target.value }); setEr((x: any) => ({ ...x, [k]: '', all: '' })); }, 'aria-invalid': !!er[k], 'aria-describedby': er[k] ? `e-${k}` : undefined });
  const check = () => { const e: any = {}; if (v.name.trim().length < 2) e.name = 'Please enter your name.'; if (!/^[+\d][\d\s()-]{7,19}$/.test(v.phone.trim())) e.phone = 'Please enter a valid phone number.'; if (v.email && !/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = 'Please check the email address.'; setEr(e); const k = Object.keys(e)[0]; if (k) (document.activeElement?.closest('form')?.querySelector(`[name=${k}]`) as any)?.focus(); return !k; };
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (st === 'busy' || !check()) return; setSt('busy');
    try { const r = await fetch('/api/enquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...v, email: v.email.trim(), page: location.pathname }) }), j: any = await r.json(); if (!r.ok) { setEr({ [j.field || 'all']: j.error }); setSt('idle'); } else setSt('done'); }
    catch { setEr({ all: 'This could not be sent. Check your connection, or call the studio.' }); setSt('idle'); }
  };
  const viaWa = () => open(wa(c.whatsapp, [`Hello ${c.name}, I would like to discuss a project.`, v.name && `Name: ${v.name}`, v.phone && `Phone: ${v.phone}`, v.type && `Property: ${v.type}`, v.budget && `Budget: ${v.budget}`, v.message].filter(Boolean).join('\n')), '_blank', 'noopener');
  if (st === 'done') return <div className="sent" role="status"><h3>Enquiry sent</h3><p>{f.success}</p></div>;
  const F = (k: string, l: string, p: any = {}) => <div className="f"><label htmlFor={`q-${k}`}>{l}</label><input {...on(k)} {...p} />{er[k] && <small id={`e-${k}`}>{er[k]}</small>}</div>;
  return <form className="enq" onSubmit={send} noValidate>
    {F('name', 'Your name', { autoComplete: 'name', required: true, maxLength: 100 })}
    <div className="two">{F('phone', 'Phone number', { type: 'tel', autoComplete: 'tel', required: true, maxLength: 20 })}{F('email', 'Email (optional)', { type: 'email', autoComplete: 'email', maxLength: 200 })}</div>
    <div className="two"><div className="f"><label htmlFor="q-type">Property type</label><select {...on('type')}><option value="">Choose one</option>{f.types.map((t: string) => <option key={t}>{t}</option>)}</select></div>{F('budget', 'Budget (optional)', { maxLength: 100 })}</div>
    <div className="f"><label htmlFor="q-message">What are you planning?</label><textarea rows={4} maxLength={3000} {...on('message')} /></div>
    <div className="trap" aria-hidden="true"><input tabIndex={-1} autoComplete="off" name="company_url" value={v.company_url} onChange={e => set({ ...v, company_url: e.target.value })} /></div>
    {er.all && <p className="formerr" role="alert">{er.all}</p>}
    <button className="btn wide" disabled={st === 'busy'}>{st === 'busy' ? 'Sending…' : f.btn}</button>
    {c.whatsapp && <button type="button" className="waline" onClick={viaWa}><WaIcon size={17} />{f.waBtn}</button>}
  </form>;
}
function Drawer({ open, type, close }: { open: boolean; type: string; close: () => void }) {
  const ref = useDialog(open, close), f = useSite().docs.contact.form; if (!open) return null;
  return <div className="veil" onMouseDown={e => e.target === e.currentTarget && close()}><div className="drawer" ref={ref} role="dialog" aria-modal="true" aria-labelledby="dr-t"><button className="round" onClick={close} aria-label="Close"><X size={19} /></button><h2 id="dr-t"><Star t={f.title} /></h2><p>{f.text}</p><EnquiryForm type={type} /></div></div>;
}
export { tel, wa };
