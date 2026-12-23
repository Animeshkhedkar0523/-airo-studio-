import { useEffect, useRef, useState } from 'react';
import { Check, Film, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { CATEGORIES, SCHEMA } from '../../shared/schema';
import { imgUrl, useDialog, vidUrl, type Media } from '../lib';
import { api, upload } from './api';
import { useAdmin } from './Admin';

type Job = { id: number; name: string; p: number; err?: string };
let jid = 0;
function useUploads(after?: (m: Media) => void) {
  const { addMedia, toast, busyRef } = useAdmin(), [jobs, setJobs] = useState<Job[]>([]), up = (id: number, x: Partial<Job>) => setJobs(j => j.map(y => y.id === id ? { ...y, ...x } : y));
  const add = async (files: File[], replaces?: string) => {
    const list = files.map(f => ({ id: ++jid, name: f.name, p: 0, f })); setJobs(j => [...j.filter(x => !x.err), ...list.map(({ f, ...x }) => x)]); let ok = 0; busyRef.current++;
    for (const x of list) try { const m = await upload(x.f, p => up(x.id, { p }), replaces); addMedia(m); after?.(m); ok++; setJobs(j => j.filter(y => y.id !== x.id)); } catch (e: any) { up(x.id, { err: e.message }); }
    busyRef.current--; if (ok) toast(replaces ? 'File replaced.' : `${ok} file${ok > 1 ? 's' : ''} added.`);
  };
  const view = jobs.length > 0 && <ul className="jobs" aria-live="polite">{jobs.map(j => <li key={j.id} className={j.err ? 'bad' : ''}><span>{j.name}</span>{j.err ? <b>{j.err}</b> : <progress value={j.p} max={1} aria-label={`Uploading ${j.name}`} />}{j.err && <button className="ic" onClick={() => setJobs(a => a.filter(y => y.id !== j.id))} aria-label="Clear message"><X size={15} /></button>}</li>)}</ul>;
  return { add, view };
}
function Drop({ add, kind }: { add: (f: File[]) => void; kind?: string }) {
  const [over, setOver] = useState(false), r = useRef<HTMLInputElement>(null);
  return <div className={`drop ${over ? 'over' : ''}`} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); add([...e.dataTransfer.files]); }}>
    <button type="button" className="b" onClick={() => r.current!.click()}><Upload size={17} />{kind === 'video' ? 'Upload a video' : kind ? 'Upload photos' : 'Upload photos or videos'}</button><p>or drop them here. JPG, PNG or WebP up to 15 MB, MP4 up to 40 MB.</p>
    <input ref={r} type="file" multiple hidden accept={kind === 'video' ? 'video/mp4' : kind ? 'image/jpeg,image/png,image/webp' : 'image/jpeg,image/png,image/webp,video/mp4'} onChange={e => { add([...e.target.files!]); e.target.value = ''; }} /></div>;
}
function Filter({ v, set, q, setQ, videos }: any) { return <div className="filt"><input type="search" placeholder="Search photos" aria-label="Search photos" value={q} onChange={e => setQ(e.target.value)} /><select aria-label="Category" value={v} onChange={e => set(e.target.value)}><option value="">All categories</option>{CATEGORIES.map(c => <option key={c[0]} value={c[0]}>{c[1]}</option>)}{videos && <option value="video">Videos</option>}</select></div>; }
const match = (m: Media, c: string, q: string) => (!c || (c === 'video' ? m.kind === 'video' : m.category === c)) && (!q || `${m.title} ${m.alt} ${m.credit}`.toLowerCase().includes(q.toLowerCase()));
const order = (a: Media, b: Media) => b.at - a.at;

export function MediaPicker({ kind, many, chosen, close, done }: { kind: string; many: boolean; chosen: string[]; close: () => void; done: (ids: string[]) => void }) {
  const { media } = useAdmin(), [sel, setSel] = useState<string[]>([]), [c, setC] = useState(''), [q, setQ] = useState(''), ref = useDialog(true, close);
  const { add, view } = useUploads(m => m.kind === kind && setSel(s => many ? [...s, m.id] : [m.id])), list = Object.values(media).filter(m => m.kind === kind && match(m, c, q)).sort(order);
  return <div className="modal" onMouseDown={e => e.target === e.currentTarget && close()}><div className="picker" ref={ref} role="dialog" aria-modal="true" aria-label={kind === 'video' ? 'Choose a video' : 'Choose photos'}>
    <header><h2>{kind === 'video' ? 'Choose a video' : many ? 'Choose photos' : 'Choose a photo'}</h2><button type="button" className="ic" onClick={close} aria-label="Close"><X size={20} /></button></header>
    <div className="pbody"><Drop add={f => add(many ? f : f.slice(0, 1))} kind={kind} />{view}<Filter v={c} set={setC} q={q} setQ={setQ} />
      <div className="mgrid">{list.map(m => { const on = sel.includes(m.id); return <button type="button" key={m.id} aria-pressed={on} onClick={() => setSel(many ? on ? sel.filter(x => x !== m.id) : [...sel, m.id] : [m.id])}><img src={imgUrl(m, 480)} alt={m.alt || m.title} loading="lazy" />{on && <i><Check size={18} /></i>}{chosen.includes(m.id) && <em>Already here</em>}</button>; })}</div>{!list.length && <p className="empty">No files match. Upload one above.</p>}</div>
    <footer><button type="button" className="b line" onClick={close}>Cancel</button><button type="button" className="b" disabled={!sel.length} onClick={() => done(sel)}>{many && sel.length ? `Add ${sel.length}` : 'Use this'}</button></footer></div></div>;
}
export function MediaScreen() {
  const { media } = useAdmin(), [c, setC] = useState(''), [q, setQ] = useState(''), [at, setAt] = useState(''), { add, view } = useUploads(), all = Object.values(media), list = all.filter(m => match(m, c, q)).sort(order);
  return <><h1>Gallery & media</h1><p className="hint">Every photo and video on the website. Open one to change its text or replace it.</p><Drop add={add} />{view}<Filter v={c} set={setC} q={q} setQ={setQ} videos /><p className="hint">{list.length} of {all.length} files</p>
    <div className="mgrid">{list.map(m => <button key={m.id} onClick={() => setAt(m.id)} aria-label={`Edit ${m.title}`}><img src={imgUrl(m, 480)} alt="" loading="lazy" />{m.kind === 'video' && <i className="v"><Film size={15} /></i>}{!m.published ? <em>Hidden</em> : !m.gallery && <em>Not in gallery</em>}</button>)}</div>{!list.length && <p className="empty">No files match this search.</p>}
    {at && media[at] && <Edit m={media[at]} close={() => setAt('')} />}</>;
}
function Edit({ m, close }: { m: Media; close: () => void }) {
  const { docs, addMedia, dropMedia, toast, ask } = useAdmin(), [v, set] = useState(m), [busy, setBusy] = useState(false), ref = useDialog(true, close), file = useRef<HTMLInputElement>(null), { add, view } = useUploads();
  useEffect(() => { set(x => ({ ...m, title: x.title, alt: x.alt, credit: x.credit, category: x.category, published: x.published, gallery: x.gallery })); }, [m]);
  const used = Object.keys(SCHEMA).filter(k => JSON.stringify(docs[k]?.draft || {}).includes(`"${m.id}"`)).map(k => SCHEMA[k].label);
  const save = async () => { setBusy(true); try { await api(`/admin/media/${m.id}`, 'PATCH', { title: v.title, alt: v.alt, credit: v.credit, category: v.category, published: v.published, gallery: v.gallery }); addMedia({ ...m, title: v.title, alt: v.alt, credit: v.credit, category: v.category, published: v.published, gallery: v.gallery }); toast('Saved. It is live now.'); close(); } catch (e: any) { toast(e.message, true); setBusy(false); } };
  const T = (k: 'title' | 'alt' | 'credit', l: string, h?: string) => <div className="fld"><label htmlFor={'me-' + k}>{l}</label><input id={'me-' + k} value={v[k]} onChange={e => set({ ...v, [k]: e.target.value })} maxLength={k === 'alt' ? 400 : 200} />{h && <small>{h}</small>}</div>;
  const B = (k: 'published' | 'gallery', l: string, h: string) => <label className="tog"><input type="checkbox" checked={v[k]} onChange={e => set({ ...v, [k]: e.target.checked })} /><i /><span>{l}<small>{h}</small></span></label>;
  return <div className="modal" onMouseDown={e => e.target === e.currentTarget && close()}><div className="picker medit" ref={ref} role="dialog" aria-modal="true" aria-label="Edit file"><header><h2>Edit {m.kind === 'video' ? 'video' : 'photo'}</h2><button className="ic" onClick={close} aria-label="Close"><X size={20} /></button></header>
    <div className="pbody two"><div className="big">{m.kind === 'video' ? <video src={vidUrl(m)} poster={imgUrl(m, 480)} controls playsInline /> : <img src={imgUrl(m)} alt={m.alt} />}{view}<div className="acts"><button className="b line" onClick={() => file.current!.click()}><RefreshCw size={16} />Replace file</button><button className="b line red" onClick={() => ask({ title: `Delete “${m.title}”?`, text: used.length ? `It is used on: ${used.join(', ')}. It will disappear from there too. You can bring it back from Trash for 30 days.` : 'You can bring it back from Trash for 30 days.', yes: 'Delete', bad: true, go: async () => { await api(`/admin/media/${m.id}`, 'DELETE'); dropMedia(m.id); toast('Moved to Trash.'); close(); } })}><Trash2 size={16} />Delete</button></div><input ref={file} type="file" hidden accept={m.kind === 'video' ? 'video/mp4' : 'image/jpeg,image/png,image/webp'} onChange={e => { if (e.target.files![0]) add([e.target.files![0]], m.id); e.target.value = ''; }} /></div>
      <div className="form">{T('title', 'Name')}{T('alt', 'Describe the photo', 'Read aloud to blind visitors and used by Google.')}{T('credit', 'Credit', 'Photographer or 3D artist.')}<div className="fld"><label htmlFor="me-c">Category</label><select id="me-c" value={v.category} onChange={e => set({ ...v, category: e.target.value })}>{CATEGORIES.map(c => <option key={c[0]} value={c[0]}>{c[1]}</option>)}</select></div>{B('published', 'Show on the website', 'When off, it is hidden everywhere.')}{B('gallery', 'Show in the gallery', 'When off, it can still be used on other pages.')}<p className="hint">{used.length ? `Used on: ${used.join(', ')}` : 'Not used on any page yet.'}</p></div></div>
    <footer><button className="b line" onClick={close}>Cancel</button><button className="b" onClick={save} disabled={busy}>Save</button></footer></div></div>;
}
