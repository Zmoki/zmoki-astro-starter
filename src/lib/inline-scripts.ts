// The only inline scripts the site ships. headers.config.ts hashes these strings into the
// CSP, so run `npm run build:headers` after a change. Relative `.ts` imports only: plain
// node loads this. See AGENTS.md → Scripts and the CSP.

import { GTM_CONTAINER_ID } from "../components/analytics/gtm-config.ts";

// GTM's loader plus the track/identify facade (gtm.astro).
export const gtmLoader = GTM_CONTAINER_ID
  ? `(function (w, d, s, l, i) {
  w[l] = w[l] || [];
  w[l].push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
  var f = d.getElementsByTagName(s)[0],
    j = d.createElement(s),
    dl = l != "dataLayer" ? "&l=" + l : "";
  j.async = true;
  j.src = "https://www.googletagmanager.com/gtm.js?id=" + i + dl;
  f.parentNode.insertBefore(j, f);
})(window, document, "script", "dataLayer", ${JSON.stringify(GTM_CONTAINER_ID)});
window.track = (function (prev) {
  return function (event, props) {
    if (prev) prev(event, props);
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: event }, props || {}));
  };
})(window.track);
window.identify = (function (prev) {
  return function (id, props) {
    if (prev) prev(id, props);
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: "identify", user_id: id }, props || {}));
  };
})(window.identify);`
  : "";

export const inlineScripts: string[] = [gtmLoader].filter(Boolean);
