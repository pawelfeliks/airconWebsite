// Bez bibliotek. Każda część działa tylko tam, gdzie jest jej element.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const form = $('#formularz');
form?.addEventListener('submit', async ev => {
  ev.preventDefault();
  const stan = $('.stan', form), d = form.dataset, dane = new FormData(form);
  if (!dane.has('access_key')) {
    const tresc = `${dane.get('message')}\n\n${dane.get('name')}\n${dane.get('phone')}\n${dane.get('email')}`;
    location.href = `mailto:${d.email}?subject=${encodeURIComponent(d.temat)}&body=${encodeURIComponent(tresc.trim())}`;
    stan.textContent = d.poczta;
    return;
  }
  const guzik = $('button', form);
  guzik.disabled = true; stan.textContent = d.wysylam;
  try {
    const r = await fetch(form.action, { method: 'POST', body: dane, headers: { Accept: 'application/json' } });
    if (!r.ok) throw 0;
    form.reset(); stan.textContent = d.ok;
  } catch { stan.textContent = d.blad; }
  guzik.disabled = false;
});

$('[data-fb]')?.addEventListener('click', ev => {
  const f = document.createElement('iframe');
  f.src = ev.currentTarget.dataset.fb; f.title = 'Facebook'; f.width = 500; f.height = 600;
  ev.currentTarget.closest('.fb').append(f);
  ev.currentTarget.remove();
});

const okno = $('#podglad');
if (okno) {
  const zdjecia = $$('.galeria a');
  let i = 0;
  const pokaz = n => {
    i = (n + zdjecia.length) % zdjecia.length;
    const alt = $('img', zdjecia[i]).alt;
    $('img', okno).src = zdjecia[i].href; $('img', okno).alt = alt; $('p', okno).textContent = alt;
  };
  zdjecia.forEach((a, n) => a.addEventListener('click', ev => { ev.preventDefault(); pokaz(n); okno.showModal(); }));
  okno.addEventListener('click', ev => {
    if (ev.target === okno || ev.target.closest('[data-zamknij]')) okno.close();
    const k = ev.target.dataset.krok; if (k) pokaz(i + +k);
  });
  okno.addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft') pokaz(i - 1); if (ev.key === 'ArrowRight') pokaz(i + 1); });
}
