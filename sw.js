/* sw.js — deixa o app abrir sem rede (quedas curtas). Não guarda nada do servidor (script.google.com). */
var CACHE = 'producao-F7.5';
var BASE = ['./', 'index.html', 'manifest.json', 'icone-192.png', 'icone-512.png', 'logo.png', 'fundo.jpg'];
var ZXING = 'https://unpkg.com/@zxing/library@0.20.0/umd/index.min.js';

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(BASE).then(function () { return c.add(ZXING).catch(function () {}); });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;                          // chamadas ao servidor (POST): nunca pelo cache
  if (url.hostname.indexOf('google') >= 0) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/')) {
    // página: tenta a rede primeiro (pega versão nova), até 3 s; sem rede ou lenta, usa a guardada
    e.respondWith(Promise.race([
      fetch(req).then(function (r) {
        if (r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put('index.html', cp); }); }
        return r;
      }),
      new Promise(function (_, no) { setTimeout(no, 3000); })
    ]).catch(function () { return caches.match('index.html').then(function (c) { return c || fetch(req); }); })); // 1ª abertura sem cache: espera a rede
    return;
  }
  e.respondWith(caches.match(req).then(function (r) {
    return r || fetch(req).then(function (resp) {
      if ((resp.ok && url.origin === location.origin) || (url.href === ZXING && (resp.ok || resp.type === 'opaque'))) { var cp = resp.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); }
      return resp;
    });
  }));
});
