/* Faz o app abrir mesmo sem internet (site/iPhone).
   - A página do app: tenta a versão nova na internet (até 4 s); sem internet, usa a cópia guardada.
   - Leitor de PDF e fontes: usa a cópia guardada e atualiza por trás.
   - OneDrive, login da Microsoft, Pluggy, Banco Central: passam direto (os dados offline ficam com o onedrive.js). */
const VERSAO = 'E7A9A70598F9', CACHE = 'fad-app-' + VERSAO, BASE = ['./', 'index.html', 'manifest.webmanifest', 'icone-256.png', 'icone-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fad-app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const comPrazo = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('demorou')), ms))]);
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin === location.origin) {   // o app: internet primeiro, cópia guardada se não houver
    e.respondWith((async () => { const c = await caches.open(CACHE);
      // cache 'no-cache': sempre confere com o site se há versão nova (sem isso o navegador devolvia a cópia dele por até 10 min)
      try { const res = await comPrazo(fetch(r.url, {cache:'no-cache', credentials:'same-origin'}), 4000); if (res.ok) c.put(r.mode === 'navigate' ? 'index.html' : r, res.clone()); return res; }
      catch (er) { return (await c.match(r.mode === 'navigate' ? 'index.html' : r, {ignoreSearch:true})) || (await c.match('index.html')) || Response.error(); } })());
    return; }
  if (/^(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) {   // bibliotecas e fontes: guardadas
    e.respondWith((async () => { const c = await caches.open(CACHE), g = await c.match(r);
      const novo = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => null);
      return g || (await novo) || Response.error(); })());
  }
});
