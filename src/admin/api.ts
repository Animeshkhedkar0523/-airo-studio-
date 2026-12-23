export const hexOf = (b: ArrayBuffer) => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
/** The password never leaves this browser. It is stretched first, and only the result is sent. */
export async function stretch(email: string, password: string) {
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return hexOf(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('airo-studio:v1:' + email.trim().toLowerCase()), iterations: 600000 }, k, 256));
}
export async function api<T = any>(path: string, method = 'GET', body?: any): Promise<T> {
  let r: Response;
  try { r = await fetch('/api' + path, { method, headers: body !== undefined ? { 'content-type': 'application/json' } : undefined, body: body !== undefined ? JSON.stringify(body) : undefined }); }
  catch { throw new Error('No connection. Check the internet and try again.'); }
  const j: any = await r.json().catch(() => ({}));
  if (r.status === 401 && !['/login', '/admin/me'].includes(path)) window.dispatchEvent(new Event('signed-out'));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong. Please try again.'), { status: r.status });
  return j;
}
const PART = 768 * 1024;
const toBlob = (c: HTMLCanvasElement, type: string) => new Promise<Blob>((r, j) => c.toBlob(b => b ? r(b) : j(new Error('This photo could not be read.')), type, .82));
async function shrink(src: CanvasImageSource, w: number, h: number, widths: number[], alpha: boolean) {
  const out: { name: string; blob: Blob }[] = [];
  for (const t of [...new Set(widths.map(x => Math.min(x, w)))]) {
    const c = document.createElement('canvas'); c.width = t; c.height = Math.max(1, Math.round(h * t / w)); const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height);
    let b = await toBlob(c, 'image/webp'); if (b.type !== 'image/webp') b = await toBlob(c, alpha ? 'image/png' : 'image/jpeg'); // some browsers cannot make WebP
    out.push({ name: String(t), blob: b });
  }
  return out;
}
async function frame(file: File) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(file);
  try {
    await new Promise<void>((r, j) => { v.onloadeddata = () => r(); v.onerror = () => j(new Error('This video could not be opened. Please use an MP4 file.')); setTimeout(() => j(new Error('This video took too long to open.')), 20000); });
    await new Promise<void>(r => { v.onseeked = () => r(); v.currentTime = Math.min(1, (v.duration || 3) / 3); setTimeout(r, 4000); });
    return { w: v.videoWidth, h: v.videoHeight, files: await shrink(v, v.videoWidth, v.videoHeight, [480, 960], false) };
  } finally { URL.revokeObjectURL(v.src); }
}
export async function upload(file: File, progress: (p: number) => void, replaces?: string) {
  const video = file.type === 'video/mp4' || /\.mp4$/i.test(file.name);
  if (!video && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Only JPG, PNG, WebP and MP4 files can be added.');
  if (file.size > (video ? 40 : 15) * 1048576) throw new Error(video ? 'Videos can be up to 40 MB.' : 'Photos can be up to 15 MB.');
  let w: number, h: number, files: { name: string; blob: Blob }[];
  if (video) { ({ w, h, files } = await frame(file)); if (!w) throw new Error('This video could not be opened.'); }
  else { const b = await createImageBitmap(file).catch(() => { throw new Error('This photo could not be opened.'); }); w = b.width; h = b.height; files = await shrink(b, w, h, [480, 960, 1920], file.type !== 'image/jpeg'); b.close(); }
  const dim = { w, h, sizes: files.map(f => +f.name) }, all = video ? [...files, { name: 'video', blob: file as Blob }] : files, total = all.reduce((a, f) => a + f.blob.size, 0); let sent = 0;
  const title = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 150);
  const m = await api('/admin/media', 'POST', { ...dim, kind: video ? 'video' : 'image', title, replaces });
  for (const f of all) for (let n = 0; n * PART < f.blob.size; n++) {
    const part = f.blob.slice(n * PART, (n + 1) * PART); let tries = 0;
    for (;;) { try { const r = await fetch(`/api/admin/media/${m.id}/${m.ver}/${f.name}/${n}?size=${f.blob.size}`, { method: 'PUT', body: part }); if (!r.ok) { const j: any = await r.json().catch(() => ({})); throw Object.assign(new Error(j.error || 'The upload failed.'), { stop: r.status < 500 }); } break; } catch (e: any) { if (e.stop || ++tries > 3) throw e; await new Promise(r => setTimeout(r, 800 * tries)); } }
    sent += part.size; progress(sent / total);
  }
  return api(`/admin/media/${m.id}/${m.ver}/done`, 'POST', dim);
}
