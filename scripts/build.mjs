// Buduje strony HTML z plików w tresc/. Bez zależności: node scripts/build.mjs
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const json = p => JSON.parse(readFileSync(resolve(ROOT, p), 'utf8'));
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Skrót treści w adresie pliku: po zmianie przeglądarki i Cloudflare pobierają nową wersję od razu.
const wersja = p => `${p}?v=${createHash('sha256').update(readFileSync(join(ROOT, p))).digest('hex').slice(0, 8)}`;
// Data w mapie strony zmienia się tylko wtedy, gdy zmieniła się treść strony, a nie same wersje plików lub rok w stopce.
const dzis = new Date().toISOString().slice(0, 10);
const mapa = existsSync(join(ROOT, 'sitemap.xml')) ? readFileSync(join(ROOT, 'sitemap.xml'), 'utf8') : '';
const stareDaty = Object.fromEntries([...mapa.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc><lastmod>([^<]+)/g)].map(m => [m[1], m[2]]));
const wMapie = [];
const sama = t => t.replace(/\?v=\w+|© \d{4}/g, '');
const zapisz = (p, t, adres, zdjecia = []) => {
  const f = join(ROOT, p);
  mkdirSync(dirname(f), { recursive: true });
  const nowa = p.endsWith('.html') ? t.replace(/\/(?:css|js|images)\/[\w-]+\.(?:css|js|svg|png|jpg|webp)/g, wersja) : t;
  if (adres) {
    const bez = existsSync(f) && sama(readFileSync(f, 'utf8')) === sama(nowa);
    wMapie.push([adres, bez && stareDaty[adres] || dzis, zdjecia]);
  }
  writeFileSync(f, nowa);
};

const F = json('tresc/firma.json');
const FOTO = json('tresc/zdjecia.json');
const P = json('tresc/podstrony.json');
const J = ['pl', 'en', 'de'].map(l => json(`tresc/${l}.json`));

const rok = new Date().getFullYear();

const img = ([nr, alt], sizes, extra = 'loading="lazy"') => {
  const [w, h] = ({ 10: [960, 1148], 13: [960, 444], 18: [960, 878] })[nr] ?? [960, 720];
  return `<img src="/images/foto/${nr}-960.webp" srcset="/images/foto/${nr}-480.webp 480w, /images/foto/${nr}-960.webp 960w, /images/foto/${nr}-1600.webp 1600w" sizes="${sizes}" width="${w}" height="${h}" alt="${e(alt)}" decoding="async" ${extra}>`;
};

const schema = {
  '@type': 'HVACBusiness', '@id': `${F.domena}/#firma`,
  name: F.marka, legalName: F.nazwa, url: `${F.domena}/`, image: `${F.domena}/images/og.jpg`, logo: `${F.domena}/images/ikona-180.png`,
  telephone: F.telefon, email: F.email,
  address: { '@type': 'PostalAddress', addressLocality: F.miasto, addressCountry: 'PL' },
  areaServed: [{ '@type': 'City', name: F.miasto }, { '@type': 'Country', name: 'Polska' }],
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: F.godziny.pnPt[0], closes: F.godziny.pnPt[1] },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: F.godziny.sob[0], closes: F.godziny.sob[1] }
  ],
  sameAs: [F.facebook, F.google, F.fixly, F.oferteo],
  hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Usługi', itemListElement: P.filter(p => p.typ === 'usluga').map(p => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: p.nazwa, url: F.domena + p.sciezka } })) }
};
const witryna = { '@type': 'WebSite', '@id': `${F.domena}/#strona`, name: F.marka, url: `${F.domena}/`, inLanguage: ['pl', 'en', 'de'], publisher: { '@id': `${F.domena}/#firma` } };
const dane = (...g) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c')}</script>`;
// Teksty podstron: **pogrubienie** i [link](adres).
const tekst = s => e(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');

const glowa = ({ lang, locale, tytul, opis, sciezka, jezyki, indeks = true, typ = 'website', extra = '' }) => `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(tytul)}</title>
<meta name="description" content="${e(opis)}">
${indeks ? `<link rel="canonical" href="${F.domena}${sciezka}">` : '<meta name="robots" content="noindex">'}
${jezyki ? J.map(j => `<link rel="alternate" hreflang="${j.lang}" href="${F.domena}${j.sciezka}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${F.domena}/">` : ''}
${F.kodGoogle && sciezka === '/' ? `<meta name="google-site-verification" content="${e(F.kodGoogle)}">\n` : ''}<meta property="og:type" content="${typ}">
<meta property="og:site_name" content="${e(F.marka)}">
<meta property="og:locale" content="${locale}">
<meta property="og:title" content="${e(tytul)}">
<meta property="og:description" content="${e(opis)}">
<meta property="og:url" content="${F.domena}${sciezka}">
<meta property="og:image" content="${F.domena}/images/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#a1ceda">
<link rel="icon" href="/images/ikona.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/images/ikona-180.png">
<link rel="preload" href="/fonts/source-sans-3-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/styl.css">
${extra}</head>`;

const naglowek = (j, dom = '') => `<header class="pasek">
<div class="srodek">
<a class="logo" href="${j.sciezka}"><img src="/images/ikona.svg" width="34" height="34" alt="">${e(F.marka)}</a>
<nav class="menu" aria-label="Menu">${Object.entries(j.menu).map(([k, v]) => `<a href="${dom}#${k}">${e(v)}</a>`).join('')}${j.lang === 'pl' ? '<a href="/poradnik/">Poradnik</a>' : ''}</nav>
<div class="jezyki">${J.map(x => `<a href="${x.sciezka}" lang="${x.lang}" hreflang="${x.lang}"${x.lang === j.lang ? ' aria-current="true"' : ''}>${x.lang.toUpperCase()}</a>`).join('')}</div>
<a class="tel" href="tel:${F.telefon}">${F.telefonNapis}</a>
</div>
</header>`;

const stopka = `<footer class="stopka"><nav class="srodek mapa" aria-label="Usługi i poradnik"><div><h2>Usługi</h2>${P.filter(p => p.typ === 'usluga').map(p => `<a href="${p.sciezka}">${e(p.nazwa)}</a>`).join('')}</div><div><h2>Poradnik</h2>${P.filter(p => p.typ === 'poradnik').map(p => `<a href="${p.sciezka}">${e(p.nazwa)}</a>`).join('')}</div></nav><div class="srodek">
<p>© ${rok} ${e(F.nazwa)}, ${e(F.miasto)}</p>
<p><a href="/gallery">Galeria</a> <a href="/polityka-prywatnosci">Polityka prywatności</a> <a href="${F.facebook}" rel="noopener">Facebook</a></p>
</div></footer>`;

const formularz = j => `<form id="formularz" action="${F.kluczFormularza ? 'https://api.web3forms.com/submit' : `mailto:${F.email}`}" method="post"${F.kluczFormularza ? '' : ' enctype="text/plain"'} data-email="${F.email}" data-temat="${e(j.form.temat)}" data-wysylam="${e(j.form.wysylam)}" data-ok="${e(j.form.ok)}" data-blad="${e(j.form.blad)}" data-poczta="${e(j.form.poczta)}">
${F.kluczFormularza ? `<input type="hidden" name="access_key" value="${e(F.kluczFormularza)}"><input type="hidden" name="subject" value="${e(j.form.temat)}"><input type="checkbox" name="botcheck" class="pulapka" tabindex="-1" autocomplete="off" aria-hidden="true">` : ''}
<div class="para"><label>${e(j.form.imie)}<input name="name" autocomplete="name" required></label>
<label>${e(j.form.telefon)}<input name="phone" type="tel" autocomplete="tel" inputmode="tel" required></label></div>
<label>${e(j.form.email)}<input name="email" type="email" autocomplete="email"></label>
<label>${e(j.form.wiadomosc)}<textarea name="message" rows="5" required></textarea></label>
<button class="guzik">${e(j.form.wyslij)}</button>
<p class="drobne">${e(j.form.info)} <a href="/polityka-prywatnosci">${e(j.form.polityka)}</a></p>
<p class="stan" role="status"></p>
</form>`;

const dol = (j, dom = '') => `<nav class="dol" aria-label="${e(j.menu.kontakt)}"><a href="tel:${F.telefon}">${e(j.zadzwon)}</a><a href="${dom}#kontakt">${e(j.napisz)}</a></nav>`;

const strona = j => `${glowa({ ...j, jezyki: true, extra: `<link rel="preload" as="image" href="/images/tlo-telefon.webp" media="(max-width: 899px)">
<link rel="preload" as="image" href="/images/tlo-2200.webp" imagesrcset="/images/tlo-1100.webp 1100w, /images/tlo-2200.webp 2200w" imagesizes="100vw" media="(min-width: 900px)">
${dane({ ...schema, description: j.opis }, witryna)}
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
</div>
<picture><source media="(max-width: 899px)" srcset="/images/tlo-telefon.webp" width="1024" height="2724"><img src="/images/tlo-2200.webp" srcset="/images/tlo-1100.webp 1100w, /images/tlo-2200.webp 2200w" sizes="100vw" width="2200" height="1024" alt="" fetchpriority="high"></picture>
</section>
<section id="uslugi"><div class="srodek dwie"><h2>${e(j.uslugiH)}</h2>
<dl class="uslugi">${j.uslugi.map(([a, b, u]) => `<div><dt>${u ? `<a href="${u}">${e(a)}</a>` : e(a)}</dt><dd>${e(b)}</dd></div>`).join('')}</dl>
<div class="obok"><img src="/images/salon.webp" width="1200" height="800" alt="" loading="lazy"><p class="kaisai"><img src="/images/kaisai.webp" width="480" height="100" alt="KAISAI" loading="lazy"><span>${e(j.certyfikaty)}</span></p></div></div></section>
<section id="realizacje" class="realizacje"><div class="srodek">
<div><div class="wstep"><h2>${e(j.realizacjeH)}</h2><p>${e(j.realizacjeP)}</p></div>
<div class="mozaika">${FOTO.slice(0, 5).map(f => img(f, '(min-width: 900px) 40vw, 100vw')).join('')}</div>
<a class="guzik jasny" href="/gallery">${e(j.wszystkie)}</a></div>
<div class="fb"><div class="wstep"><h2>${e(j.fbH)}</h2><p>${e(j.fbP)}</p></div>
<div class="fb-okno" data-fb="https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(F.facebook)}&amp;tabs=timeline&amp;small_header=true&amp;hide_cover=true&amp;adapt_container_width=true"></div>
<a class="guzik jasny" href="${F.facebook}" rel="noopener">${e(j.fb)}</a></div>
</div></section>
${j.kroki ? `<section id="kroki"><div class="srodek dwie"><div class="bok"><h2>${e(j.krokiH)}</h2><img src="/images/rodzina.webp" width="275" height="183" alt="" loading="lazy"></div><ol class="kroki">${j.kroki.map(([a, b]) => `<li><h3>${e(a)}</h3><p>${e(b)}</p></li>`).join('')}</ol></div></section>` : ''}
${j.pytania ? `<section id="pytania"><div class="srodek dwie"><div class="bok"><h2>${e(j.pytaniaH)}</h2><img src="/images/jednostka.webp" width="1000" height="667" alt="" loading="lazy"></div><div>${j.pytania.map(([a, b]) => `<details><summary>${e(a)}</summary><p>${e(b)}</p></details>`).join('')}<p class="wiecej">${e(j.poradnikP)}</p><ul class="linki">${P.filter(p => p.typ === 'poradnik').map(p => `<li><a href="${p.sciezka}">${e(p.nazwa)}</a></li>`).join('')}</ul></div></div></section>` : ''}
<section id="kontakt" class="kontakt"><div class="srodek dwie">
<div><h2>${e(j.kontaktH)}</h2><p>${e(j.kontaktP)}</p>
<p class="dane"><a href="tel:${F.telefon}">${F.telefonNapis}</a><a href="mailto:${F.email}">${F.email}</a></p>
<h3>${e(j.godzinyH)}</h3>
<table><tr><th scope="row">${e(j.pnPt)}</th><td>${F.godziny.pnPt.map(g => g.replace(/^0/, '')).join('–')}</td></tr><tr><th scope="row">${e(j.sob)}</th><td>${F.godziny.sob.map(g => g.replace(/^0/, '')).join('–')}</td></tr><tr><th scope="row">${e(j.nd)}</th><td>${e(j.zamkniete)}</td></tr></table>
<h3>${e(j.obszarH)}</h3><p>${e(j.obszar)}</p>
<h3>${e(j.profileH)}</h3><p class="profile">${[['google', 'Google'], ['facebook', 'Facebook', 'fb'], ['olx', 'OLX'], ['fixly', 'Fixly']].map(([k, n, l = k]) => `<a href="${F[k]}" rel="noopener"><img src="/images/logo-${l}.webp" alt="${n}" loading="lazy"></a>`).join('')}</p></div>
${formularz(j)}
</div></section>
</main>
${stopka}
${dol(j)}
</body>
</html>
`;

const pl = J[0];
const prosta = (sciezka, tytul, opis, tresc, o = {}) => `${glowa({ lang: 'pl', locale: 'pl_PL', tytul, opis, sciezka, typ: o.typ, extra: (o.js ? '<script src="/js/strona.js" defer></script>\n' : '') + (o.dane ? dane(...o.dane) + '\n' : ''), indeks: o.indeks })}
<body>
<a class="przeskocz" href="#tresc">${e(pl.przejdz)}</a>
${naglowek(pl, '/')}
<main id="tresc" class="podstrona srodek">
${tresc}
</main>
${stopka}
${dol(pl, '/')}
</body>
</html>
`;

const okruszki = l => ({ '@type': 'BreadcrumbList', itemListElement: l.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: F.domena + u })) });
const nawigacja = l => `<nav class="okruszki" aria-label="Gdzie jesteś"><ol>${l.map(([n, u], i) => `<li>${i < l.length - 1 ? `<a href="${u}">${e(n)}</a>` : `<span aria-current="page">${e(n)}</span>`}</li>`).join('')}</ol></nav>`;
const zdj = nr => FOTO.find(f => f[0] === nr);
const adresFoto = nr => `${F.domena}/images/foto/${nr}-1600.webp`;
const lista = (t, l) => l ? `<${t}>${l.map(x => `<li>${tekst(x)}</li>`).join('')}</${t}>` : '';
const kontakt = `<aside class="wezwanie"><h2>Porozmawiajmy o Twojej klimatyzacji</h2><p>Zadzwoń albo napisz. Odbieramy od poniedziałku do piątku ${F.godziny.pnPt.map(g => +g.slice(0, 2)).join('–')}, w sobotę ${F.godziny.sob.map(g => +g.slice(0, 2)).join('–')}.</p><p><a class="guzik" href="tel:${F.telefon}">Zadzwoń: ${F.telefonNapis}</a> <a class="guzik jasny" href="/#kontakt">Napisz do nas</a></p></aside>`;

const podstrona = p => {
  const usluga = p.typ === 'usluga', firma = { '@id': `${F.domena}/#firma` };
  const droga = [['Strona główna', '/'], ...(usluga ? [] : [['Poradnik', '/poradnik/']]), [p.nazwa, p.sciezka]];
  const inne = P.filter(x => x !== p && x.typ === p.typ);
  const glowne = usluga
    ? { '@type': 'Service', '@id': `${F.domena}${p.sciezka}#usluga`, name: p.nazwa, serviceType: p.nazwa, description: p.opis, url: F.domena + p.sciezka, image: adresFoto(p.foto), provider: firma, areaServed: schema.areaServed }
    : { '@type': 'Article', headline: p.h1, description: p.opis, image: adresFoto(p.foto), datePublished: p.data, dateModified: p.zmiana ?? p.data, inLanguage: 'pl', mainEntityOfPage: F.domena + p.sciezka, author: { '@type': 'Organization', name: F.marka, url: `${F.domena}/` }, publisher: firma };
  return prosta(p.sciezka, p.tytul, p.opis, `${nawigacja(droga)}
<div class="gora"><div><h1>${e(p.h1)}</h1><p class="wstepniak">${e(p.lead)}</p>${usluga ? `<a class="numer" href="tel:${F.telefon}"><span>Zadzwoń</span>${F.telefonNapis}</a>` : `<p class="drobne">Aktualizacja: ${(p.zmiana ?? p.data).split('-').reverse().map(Number).join('.')}</p>`}</div>
${img(zdj(p.foto), '(min-width: 900px) 40vw, 100vw', 'fetchpriority="high"')}</div>
<div class="tekst">${p.sekcje.map(s => `<h2>${e(s.h)}</h2>${(s.p ?? []).map(x => `<p>${tekst(x)}</p>`).join('')}${lista('ul', s.li)}${lista('ol', s.ol)}${s.po ? `<p>${tekst(s.po)}</p>` : ''}`).join('\n')}
${p.pytania ? `<h2>Częste pytania</h2>${p.pytania.map(([a, b]) => `<h3>${e(a)}</h3><p>${tekst(b)}</p>`).join('')}` : ''}
${p.zrodla ? `<h2>Źródła</h2><ul>${p.zrodla.map(([n, u]) => `<li><a href="${u}" rel="noopener">${e(n)}</a></li>`).join('')}</ul>` : ''}${p.uwaga ? `<p class="drobne">${e(p.uwaga)}</p>` : ''}</div>
${p.galeria ? `<h2 class="nad">Zdjęcia z naszych prac</h2><div class="pas">${p.galeria.map(n => img(zdj(n), '(min-width: 900px) 25vw, 50vw')).join('')}</div><p><a href="/gallery">Zobacz wszystkie realizacje</a></p>` : ''}
${kontakt}
<nav class="inne" aria-label="${usluga ? 'Inne usługi' : 'Inne poradniki'}"><h2>${usluga ? 'Inne usługi' : 'Czytaj dalej'}</h2><ul class="linki">${[...(p.dalej ? P.filter(x => x.sciezka === p.dalej) : []), ...inne].map(x => `<li><a href="${x.sciezka}">${e(x.nazwa)}</a></li>`).join('')}</ul></nav>`,
    { typ: usluga ? 'website' : 'article', dane: [glowne, okruszki(droga), { ...schema, hasOfferCatalog: undefined }] });
};

for (const j of J) zapisz(j.sciezka.slice(1) + 'index.html', strona(j), j.sciezka);
for (const p of P) zapisz(p.sciezka.slice(1) + 'index.html', podstrona(p), p.sciezka, [p.foto, ...(p.galeria ?? [])]);

const poradniki = P.filter(p => p.typ === 'poradnik');
zapisz('poradnik/index.html', prosta('/poradnik/', 'Poradnik o klimatyzacji: montaż, zgody, ogrzewanie | Klimaczest', 'Proste odpowiedzi na pytania o klimatyzację: zgoda w bloku, cena montażu i ogrzewanie klimatyzatorem.',
  `${nawigacja([['Strona główna', '/'], ['Poradnik', '/poradnik/']])}<h1>Poradnik o klimatyzacji</h1><p>Odpowiadamy na pytania, które warto sobie zadać przed montażem.</p>
<ul class="artykuly">${poradniki.map(p => `<li>${img([p.foto, ''], '(min-width: 900px) 30vw, 100vw')}<h2><a href="${p.sciezka}">${e(p.nazwa)}</a></h2><p>${e(p.opis)}</p></li>`).join('')}</ul>${kontakt}`,
  { dane: [okruszki([['Strona główna', '/'], ['Poradnik', '/poradnik/']])] }), '/poradnik/');

zapisz('gallery.html', prosta('/gallery', 'Zdjęcia z montaży klimatyzacji, Częstochowa | Klimaczest', 'Zdjęcia z montaży klimatyzacji: mieszkania, biura i większe budynki. Zobacz, jak prowadzimy przewody i ustawiamy jednostki.',
  `<h1>Realizacje</h1><p>Zdjęcia z naszych montaży. Kliknij, żeby powiększyć.</p>
<div class="galeria">${FOTO.map(f => `<a href="/images/foto/${f[0]}-1600.webp">${img(f, '(min-width: 900px) 30vw, 50vw')}</a>`).join('\n')}</div>
<p class="po-galerii"><a class="guzik" href="/#kontakt">Umów się z nami</a></p>
<dialog id="podglad" aria-label="Powiększone zdjęcie"><img alt=""><p></p><button type="button" data-krok="-1">Poprzednie</button><button type="button" data-krok="1">Następne</button><button type="button" data-zamknij>Zamknij</button></dialog>`, { js: true, dane: [okruszki([['Strona główna', '/'], ['Realizacje', '/gallery']])] }), '/gallery', FOTO.map(f => f[0]));

zapisz('polityka-prywatnosci.html', prosta('/polityka-prywatnosci', 'Polityka prywatności | Klimaczest', 'Jak przetwarzamy dane osób, które się z nami kontaktują.',
  `<div class="tekst"><h1>Polityka prywatności</h1>
<h2>Kto odpowiada za dane</h2><p>Administratorem danych jest ${e(F.nazwa)}, ${e(F.miasto)}. Kontakt: <a href="mailto:${F.email}">${F.email}</a>, <a href="tel:${F.telefon}">${F.telefonNapis}</a>.</p>
<h2>Jakie dane i po co</h2><p>Jeśli do nas piszesz lub dzwonisz, korzystamy z podanych danych (imię, telefon, e-mail, treść wiadomości), żeby odpowiedzieć, przygotować wycenę i umówić termin. Podstawą są działania podejmowane na Twoją prośbę przed zawarciem umowy oraz nasz uzasadniony interes, czyli obsługa zapytań (art. 6 ust. 1 lit. b i f RODO).</p>
<h2>Komu je przekazujemy</h2><p>Dostawcom poczty i hostingu${F.kluczFormularza ? ' oraz firmie Web3Forms, która obsługuje formularz' : ''}. Nie sprzedajemy danych.</p>
<h2>Jak długo je trzymamy</h2><p>Tak długo, jak trwa obsługa zapytania lub zlecenia, a potem przez okres wymagany przepisami albo potrzebny do obrony przed roszczeniami.</p>
<h2>Twoje prawa</h2><p>Możesz poprosić o dostęp do danych, ich poprawienie, usunięcie, ograniczenie przetwarzania lub przeniesienie, a także wnieść sprzeciw. Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych.</p>
<h2>Cookies i Facebook</h2><p>Ta strona sama nie zapisuje plików cookies i nie używa narzędzi śledzących. Na stronie głównej pokazujemy wpisy z naszego profilu na Facebooku. Okno z wpisami dostarcza Meta Platforms Ireland Ltd. Gdy przewijasz stronę w jego pobliże, Twoja przeglądarka łączy się z Facebookiem, a Meta dostaje m.in. adres IP i może zapisać własne pliki cookies, także jeśli nie masz tam konta. Szczegóły są w <a href="https://www.facebook.com/privacy/policy/" rel="noopener">polityce prywatności Meta</a>. Pliki cookies możesz zablokować w ustawieniach przeglądarki.</p></div>`));

zapisz('404.html', prosta('/404.html', 'Nie ma takiej strony | Klimaczest', 'Nie ma takiej strony.', `<h1>Nie ma takiej strony</h1><p>Adres mógł się zmienić. Zacznij od strony głównej albo zadzwoń.</p><p><a class="guzik" href="/">Strona główna</a></p>`, { indeks: false }));

zapisz('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${F.domena}/sitemap.xml\n`);
zapisz('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${wMapie.map(([a, d, z]) => `<url><loc>${F.domena}${a}</loc><lastmod>${d}</lastmod>${z.map(n => `<image:image><image:loc>${adresFoto(n)}</image:loc></image:image>`).join('')}</url>`).join('\n')}\n</urlset>\n`);
console.log('Gotowe: strony zbudowane.');
