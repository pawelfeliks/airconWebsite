// Buduje strony HTML z plików w tresc/. Bez zależności: node scripts/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const json = p => JSON.parse(readFileSync(resolve(ROOT, p), 'utf8'));
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const zapisz = (p, t) => { const f = join(ROOT, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, t); };

const F = json('tresc/firma.json');
const FOTO = json('tresc/zdjecia.json');
const J = ['pl', 'en', 'de'].map(l => json(`tresc/${l}.json`));

const rok = new Date().getFullYear();

const img = ([nr, alt], sizes, extra = 'loading="lazy"') => {
  const [w, h] = ({ 10: [960, 1148], 13: [960, 444], 18: [960, 878] })[nr] ?? [960, 720];
  return `<img src="/images/foto/${nr}-960.webp" srcset="/images/foto/${nr}-480.webp 480w, /images/foto/${nr}-960.webp 960w, /images/foto/${nr}-1600.webp 1600w" sizes="${sizes}" width="${w}" height="${h}" alt="${e(alt)}" decoding="async" ${extra}>`;
};

const schema = {
  '@context': 'https://schema.org', '@type': 'HVACBusiness', '@id': `${F.domena}/#firma`,
  name: F.marka, legalName: F.nazwa, url: `${F.domena}/`, image: `${F.domena}/images/og.jpg`,
  telephone: F.telefon, email: F.email,
  address: { '@type': 'PostalAddress', addressLocality: F.miasto, addressCountry: 'PL' },
  areaServed: { '@type': 'City', name: F.miasto },
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: F.godziny.pnPt[0], closes: F.godziny.pnPt[1] },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: F.godziny.sob[0], closes: F.godziny.sob[1] }
  ],
  sameAs: [F.facebook, F.google, F.fixly]
};

const glowa = ({ lang, locale, tytul, opis, sciezka, jezyki, indeks = true, extra = '' }) => `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(tytul)}</title>
<meta name="description" content="${e(opis)}">
${indeks ? `<link rel="canonical" href="${F.domena}${sciezka}">` : '<meta name="robots" content="noindex">'}
${jezyki ? J.map(j => `<link rel="alternate" hreflang="${j.lang}" href="${F.domena}${j.sciezka}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${F.domena}/">` : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${e(F.marka)}">
<meta property="og:locale" content="${locale}">
<meta property="og:title" content="${e(tytul)}">
<meta property="og:description" content="${e(opis)}">
<meta property="og:url" content="${F.domena}${sciezka}">
<meta property="og:image" content="${F.domena}/images/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#173a78">
<link rel="icon" href="/images/ikona.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/images/ikona-180.png">
<link rel="preload" href="/fonts/archivo-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/styl.css">
${extra}</head>`;

const naglowek = (j, dom = '') => `<header class="pasek">
<div class="srodek">
<a class="logo" href="${j.sciezka}"><img src="/images/ikona.svg" width="34" height="34" alt="">${e(F.marka)}</a>
<nav class="menu" aria-label="Menu">${Object.entries(j.menu).map(([k, v]) => `<a href="${dom}#${k}">${e(v)}</a>`).join('')}</nav>
<div class="jezyki">${J.map(x => `<a href="${x.sciezka}" lang="${x.lang}" hreflang="${x.lang}"${x.lang === j.lang ? ' aria-current="true"' : ''}>${x.lang.toUpperCase()}</a>`).join('')}</div>
<a class="tel" href="tel:${F.telefon}">${F.telefonNapis}</a>
</div>
</header>`;

const stopka = `<footer class="stopka"><div class="srodek">
<p>© ${rok} ${e(F.nazwa)}, ${e(F.miasto)}</p>
<p><a href="/gallery.html">Galeria</a> <a href="/polityka-prywatnosci.html">Polityka prywatności</a> <a href="${F.facebook}" rel="noopener">Facebook</a></p>
</div></footer>`;

const formularz = j => `<form id="formularz" action="${F.kluczFormularza ? 'https://api.web3forms.com/submit' : `mailto:${F.email}`}" method="post"${F.kluczFormularza ? '' : ' enctype="text/plain"'} data-email="${F.email}" data-temat="${e(j.form.temat)}" data-wysylam="${e(j.form.wysylam)}" data-ok="${e(j.form.ok)}" data-blad="${e(j.form.blad)}" data-poczta="${e(j.form.poczta)}">
${F.kluczFormularza ? `<input type="hidden" name="access_key" value="${e(F.kluczFormularza)}"><input type="hidden" name="subject" value="${e(j.form.temat)}"><input type="checkbox" name="botcheck" class="pulapka" tabindex="-1" autocomplete="off" aria-hidden="true">` : ''}
<div class="para"><label>${e(j.form.imie)}<input name="name" autocomplete="name" required></label>
<label>${e(j.form.telefon)}<input name="phone" type="tel" autocomplete="tel" inputmode="tel" required></label></div>
<label>${e(j.form.email)}<input name="email" type="email" autocomplete="email"></label>
<label>${e(j.form.wiadomosc)}<textarea name="message" rows="5" required></textarea></label>
<button class="guzik">${e(j.form.wyslij)}</button>
<p class="drobne">${e(j.form.info)} <a href="/polityka-prywatnosci.html">${e(j.form.polityka)}</a></p>
<p class="stan" role="status"></p>
</form>`;

const strona = j => `${glowa({ ...j, jezyki: true, extra: `<link rel="preload" as="image" href="/images/foto/06-960.webp" imagesrcset="/images/foto/06-480.webp 480w, /images/foto/06-960.webp 960w, /images/foto/06-1600.webp 1600w" imagesizes="(min-width: 900px) 50vw, 100vw">
<script type="application/ld+json">${JSON.stringify({ ...schema, description: j.opis }).replace(/</g, '\\u003c')}</script>
<script src="/js/strona.js" defer></script>
` })}
<body>
<a class="przeskocz" href="#tresc">${e(j.przejdz)}</a>
${naglowek(j)}
<main id="tresc">
<section class="hero">
<div class="hero-tekst"><h1>${e(j.h1)}</h1><p>${e(j.lead)}</p>
<a class="numer" href="tel:${F.telefon}"><span>${e(j.zadzwon)}</span>${F.telefonNapis}</a>
<a class="hero-link" href="#kontakt">${e(j.hero2)}</a>
<p class="certyfikaty">${e(j.certyfikaty)}</p></div>
<div class="hero-foto">${img(FOTO[0], '(min-width: 900px) 50vw, 100vw', 'fetchpriority="high"')}</div>
</section>
<svg class="weze" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30C240 95 420 0 720 34s480 50 720-8"/><path d="M0 58C260 10 470 92 760 56s440-40 680 10"/></svg>
<section id="uslugi"><div class="srodek dwie"><h2>${e(j.uslugiH)}</h2>
<dl class="uslugi">${j.uslugi.map(([a, b]) => `<div><dt>${e(a)}</dt><dd>${e(b)}</dd></div>`).join('')}</dl></div></section>
<section id="realizacje" class="realizacje"><div class="srodek">
<div class="wstep"><h2>${e(j.realizacjeH)}</h2><p>${e(j.realizacjeP)}</p></div>
<div class="mozaika">${FOTO.slice(1, 6).map(f => img(f, '(min-width: 900px) 40vw, 100vw')).join('')}</div>
<div class="fb"><a class="guzik jasny" href="/gallery.html">${e(j.wszystkie)}</a>
<a class="guzik jasny" href="${F.facebook}" rel="noopener">${e(j.fb)}</a>
<button type="button" class="link" data-fb="https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(F.facebook)}&amp;tabs=timeline&amp;width=500&amp;height=600&amp;small_header=true&amp;adapt_container_width=true">${e(j.fbWpisy)}</button></div>
</div></section>
${j.kroki ? `<section id="kroki"><div class="srodek dwie"><h2>${e(j.krokiH)}</h2><ol class="kroki">${j.kroki.map(([a, b]) => `<li><h3>${e(a)}</h3><p>${e(b)}</p></li>`).join('')}</ol></div></section>` : ''}
${j.pytania ? `<section id="pytania"><div class="srodek dwie"><h2>${e(j.pytaniaH)}</h2><div>${j.pytania.map(([a, b]) => `<details><summary>${e(a)}</summary><p>${e(b)}</p></details>`).join('')}</div></div></section>` : ''}
<section id="kontakt" class="kontakt"><div class="srodek dwie">
<div><h2>${e(j.kontaktH)}</h2><p>${e(j.kontaktP)}</p>
<p class="dane"><a href="tel:${F.telefon}">${F.telefonNapis}</a><a href="mailto:${F.email}">${F.email}</a></p>
<h3>${e(j.godzinyH)}</h3>
<table><tr><th scope="row">${e(j.pnPt)}</th><td>${F.godziny.pnPt.map(g => g.replace(/^0/, '')).join('–')}</td></tr><tr><th scope="row">${e(j.sob)}</th><td>${F.godziny.sob.map(g => g.replace(/^0/, '')).join('–')}</td></tr><tr><th scope="row">${e(j.nd)}</th><td>${e(j.zamkniete)}</td></tr></table>
<h3>${e(j.obszarH)}</h3><p>${e(j.obszar)}</p>
<h3>${e(j.profileH)}</h3><p class="profile"><a href="${F.google}" rel="noopener">Google</a><a href="${F.facebook}" rel="noopener">Facebook</a><a href="${F.olx}" rel="noopener">OLX</a><a href="${F.fixly}" rel="noopener">Fixly</a></p></div>
${formularz(j)}
</div></section>
</main>
${stopka}
<nav class="dol" aria-label="${e(j.menu.kontakt)}"><a href="tel:${F.telefon}">${e(j.zadzwon)}</a><a href="#kontakt">${e(j.napisz)}</a></nav>
</body>
</html>
`;

const pl = J[0];
const prosta = (sciezka, tytul, opis, tresc, o = {}) => `${glowa({ lang: 'pl', locale: 'pl_PL', tytul, opis, sciezka, extra: o.js ? '<script src="/js/strona.js" defer></script>\n' : '', indeks: o.indeks })}
<body>
<a class="przeskocz" href="#tresc">${e(pl.przejdz)}</a>
${naglowek(pl, '/')}
<main id="tresc" class="podstrona srodek">
${tresc}
</main>
${stopka}
</body>
</html>
`;

for (const j of J) zapisz(j.sciezka.slice(1) + 'index.html', strona(j));

zapisz('gallery.html', prosta('/gallery.html', 'Realizacje: montaż klimatyzacji w Częstochowie | Klimaczest', 'Zdjęcia z montaży klimatyzacji: mieszkania, biura i większe budynki. Zobacz, jak prowadzimy przewody i ustawiamy jednostki.',
  `<h1>Realizacje</h1><p>Zdjęcia z naszych montaży. Kliknij, żeby powiększyć.</p>
<div class="galeria">${FOTO.map(f => `<a href="/images/foto/${f[0]}-1600.webp">${img(f, '(min-width: 900px) 30vw, 50vw')}</a>`).join('\n')}</div>
<p class="po-galerii"><a class="guzik" href="/#kontakt">Umów się z nami</a></p>
<dialog id="podglad" aria-label="Powiększone zdjęcie"><img alt=""><p></p><button type="button" data-krok="-1">Poprzednie</button><button type="button" data-krok="1">Następne</button><button type="button" data-zamknij>Zamknij</button></dialog>`, { js: true }));

zapisz('polityka-prywatnosci.html', prosta('/polityka-prywatnosci.html', 'Polityka prywatności | Klimaczest', 'Jak przetwarzamy dane osób, które się z nami kontaktują.',
  `<div class="tekst"><h1>Polityka prywatności</h1>
<h2>Kto odpowiada za dane</h2><p>Administratorem danych jest ${e(F.nazwa)}, ${e(F.miasto)}. Kontakt: <a href="mailto:${F.email}">${F.email}</a>, <a href="tel:${F.telefon}">${F.telefonNapis}</a>.</p>
<h2>Jakie dane i po co</h2><p>Jeśli do nas piszesz lub dzwonisz, korzystamy z podanych danych (imię, telefon, e-mail, treść wiadomości), żeby odpowiedzieć, przygotować wycenę i umówić termin. Podstawą są działania podejmowane na Twoją prośbę przed zawarciem umowy oraz nasz uzasadniony interes, czyli obsługa zapytań (art. 6 ust. 1 lit. b i f RODO).</p>
<h2>Komu je przekazujemy</h2><p>Dostawcom poczty i hostingu${F.kluczFormularza ? ' oraz firmie Web3Forms, która obsługuje formularz' : ''}. Nie sprzedajemy danych.</p>
<h2>Jak długo je trzymamy</h2><p>Tak długo, jak trwa obsługa zapytania lub zlecenia, a potem przez okres wymagany przepisami albo potrzebny do obrony przed roszczeniami.</p>
<h2>Twoje prawa</h2><p>Możesz poprosić o dostęp do danych, ich poprawienie, usunięcie, ograniczenie przetwarzania lub przeniesienie, a także wnieść sprzeciw. Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych.</p>
<h2>Cookies i Facebook</h2><p>Ta strona sama nie zapisuje plików cookies i nie używa narzędzi śledzących. Wpisy z Facebooka wczytują się dopiero po kliknięciu przycisku „Pokaż ostatnie wpisy tutaj”. Wtedy Meta może zapisać własne pliki cookies na swoich zasadach.</p></div>`));

zapisz('404.html', prosta('/404.html', 'Nie ma takiej strony | Klimaczest', 'Nie ma takiej strony.', `<h1>Nie ma takiej strony</h1><p>Adres mógł się zmienić. Zacznij od strony głównej albo zadzwoń.</p><p><a class="guzik" href="/">Strona główna</a></p>`, { indeks: false }));

zapisz('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${F.domena}/sitemap.xml\n`);
zapisz('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...J.map(j => j.sciezka), '/gallery.html'].map(s => `<url><loc>${F.domena}${s}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log('Gotowe: strony zbudowane.');
