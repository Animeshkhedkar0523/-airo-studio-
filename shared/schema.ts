// One description of all editable content. The admin forms, the server checks
// and the public site all use it, so a new field only has to be added here.
export type Field = {
  k: string; label: string;
  t: 'text' | 'area' | 'bool' | 'select' | 'media' | 'medias' | 'list' | 'strings' | 'group' | 'color' | 'link' | 'number';
  help?: string; opts?: [string, string][]; fields?: Field[]; fixed?: boolean; kind?: 'image' | 'video'; name?: string; max?: number; needs?: string;
};
const T = (k: string, label: string, help?: string): Field => ({ k, label, t: 'text', help });
const A = (k: string, label: string, help?: string): Field => ({ k, label, t: 'area', help });
const M = (k: string, label: string, kind: 'image' | 'video' = 'image', help?: string): Field => ({ k, label, t: 'media', kind, help });
const G = (k: string, label: string, fields: Field[], help?: string): Field => ({ k, label, t: 'group', fields, help });
const L = (k: string, label: string, name: string, fields: Field[], extra: Partial<Field> = {}): Field => ({ k, label, t: 'list', name, fields, ...extra });
const B = (k: string, label: string, help?: string): Field => ({ k, label, t: 'bool', help });
const U = (k: string, label: string, help?: string): Field => ({ k, label, t: 'link', help });
const S = (k: string, label: string, opts: [string, string][], help?: string): Field => ({ k, label, t: 'select', opts, help });
const STAR = 'Put *stars* around words to make them italic.';

export const CATEGORIES: [string, string][] = [['living', 'Living'], ['bedroom', 'Bedroom'], ['kids', 'Kids'], ['office', 'Office'], ['exterior', 'Exterior'], ['studio', 'Studio']];
export const TYPES: [string, string][] = [['render', '3D render'], ['completed', 'Completed'], ['progress', 'In progress'], ['none', 'Do not show a tag']];
export const ICONS: [string, string][] = [['home', 'House'], ['office', 'Building'], ['kitchen', 'Kitchen'], ['exterior', 'Villa'], ['cube', '3D cube'], ['tools', 'Tools'], ['star', 'Star'], ['compass', 'Compass'], ['wallet', 'Wallet'], ['eye', 'Eye'], ['people', 'People'], ['ruler', 'Ruler']];

const COLORS: [string, string][] = [['bg', 'Page background'], ['surface', 'Second background'], ['elevated', 'Cards'], ['panel', 'Coloured panel'], ['panelText', 'Panel text'], ['text', 'Main text'], ['muted', 'Quiet text'], ['accent', 'Buttons'], ['bronze', 'Numbers and stars'], ['border', 'Lines'], ['ctaBg', 'Call-to-action background'], ['ctaText', 'Call-to-action text']];
const colorFields = COLORS.map(([k, label]): Field => ({ k, label, t: 'color' }));

export const SCHEMA: Record<string, { label: string; fields: Field[] }> = {
  home: { label: 'Home page', fields: [
    L('order', 'Sections: show, hide and reorder', 'label', [T('label', 'Section'), B('show', 'Show on the website')], { fixed: true }),
    G('hero', 'Top of the page', [
      T('word', 'Large word', 'Best with 3 to 6 letters.'), T('sub', 'Small word below it'),
      M('light', 'Photo for the light theme'), M('dark', 'Photo for the dark theme'),
      T('caption', 'Line under the photo'), T('btn', 'Button under the photo'), U('btnLink', 'Button link'),
      A('tagline', 'Line in the coloured panel'), A('text', 'Text in the coloured panel'), T('btn2', 'Panel button'), U('btn2Link', 'Panel button link'),
      M('video', 'Short silent video', 'video'), T('videoCredit', 'Video credit')]),
    G('strip', 'Info strip', [{ k: 'items', label: 'Extra items', t: 'strings', help: 'The Google rating is added on its own.' }]),
    G('approach', 'Our approach', [T('title', 'Heading', STAR), A('text', 'Text'), M('photo1', 'Large photo'), M('photo2', 'Small photo'), T('caption', 'Photo caption'), T('btn', 'Button'), U('btnLink', 'Button link')]),
    G('expertise', 'Our expertise', [T('label', 'Small label'), T('title', 'Heading', STAR)], 'The cards come from the Services screen.'),
    G('projects', 'Projects', [T('label', 'Small label'), T('title', 'Heading', STAR), T('btn', 'Button')], 'Shows the projects marked "Show on home page".'),
    G('process', 'Our process', [T('label', 'Small label'), T('title', 'Heading', STAR), L('steps', 'Steps', 'title', [T('title', 'Title'), A('text', 'Text'), T('tags', 'Tags')])]),
    G('why', 'Why choose us', [T('label', 'Small label'), T('title', 'Heading', STAR), A('text', 'Text'), L('items', 'Reasons', 'title', [S('icon', 'Icon', ICONS), T('title', 'Title'), A('text', 'Text')])]),
    G('build', 'Behind the build', [T('label', 'Small label'), T('title', 'Heading', STAR), A('text', 'Text'), { k: 'photos', label: 'Photos', t: 'medias', kind: 'image' }, M('video', 'Video', 'video'), T('videoCredit', 'Video credit')]),
    G('beforeAfter', 'Before and after', [T('label', 'Small label'), T('title', 'Heading', STAR)], 'Add photo pairs on the Before & after screen.'),
    G('reviews', 'Client reviews', [T('label', 'Small label'), T('title', 'Heading', STAR), T('btn', 'Google button')]),
    G('contact', 'Contact', [T('title', 'Heading', STAR), A('text', 'Text')]),
  ] },
  projects: { label: 'Projects', fields: [
    T('title', 'Page heading'), A('intro', 'Page intro'),
    L('items', 'Projects', 'title', [
      T('title', 'Title'), T('slug', 'Web address name', 'Small letters and dashes. Left empty, it is made from the title.'), S('category', 'Category', CATEGORIES.slice(0, 5)), S('type', 'Tag', TYPES, 'Choose "3D render" if the space has not been built.'),
      B('published', 'Show on the website'), B('featured', 'Show on home page'), M('cover', 'Cover photo'), { k: 'photos', label: 'Photos', t: 'medias', kind: 'image' }, M('video', 'Video', 'video'),
      A('text', 'Description'), T('place', 'Location'), T('area', 'Size'), T('year', 'Year'), T('credit', 'Credit')])] },
  services: { label: 'Services', fields: [
    T('title', 'Page heading'), A('intro', 'Page intro'),
    L('items', 'Services', 'title', [T('title', 'Title'), T('slug', 'Web address name'), S('icon', 'Icon', ICONS), M('photo', 'Photo'), A('short', 'Short text for the card'), A('text', 'Longer text'), { k: 'points', label: 'Points', t: 'strings' }, S('category', 'Projects to show', [['', 'All projects'], ...CATEGORIES.slice(0, 5)])])] },
  beforeafter: { label: 'Before & after', fields: [
    B('on', 'Show this section on the home page', 'It also needs at least one complete pair.'),
    L('pairs', 'Photo pairs', 'title', [T('title', 'Name'), M('before', 'Before photo'), M('after', 'After photo'), T('beforeLabel', 'Before label'), T('afterLabel', 'After label'), A('text', 'Text')])] },
  reviews: { label: 'Reviews', fields: [
    { k: 'rating', label: 'Google rating', t: 'text', help: 'Copy it from your Google listing, for example 4.8' }, T('count', 'Number of Google reviews'),
    L('items', 'Reviews', 'name', [A('text', 'Review, word for word'), T('name', 'Name'), T('when', 'Source and date'), { k: 'stars', label: 'Stars (leave 0 to hide)', t: 'number', max: 5 }])] },
  about: { label: 'About & team', fields: [
    T('label', 'Small label'), T('title', 'Heading', STAR), A('intro', 'Intro'), M('photo', 'Main photo'), M('photo2', 'Second photo'), T('storyTitle', 'Story heading', STAR), A('story', 'Studio story'),
    G('founder', 'Founder', [T('role', 'Role'), T('name', 'Name'), A('bio', 'Bio'), M('photo', 'Photo')], 'Hidden on the website until a name is added.'),
    L('stats', 'Numbers', 'label', [T('value', 'Number'), T('label', 'Label')], { help: 'Hidden until a number is added.' }),
    L('team', 'Team', 'name', [T('name', 'Name'), T('role', 'Role'), M('photo', 'Photo')]),
    { k: 'areas', label: 'Service areas', t: 'strings' }] },
  contact: { label: 'Contact & social', fields: [
    T('name', 'Business name'), T('phone', 'Phone'), T('whatsapp', 'WhatsApp number', 'With country code, numbers only. Left empty, WhatsApp buttons are hidden.'), T('email', 'Email'), A('address', 'Address'), T('area', 'Short location'), T('hours', 'Opening hours'),
    U('mapUrl', 'Google Maps link'), U('mapEmbed', 'Google Maps embed link', 'Must start with https://www.google.com/maps'),
    L('social', 'Social links', 'label', [T('label', 'Name'), U('url', 'Link')]),
    G('form', 'Enquiry form', [T('title', 'Pop-up heading', STAR), A('text', 'Pop-up text'), { k: 'types', label: 'Property types', t: 'strings' }, T('btn', 'Send button'), T('waBtn', 'WhatsApp button'), A('success', 'Message after sending')])] },
  menu: { label: 'Menu & footer', fields: [
    L('nav', 'Menu', 'label', [T('label', 'Name'), U('url', 'Link'), B('show', 'Show')]), T('enquire', 'Enquire button'),
    A('footerText', 'Footer text'), T('copyright', 'Copyright line', 'The year is added on its own.'),
    G('cta', 'Band above the footer', [B('show', 'Show'), T('label', 'Small label'), T('title', 'Heading', STAR), A('text', 'Text'), T('call', 'Call button'), T('wa', 'WhatsApp button')])] },
  pages: { label: 'Other pages', fields: [
    G('gallery', 'Gallery page', [T('label', 'Small label'), T('title', 'Heading'), A('intro', 'Intro')]),
    G('contact', 'Contact page', [T('label', 'Small label'), T('title', 'Heading', STAR), A('intro', 'Intro')]),
    G('missing', 'Page not found', [T('title', 'Heading'), A('text', 'Text'), T('btn', 'Button')])] },
  look: { label: 'Look', fields: [
    M('logoLight', 'Logo for the light theme', 'image', 'A see-through PNG or WebP works best. Without a logo, the name is shown in text.'), M('logoDark', 'Logo for the dark theme'), M('favicon', 'Browser tab icon'),
    T('logoWord', 'Text logo'), T('logoSub', 'Text logo, second line'),
    S('theme', 'Theme for new visitors', [['light', 'Light'], ['dark', 'Dark']]),
    S('preset', 'Colours', [['olive', 'Olive and cream'], ['walnut', 'Airo Walnut'], ['custom', 'My own colours']]),
    G('light', 'My colours: light theme', colorFields, 'Used only when Colours is set to "My own colours".'), G('dark', 'My colours: dark theme', colorFields, 'Used only when Colours is set to "My own colours".')] },
  seo: { label: 'Google & sharing', fields: [
    B('index', 'Let Google show this website', 'Keep this off until the site is approved.'),
    L('pages', 'Pages', 'name', [T('name', 'Page'), T('path', 'Address'), T('title', 'Title'), A('desc', 'Description'), M('image', 'Share photo')], { fixed: true })] },
};
export const DOC_KEYS = Object.keys(SCHEMA);

export const PRESETS: any = {
  olive: {
    light: { bg: '#f3ede2', surface: '#dedccb', elevated: '#faf6ee', panel: '#5a6143', panelText: '#f3ede2', text: '#343825', muted: '#514e43', accent: '#5a6143', bronze: '#7d6845', border: '#c9c4b1', ctaBg: '#343825', ctaText: '#f3ede2' },
    dark: { bg: '#171912', surface: '#202319', elevated: '#282c20', panel: '#3d422e', panelText: '#f3ede2', text: '#f3ede2', muted: '#c5bfaf', accent: '#c4ab84', bronze: '#c4ab84', border: '#3b3f30', ctaBg: '#dedccb', ctaText: '#2a2d1e' } },
  walnut: {
    light: { bg: '#f2ece5', surface: '#e2d8cc', elevated: '#faf6f1', panel: '#5a3a2e', panelText: '#f6ede4', text: '#2e211b', muted: '#5b4b42', accent: '#5a3a2e', bronze: '#8a5533', border: '#cfc1b2', ctaBg: '#2e211b', ctaText: '#f2ece5' },
    dark: { bg: '#161311', surface: '#201b18', elevated: '#2a2320', panel: '#4a3026', panelText: '#f6ede4', text: '#f4ece4', muted: '#c9bbae', accent: '#d09a72', bronze: '#d09a72', border: '#40352f', ctaBg: '#e2d8cc', ctaText: '#2e211b' } },
};
const VAR: any = { elevated: 'elevated', panelText: 'panel-text', ctaBg: 'cta-bg', ctaText: 'cta-text' };
const HEX = /^#[0-9a-f]{6}$/i;
export function palette(look: any, mode: 'light' | 'dark') {
  const base = PRESETS[look?.preset] || PRESETS.olive;
  const own = look?.preset === 'custom' ? look[mode] || {} : {};
  return Object.fromEntries(Object.entries(base[mode]).map(([k, v]) => [k, HEX.test(own[k]) ? own[k] : v])) as Record<string, string>;
}
const lum = (h: string) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export function lookCss(look: any) {
  const block = (m: 'light' | 'dark') => { const p = palette(look, m); return Object.entries(p).map(([k, v]) => `--${VAR[k] || k}:${v}`).join(';') + `;--on-accent:${contrast(p.accent, '#ffffff') > contrast(p.accent, '#171912') ? '#ffffff' : '#171912'};color-scheme:${m}`; };
  return `:root{${block('light')}}[data-theme="dark"]{${block('dark')}}`;
}

export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
export const safeLink = (s: string) => /^(https:\/\/|tel:|mailto:|\/(?!\/)|#)/i.test(s) ? s : '';

// Keeps only known fields, with the right type and a sensible length.
export function clean(fields: Field[], v: any): any {
  const o: any = {}; v = v && typeof v === 'object' ? v : {};
  for (const f of fields) {
    const x = v[f.k]; const str = (n: number) => typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, n) : '';
    if (f.t === 'text') o[f.k] = str(300);
    else if (f.t === 'area') o[f.k] = str(5000);
    else if (f.t === 'bool') o[f.k] = !!x;
    else if (f.t === 'number') o[f.k] = Math.max(0, Math.min(f.max ?? 1e6, Number(x) || 0));
    else if (f.t === 'select') o[f.k] = f.opts!.some(p => p[0] === x) ? x : f.opts![0][0];
    else if (f.t === 'link') o[f.k] = safeLink(str(1000).trim());
    else if (f.t === 'color') o[f.k] = HEX.test(x) ? x : '';
    else if (f.t === 'media') o[f.k] = /^[\w-]{1,90}$/.test(x) ? x : '';
    else if (f.t === 'medias') o[f.k] = Array.isArray(x) ? x.filter(i => /^[\w-]{1,90}$/.test(i)).slice(0, 80) : [];
    else if (f.t === 'strings') o[f.k] = Array.isArray(x) ? x.filter(i => typeof i === 'string').map(i => i.slice(0, 300)).slice(0, 60) : [];
    else if (f.t === 'group') o[f.k] = clean(f.fields!, x);
    else if (f.t === 'list') o[f.k] = Array.isArray(x) ? x.slice(0, 300).map(i => ({ id: /^[\w-]{1,60}$/.test(i?.id) ? i.id : newId(), ...clean(f.fields!, i) })) : [];
  }
  return o;
}
export function cleanDoc(key: string, v: any) {
  const d = clean(SCHEMA[key].fields, v);
  if (key === 'projects' || key === 'services') {
    const seen = new Set<string>();
    for (const i of d.items) { let s = slugify(i.slug || i.title) || i.id, n = 2; const b = s; while (seen.has(s)) s = `${b}-${n++}`; seen.add(s); i.slug = s; }
  }
  if (key === 'contact' && !/^https:\/\/www\.google\.com\/maps/.test(d.mapEmbed)) d.mapEmbed = '';
  return d;
}
