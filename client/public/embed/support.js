/*
 * Tekrem embeddable support widget loader.
 *
 * Usage on any Tekrem system:
 *   <script src="https://tekreminnovations.com/embed/support.js"
 *           data-source="mako"
 *           data-color="#6d28d9"
 *           data-title="Get support"
 *           data-label="Support" async></script>
 *
 * It injects a floating launcher button and an iframe panel pointing at
 * <origin>/embed/support. The iframe is served by the Tekrem web app, so its
 * requests to the API are same-origin to that app — no third-party cookies and
 * no CORS setup needed on the host site.
 */
(function () {
  var current =
    document.currentScript ||
    (function () {
      var s = document.getElementsByTagName("script");
      return s[s.length - 1];
    })();
  if (!current || window.__tekremSupportLoaded) return;
  window.__tekremSupportLoaded = true;

  var origin = new URL(current.src).origin;
  var data = current.dataset || {};
  var color = data.color || "#6d28d9";
  var label = data.label || "Support";

  var qs = new URLSearchParams();
  ["source", "category", "title", "color"].forEach(function (k) {
    if (data[k]) qs.set(k, data[k]);
  });
  var panelSrc = origin + "/embed/support" + (qs.toString() ? "?" + qs.toString() : "");
  var side = data.position === "left" ? "left" : "right";

  var style = document.createElement("style");
  style.textContent =
    ".tkrm-launch{position:fixed;bottom:20px;" + side + ":20px;z-index:2147483000;" +
    "width:56px;height:56px;border-radius:9999px;border:none;cursor:pointer;" +
    "box-shadow:0 8px 24px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;" +
    "color:#fff;transition:transform .15s ease}" +
    ".tkrm-launch:hover{transform:scale(1.06)}" +
    ".tkrm-launch svg{width:26px;height:26px}" +
    ".tkrm-panel{position:fixed;bottom:88px;" + side + ":20px;z-index:2147483000;" +
    "width:400px;max-width:calc(100vw - 32px);height:600px;max-height:calc(100vh - 120px);" +
    "border:none;border-radius:16px;box-shadow:0 16px 48px rgba(0,0,0,.3);background:#fff;" +
    "opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .18s ease,transform .18s ease}" +
    ".tkrm-panel.open{opacity:1;transform:translateY(0);pointer-events:auto}";
  document.head.appendChild(style);

  var iframe = document.createElement("iframe");
  iframe.className = "tkrm-panel";
  iframe.title = "Support";
  iframe.setAttribute("loading", "lazy");

  var launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "tkrm-launch";
  launcher.style.background = color;
  launcher.setAttribute("aria-label", label);
  var openIcon =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  var closeIcon =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  launcher.innerHTML = openIcon;

  var open = false;
  var loaded = false;
  function toggle() {
    open = !open;
    if (open && !loaded) {
      iframe.src = panelSrc;
      loaded = true;
    }
    iframe.classList.toggle("open", open);
    launcher.innerHTML = open ? closeIcon : openIcon;
  }
  launcher.addEventListener("click", toggle);

  function mount() {
    document.body.appendChild(iframe);
    document.body.appendChild(launcher);
  }
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
