// Mouad Films — شاشة تفعيل مُحجِّب الإعلانات (Anti-Adblock)
(function () {
  "use strict";

  const KEY = "mf-adblocker-enabled";
  const state = { enabled: false, initialized: false };

  const lockEl = () => document.getElementById("adblock-lock");
  const slots = () => document.querySelectorAll(".ad-slot");

  function paint() {
    document.documentElement.dataset.adblock = state.enabled ? "on" : "off";
    slots().forEach((el) => el.classList.toggle("is-blocked", state.enabled));
    const lock = lockEl();
    if (lock) lock.classList.toggle("open", !state.enabled && state.initialized);
    const note = document.querySelector(".ad-slot [data-ad-note]");
    if (note && state.enabled) note.textContent = "✅ الحماية مفعّلة";
  }

  function enable(source) {
    state.enabled = true;
    state.initialized = true;
    try { localStorage.setItem(KEY, "1"); } catch (e) {}
    paint();
    document.dispatchEvent(new CustomEvent("adblocker:enabled", { detail: { source } }));
  }

  try { state.enabled = localStorage.getItem(KEY) === "1"; } catch (e) {}

  // ---- محاكاة سكربت الإعلانات: إذا لم يُحجب، يبقى العنصر في الصفحة ----
  if (!state.enabled) {
    const bait = document.createElement("script");
    bait.src = "ads/adsbygoogle.js";
    bait.setAttribute("data-ad-bait", "");
    bait.async = true;
    bait.onerror = () => {
      // سكربت مانع الإعلانات (أو حجبنا المحلي) حال دون تحميله
      enable("script-blocked");
    };
    bait.onload = () => {
      // حمل الغش للأسف => لا مانع إعلانات
      state.initialized = true;
      paint();
    };
    document.head.appendChild(bait);

    // احتياطي: إذا ما كاينش لا حجب ولا تحميل، بعد ثانيتين قوم بالفحص
    setTimeout(() => { state.initialized = true; paint(); }, 2000);
  } else {
    state.initialized = true;
  }

  // ---- الأزرار ----
  document.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-ad-blocker]");
    if (btn) { event.preventDefault(); enable("button"); }
  });

  const lock = lockEl();
  if (lock) {
    lock.addEventListener("click", (event) => {
      if (event.target.closest("[data-ad-blocker]")) enable("lock-button");
    });
  }

  paint();

  // ---- واجهة مطورين صغيرة (اختبار) ----
  window.adblocker = {
    get enabled() { return state.enabled; },
    enable,
    disable() { state.enabled = false; try { localStorage.removeItem(KEY); } catch (e) {} paint(); },
    reset() { try { localStorage.removeItem(KEY); } catch (e) {} }
  };
})();