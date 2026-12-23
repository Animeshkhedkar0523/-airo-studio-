import { useId, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Copy, Film, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { clean, newId, type Field } from '../../shared/schema';
import { imgUrl, type Media } from '../lib';
import { api } from './api';
import { useAdmin } from './Admin';
import { MediaPicker } from './Media';

type P = { f: Field; v: any; set: (v: any) => void; doc: string; path: string };
export const Thumb = ({ m }: { m?: Media }) => m ? <img src={imgUrl(m, 480)} alt={m.alt || m.title} loading="lazy" /> : <span className="none">None</span>;
const Help = ({ id, t }: { id: string; t?: string }) => t ? <small id={id}>{t}</small> : null;

export function FieldView({ f, v, set, doc, path }: P) {
  const id = useId(), h = f.help ? id + 'h' : undefined, at = path ? `${path}.${f.k}` : f.k;
  if (f.t === 'group') return <Fold title={f.label} help={f.help}><Form fields={f.fields!} v={v || {}} set={set} doc={doc} path={at} /></Fold>;
  if (f.t === 'list') return <ListField f={f} v={v || []} set={set} doc={doc} path={at} />;
  if (f.t === 'bool') return <label className="tog"><input type="checkbox" checked={!!v} onChange={e => set(e.target.checked)} aria-describedby={h} /><i aria-hidden="true" /><span>{f.label}<Help id={id + 'h'} t={f.help} /></span></label>;
  if (f.t === 'media' || f.t === 'medias') return <MediaField f={f} v={v} set={set} />;
  if (f.t === 'strings') return <fieldset className="fld"><legend>{f.label}</legend><Help id={id + 'h'} t={f.help} />{(v || []).map((s: string, i: number) => <div className="line" key={i}><input value={s} aria-label={`${f.label} ${i + 1}`} onChange={e => set(v.map((x: string, k: number) => k === i ? e.target.value : x))} /><Btns i={i} n={v.length} move={(a, b) => set(swap(v, a, b))} /><button type="button" className="ic" onClick={() => set(v.filter((_: any, k: number) => k !== i))} aria-label={`Remove ${s || 'empty line'}`}><X size={17} /></button></div>)}<button type="button" className="add" onClick={() => set([...(v || []), ''])}><Plus size={16} />Add</button></fieldset>;
  const p = { id, 'aria-describedby': h, value: v ?? '', onChange: (e: any) => set(e.target.value) };
  return <div className={`fld ${f.t}`}><label htmlFor={id}>{f.label}</label>
    {f.t === 'area' ? <textarea rows={Math.min(9, Math.max(3, Math.ceil((v || '').length / 80) + 1))} {...p} /> : f.t === 'select' ? <select {...p}>{f.opts!.map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select>
      : f.t === 'color' ? <span className="col"><input type="color" {...p} value={v || '#888888'} /><code>{v || 'Not set'}</code></span> : f.t === 'number' ? <input type="number" min={0} max={f.max} {...p} onChange={e => set(+e.target.value)} /> : <input type="text" {...p} />}
    <Help id={id + 'h'} t={f.help} /></div>;
}
export function Form({ fields, v, set, doc, path = '', skip = [] }: { fields: Field[]; v: any; set: (v: any) => void; doc: string; path?: string; skip?: string[] }) {
  return <div className="form">{fields.filter(f => !skip.includes(f.k)).map(f => <FieldView key={f.k} f={f} v={v[f.k]} set={x => set({ ...v, [f.k]: x })} doc={doc} path={path} />)}</div>;
}
export function Fold({ title, help, children, open = false }: { title: string; help?: string; children: ReactNode; open?: boolean }) {
  const [o, set] = useState(open), id = useId();
  return <section className="fold"><h2><button type="button" onClick={() => set(!o)} aria-expanded={o} aria-controls={id}>{title}<ChevronDown size={19} className={o ? 'up' : ''} /></button></h2>{o && <div id={id}>{help && <p className="hint">{help}</p>}{children}</div>}</section>;
}
const swap = (a: any[], i: number, j: number) => { const c = [...a]; [c[i], c[j]] = [c[j], c[i]]; return c; };
const Btns = ({ i, n, move, name = 'item' }: { i: number; n: number; move: (a: number, b: number) => void; name?: string }) => <><button type="button" className="ic" disabled={!i} onClick={() => move(i, i - 1)} aria-label={`Move ${name} up`}><ArrowUp size={17} /></button><button type="button" className="ic" disabled={i === n - 1} onClick={() => move(i, i + 1)} aria-label={`Move ${name} down`}><ArrowDown size={17} /></button></>;

function ListField({ f, v, set, doc, path }: P) {
  const { media, ask, toast } = useAdmin(), [open, setOpen] = useState(''), one = f.label.toLowerCase().replace(/ies$/, 'y').replace(/s$/, ''), fields = f.fields!, pic = fields.find(x => x.t === 'media' && x.kind === 'image')?.k;
  const nameOf = (x: any) => x[f.name!] || x.label || (x.text || '').slice(0, 60) || 'Untitled';
  const del = (x: any) => ask({ title: `Delete “${nameOf(x)}”?`, text: 'You can bring it back from Trash for 30 days.', yes: 'Delete', bad: true, go: async () => { await api('/admin/trash', 'POST', { key: doc, path, label: nameOf(x), item: x }); set(v.filter((y: any) => y.id !== x.id)); toast('Moved to Trash. Publish to remove it from the website.'); } });
  return <section className="list"><h2>{f.label}{!f.fixed && <span>{v.length}</span>}</h2>{f.help && <p className="hint">{f.help}</p>}
    <ul>{v.map((x: any, i: number) => {
      const o = open === x.id, onOff = f.fixed && fields.find(z => z.t === 'bool');
      return <li key={x.id} className={o ? 'open' : ''}><div className="row">{pic && <Thumb m={media[x[pic]]} />}
        {onOff ? <span className="nm">{nameOf(x)}</span> : <button type="button" className="nm" onClick={() => setOpen(o ? '' : x.id)} aria-expanded={o}>{nameOf(x)}{'published' in x && !x.published && <em>Draft</em>}{x.featured && <em>Home page</em>}</button>}
        {onOff && <label className="tog small"><input type="checkbox" checked={!!x[onOff.k]} onChange={e => set(v.map((y: any) => y.id === x.id ? { ...y, [onOff.k]: e.target.checked } : y))} aria-label={`Show ${nameOf(x)}`} /><i aria-hidden="true" /></label>}
        {(!f.fixed || onOff) && <Btns i={i} n={v.length} name={nameOf(x)} move={(a, b) => set(swap(v, a, b))} />}
        {!f.fixed && <><button type="button" className="ic hide" onClick={() => { const c = { ...structuredClone(x), id: newId(), slug: '', ...(f.name && x[f.name] ? { [f.name]: x[f.name] + ' copy' } : {}), ...('published' in x ? { published: false } : {}) }; set([...v.slice(0, i + 1), c, ...v.slice(i + 1)]); }} aria-label={`Duplicate ${nameOf(x)}`}><Copy size={16} /></button><button type="button" className="ic" onClick={() => del(x)} aria-label={`Delete ${nameOf(x)}`}><Trash2 size={16} /></button></>}
        {!onOff && <button type="button" className="ic" onClick={() => setOpen(o ? '' : x.id)} aria-label={`${o ? 'Close' : 'Edit'} ${nameOf(x)}`}><ChevronDown size={18} className={o ? 'up' : ''} /></button>}</div>
        {o && <Form fields={fields} v={x} skip={f.fixed ? ['name', 'path'] : []} set={n => set(v.map((y: any) => y.id === x.id ? n : y))} doc={doc} path={path} />}</li>;
    })}</ul>
    {!f.fixed && <button type="button" className="add" onClick={() => { const n = { id: newId(), ...clean(fields, {}) }; if ('published' in n) n.published = true; if ('show' in n) n.show = true; set([...v, n]); setOpen(n.id); }}><Plus size={16} />Add {one}</button>}</section>;
}
function MediaField({ f, v, set }: { f: Field; v: any; set: (v: any) => void }) {
  const { media } = useAdmin(), [pick, setPick] = useState(false), many = f.t === 'medias', ids: string[] = many ? v || [] : v ? [v] : [], video = f.kind === 'video';
  return <fieldset className="fld med"><legend>{f.label}</legend>{f.help && <small>{f.help}</small>}
    <div className="thumbs">{ids.map((x, i) => <div key={x} className="th">{media[x] ? <Thumb m={media[x]} /> : <span className="none">File deleted</span>}{media[x] && !media[x].published && <em>Hidden file</em>}<div>{many && <><button type="button" className="ic" disabled={!i} onClick={() => set(swap(ids, i, i - 1))} aria-label="Move earlier"><ArrowUp size={15} style={{ rotate: '-90deg' }} /></button><button type="button" className="ic" disabled={i === ids.length - 1} onClick={() => set(swap(ids, i, i + 1))} aria-label="Move later"><ArrowDown size={15} style={{ rotate: '-90deg' }} /></button></>}<button type="button" className="ic" onClick={() => set(many ? ids.filter(y => y !== x) : '')} aria-label="Remove from here"><X size={15} /></button></div></div>)}
      <button type="button" className="pickb" onClick={() => setPick(true)}>{video ? <Film size={20} /> : <ImagePlus size={20} />}{many ? 'Add photos' : ids.length ? 'Change' : video ? 'Choose video' : 'Choose photo'}</button></div>
    {pick && <MediaPicker kind={f.kind || 'image'} many={many} chosen={ids} close={() => setPick(false)} done={x => { set(many ? [...ids, ...x.filter(y => !ids.includes(y))] : x[0] || ''); setPick(false); }} />}</fieldset>;
}
