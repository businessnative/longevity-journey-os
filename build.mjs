// node build.mjs → dist/alkalmazas.html, dist/klinika.html
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const strip = (html, name) => html.replace(new RegExp(`\\s*<!-- ${name}_START -->[\\s\\S]*?<!-- ${name}_END -->`, 'g'), '');
const clear = (html) => html.replace(/\s*<!-- (?:MEMBER|CLINIC)_(?:NAV|SCREENS|ASSISTANT)_(?:START|END) -->/g, '');
const swap = (html, from, to) => {
  if (!html.includes(from)) throw new Error('build.mjs: hiányzó rész a demo.html-ben: ' + from);
  return html.replace(from, () => to);
};
const APP = '<script src="/assets/app.js" defer></script>';
const source = swap(readFileSync('demo.html', 'utf8'), APP, '<script src="/assets/demo-runtime.js" defer></script>' + APP);

const member = clear(strip(strip(source, 'CLINIC_NAV'), 'CLINIC_SCREENS'));
let clinic = clear(strip(strip(strip(source, 'MEMBER_NAV'), 'MEMBER_SCREENS'), 'MEMBER_ASSISTANT'));
for (const [from, to] of [
  ['<title>Longevity Journey OS — ügyfélalkalmazás</title>', '<title>Longevity Journey OS — klinikai vezérlőpult</title>'],
  ['data-portal="member" data-home-screen="member-home"', 'data-portal="clinic" data-home-screen="clinic-home"'],
  ['class="sidebar-group clinic-nav" hidden', 'class="sidebar-group clinic-nav"'],
  ['class="page screen" data-screen="clinic-home"', 'class="page screen active" data-screen="clinic-home"'],
  [APP, APP + '<script src="/assets/clinic.js" defer></script>'],
]) clinic = swap(clinic, from, to);
clinic = clinic.replace('Longevity Journey OS · ügyfélalkalmazás', 'Longevity Journey OS · klinikai munkatér')
  .replace('<strong>Adatkezelés</strong><span>Mintaadatok</span>', '<strong>Klinikai hozzáférés</strong><span>Szakmai munkatér · mintaadatok</span>');

mkdirSync('dist/assets', { recursive: true });
writeFileSync('dist/alkalmazas.html', member);
writeFileSync('dist/index.html', member);
writeFileSync('dist/klinika.html', clinic);
for (const f of ['styles.css', 'app.js', 'clinic.js', 'demo-runtime.js']) copyFileSync(f, 'dist/assets/' + f);
console.log('Kész: dist/alkalmazas.html, dist/klinika.html');
