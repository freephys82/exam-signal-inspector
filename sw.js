/* 오프라인 캐시용 서비스 워커. 외부 요청·서버 전송 없음.
   앱 버전을 올릴 때는 index.html 의 APP_VERSION 과 아래 VERSION 을 같은 값으로 바꾼다. */
"use strict";
var VERSION = "0.3.0";
var CACHE = "exam-inspector-" + VERSION;
var FILES = ["./", "./index.html", "./manifest.webmanifest"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf("exam-inspector-") === 0 && k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// 캐시 먼저. 캐시에 없으면 네트워크, 그것도 안 되면 index.html.
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(e.request).catch(function () {
        return e.request.mode === "navigate" ? caches.match("./index.html") : Response.error();
      });
    })
  );
});

self.addEventListener("message", function (e) {
  if (e.data === "version" && e.source) e.source.postMessage({ version: VERSION });
});
