// The first page lies over the lessons. A click, a key (Enter, Space, arrow down), scrolling down or a swipe up slides
// it up like a window; the Ishaara AI name at the top of the lessons brings it down again.
(function () {
  "use strict";
  const cover = document.getElementById("cover");
  const body = document.body;
  if (!cover) return;

  function lift() {
    if (body.classList.contains("lifted")) return;
    body.classList.add("lifted");
    body.classList.remove("covered");
    cover.setAttribute("aria-hidden", "true");
    cover.tabIndex = -1;
  }
  function lower() {
    body.classList.remove("lifted");
    body.classList.add("covered");
    cover.removeAttribute("aria-hidden");
    cover.tabIndex = 0;
    (document.getElementById("begin") || cover).focus({ preventScroll: true });
  }

  // a link straight to a lesson (index.html#folder/version) opens the lessons at once
  if (location.hash.length > 1) {
    body.classList.add("no-motion");
    lift();
    requestAnimationFrame(() => requestAnimationFrame(() => body.classList.remove("no-motion")));
  }

  cover.addEventListener("click", lift);
  // the Begin Journey button opens the lessons
  const begin = document.getElementById("begin");
  if (begin) begin.addEventListener("click", (e) => { e.stopPropagation(); lift(); });

  const home = document.getElementById("home");
  if (home) home.addEventListener("click", (e) => {
    e.preventDefault();
    const player = document.getElementById("player");
    if (player && !player.paused) player.pause();
    window.scrollTo(0, 0);
    lower();
  });
  if (!body.classList.contains("lifted")) cover.focus({ preventScroll: true });
})();
