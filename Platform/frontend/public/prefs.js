// Runs before the page is drawn: puts the learner's settings (theme, text size, motion) on the page at once, so a
// dark page never flashes white. The settings are kept in this browser (Settings page, lib/prefs.js).
(function () {
  try {
    var p = JSON.parse(localStorage.getItem("ishaara.prefs") || "{}");
    var theme = p.theme || "light";
    if (theme === "system") theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    var d = document.documentElement;
    d.dataset.theme = theme;
    d.dataset.text = p.text || "normal";
    d.dataset.motion = p.motion || "full";
  } catch (e) { /* private mode: the light theme */ }
})();
