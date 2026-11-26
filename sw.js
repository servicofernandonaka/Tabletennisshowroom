// Service worker de DESATIVAÇÃO. Este site não usa service worker.
// Um sw.js de outro projeto (PEP Clínico) chegou a ser publicado aqui; ele guardava páginas e arquivos em cache e os servia primeiro,
// o que impediria os visitantes que o instalaram de receber as versões novas deste site. Este código apaga esses caches e remove o
// registro nos navegadores que o instalaram, e não intercepta nenhuma requisição (tudo vai direto para a rede).
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    var keys = await caches.keys();
    await Promise.all(keys.map(function (k) { return caches.delete(k); }));
    await self.registration.unregister();
    var cs = await self.clients.matchAll({ type: 'window' });
    cs.forEach(function (c) { try { c.navigate(c.url); } catch (err) { /* ignora */ } });
  })());
});
