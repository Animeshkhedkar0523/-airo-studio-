import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react';
export type Media = { id: string; kind: 'image' | 'video'; title: string; alt: string; credit: string; category: string; w: number; h: number; sizes: number[]; seed: boolean; ver: number; published: boolean; gallery: boolean; at: number };
export type Site = { docs: any; media: Record<string, Media>; preview: boolean; enquire: (type?: string) => void; theme: string; setTheme: (t: string) => void };
export const SiteCtx = createContext<Site>(null as any);
export const useSite = () => useContext(SiteCtx);
export const imgUrl = (m: Media, w = 960) => { const s = m.sizes.find(x => x >= w) || m.sizes[m.sizes.length - 1]; return m.seed ? `/seed/${m.id}-${s}.webp` : `/media/${m.id}/${m.ver}/${s}`; };
export const vidUrl = (m: Media) => m.seed ? `/seed/${m.id}.mp4` : `/media/${m.id}/${m.ver}/video`;
export const srcSet = (m: Media) => m.sizes.map(s => `${imgUrl(m, s)} ${s}w`).join(', ');

export function Pic({ id, sizes = '100vw', ratio, eager, className = '', alt, style }: { id?: string; sizes?: string; ratio?: string; eager?: boolean; className?: string; alt?: string; style?: CSSProperties }) {
  const m = useSite().media[id || '']; if (!m) return null;
  return <span className={`pic ${className}`} style={{ aspectRatio: ratio || `${m.w}/${m.h}`, ...style }}><img src={imgUrl(m)} srcSet={srcSet(m)} sizes={sizes} width={m.w} height={m.h} alt={alt ?? m.alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" /></span>;
}
/** "Our *approach*" becomes "Our" followed by an italic "approach". */
export const Star = ({ t }: { t: string }) => <>{(t || '').split(/(\*[^*]+\*)/).map((p, i) => /^\*.+\*$/.test(p) ? <em key={i}>{p.slice(1, -1)}</em> : p)}</>;
export const paras = (t: string) => (t || '').split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>);

export function Reveal({ children, className = '', as: Tag = 'div', id }: { children: ReactNode; className?: string; as?: any; id?: string }) {
  const r = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = r.current!; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < innerHeight * .92) return;
    el.classList.add('wait');
    const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { el.classList.remove('wait'); o.disconnect(); } }, { rootMargin: '0px 0px -8% 0px' });
    o.observe(el); return () => o.disconnect();
  }, []);
  return <Tag ref={r} id={id} className={`reveal ${className}`}>{children}</Tag>;
}
/** Dialog behaviour: focus stays inside, Escape closes, the page behind does not scroll. */
export function useDialog(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null), cb = useRef(close); cb.current = close;
  useEffect(() => {
    if (!open) return; const before = document.activeElement as HTMLElement, el = ref.current!;
    const all = () => [...el.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([tabindex="-1"]),select,textarea,video,[tabindex="0"]')].filter(x => x.offsetParent !== null);
    (el.querySelector<HTMLElement>('[data-first]') || all()[0])?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); cb.current(); }
      if (e.key === 'Tab') { const a = all(); if (!a.length) return; const f = a[0], l = a[a.length - 1]; if (!el.contains(document.activeElement)) { e.preventDefault(); f.focus(); } else if (e.shiftKey && document.activeElement === f) { e.preventDefault(); l.focus(); } else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); } }
    };
    document.addEventListener('keydown', k); const was = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = was; before?.focus?.(); };
  }, [open]);
  return ref;
}
export const label = (opts: [string, string][], v: string) => opts.find(o => o[0] === v)?.[1] || '';
export function useLoad<T>(fn: () => Promise<T>, deps: any[]): [T | null, () => void, string] {
  const [v, set] = useState<T | null>(null), [n, bump] = useState(0), [err, setErr] = useState('');
  useEffect(() => { let on = true; setErr(''); fn().then(x => on && set(x), e => on && setErr(e.message)); return () => { on = false; }; }, [...deps, n]);
  return [v, () => bump(x => x + 1), err];
}
