// The playlist page: one player, two versions of every lesson, the lesson's sentences, and the playlist.
(function () {
  "use strict";
  const lessons = window.LESSONS || [];
  const $ = (id) => document.getElementById(id);
  const player = $("player");
  const store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem("ishaara." + key)) ?? fallback; } catch (e) { return fallback; } },
    set(key, value) { try { localStorage.setItem("ishaara." + key, JSON.stringify(value)); } catch (e) { /* private mode */ } },
  };
  let current = 0, version = store.get("version", "psl"), rows = [], lastSaved = 0, started = false;

  const clock = (s) => {
    if (s == null || isNaN(s)) return "";
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const watched = () => store.get("watched", {});

  function available(lesson, v) { return Boolean(lesson.versions[v]); }

  // ---------------------------------------------------------------- the playlist
  function drawPlaylist() {
    const list = $("playlist");
    list.innerHTML = "";
    const seen = watched();
    lessons.forEach((lesson, i) => {
      const li = el("li", "item" + (i === current ? " now" : "") + (lesson.versions.psl || lesson.versions.collage ? "" : " unavailable"));
      const thumb = el("div", "thumb", String(lesson.number).padStart(2, "0"));
      const v = lesson.versions[version] || lesson.versions.psl || lesson.versions.collage;
      if (v && v.seconds) thumb.appendChild(el("span", "len", clock(v.seconds)));
      if (seen[lesson.folder]) thumb.appendChild(el("span", "tick", "✓"));
      const text = el("div");
      if (i === current) text.appendChild(el("div", "playing", "Now playing"));
      text.appendChild(el("div", "t", lesson.title));
      const kinds = ["psl", "collage"].filter((k) => available(lesson, k)).length;
      text.appendChild(el("div", "s", `${lesson.grade} · ${lesson.sentences} sentences` + (kinds ? "" : " · not made yet")));
      li.append(thumb, text);
      li.addEventListener("click", () => load(i, version, true));
      list.appendChild(li);
    });
    const done = lessons.filter((l) => seen[l.folder]).length;
    $("progressText").textContent = `${lessons.length} lessons · ${done} watched`;
    $("progressBar").style.width = lessons.length ? `${(100 * done) / lessons.length}%` : "0";
  }

  // ---------------------------------------------------------------- the lesson
  function drawLesson(lesson, v) {
    $("eyebrow").textContent = `Lesson ${lesson.number} · ${lesson.grade}`;
    $("title").textContent = lesson.title;
    const meta = $("meta");
    meta.innerHTML = "";
    meta.appendChild(el("span", null, `${lesson.sentences} signed sentences`));
    if (v && v.seconds) meta.appendChild(el("span", null, clock(v.seconds)));
    meta.appendChild(el("span", null, version === "psl" ? "PSL lesson" : "With the YouTube video"));
    const source = $("source");
    source.innerHTML = "";
    source.appendChild(el("div", null, lesson.sources.length > 1 ? "Original YouTube videos:" : "Original YouTube video:"));
    lesson.sources.forEach((s) => {
      const line = el("div");
      const a = el("a", null, s.title || s.url);
      a.href = s.url; a.target = "_blank"; a.rel = "noopener";
      line.append(a, document.createTextNode(s.channel ? `, ${s.channel}` : ""));
      source.appendChild(line);
    });
    for (const k of ["psl", "collage"]) {
      const tab = $("tab-" + k);
      tab.disabled = !available(lesson, k);
      tab.setAttribute("aria-selected", String(k === version));
    }
    // the sentences, under the part they belong to
    const list = $("parts");
    list.innerHTML = "";
    rows = [];
    let part = null;
    lesson.parts.forEach((p) => {
      const group = p.card ? null : p.part;
      if (group && group !== part) { list.appendChild(el("li", "group", group)); }
      part = group || part;
      const start = v ? v.starts[p.id] : undefined;
      const li = el("li", "row" + (p.card ? " card" : "") + (start == null ? " disabled" : ""));
      li.appendChild(el("span", "time", clock(start)));
      const words = el("div");
      words.appendChild(el("div", "en", p.card ? (p.title ? `${p.title}. ${p.en}` : p.en) : p.en));
      if (p.ur) words.appendChild(el("div", "ur", p.ur));
      li.appendChild(words);
      if (start != null) {
        li.addEventListener("click", () => { player.currentTime = start + 0.05; player.play(); });
        rows.push({ start, li, id: p.id });
      }
      list.appendChild(li);
    });
    rows.sort((a, b) => a.start - b.start);
  }

  function nowRow(t) {
    let found = null;
    for (const r of rows) { if (r.start <= t + 0.05) found = r; else break; }
    return found;
  }

  function highlight() {
    const r = nowRow(player.currentTime);
    for (const x of rows) x.li.classList.toggle("now", x === r);
    if (r && !player.paused) {
      const box = $("parts"), top = r.li.offsetTop - box.offsetTop;
      if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 60) box.scrollTo({ top: top - 80, behavior: "smooth" });
    }
  }

  // ---------------------------------------------------------------- loading a lesson or a version
  function load(i, v, play, segment) {
    const lesson = lessons[i];
    if (!lesson) return;
    if (!available(lesson, v)) v = available(lesson, "psl") ? "psl" : "collage";
    current = i; version = v;
    store.set("version", v);
    store.set("lesson", lesson.folder);
    if (started) history.replaceState(null, "", `#${lesson.folder}/${v}`);   // the first load keeps the address (the cover reads it)
    const chosen = lesson.versions[v];
    $("missing").hidden = Boolean(chosen);
    player.hidden = !chosen;
    drawLesson(lesson, chosen);
    drawPlaylist();
    if (!chosen) { player.removeAttribute("src"); player.load(); return; }
    player.src = chosen.src;
    const resume = segment != null ? chosen.starts[segment] : store.get(`pos.${lesson.folder}.${v}`, 0);
    player.addEventListener("loadedmetadata", function once() {
      player.removeEventListener("loadedmetadata", once);
      if (resume && resume < player.duration - 5) player.currentTime = resume;
      highlight();
      if (play) player.play().catch(() => { /* the browser may want a click first */ });
    });
  }

  // switching version keeps the sentence being watched
  document.querySelectorAll(".versions button").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.version === version) return;
    const r = nowRow(player.currentTime);
    load(current, b.dataset.version, !player.paused, r ? r.id : undefined);
  }));

  player.addEventListener("timeupdate", () => {
    highlight();
    const lesson = lessons[current];
    if (Math.abs(player.currentTime - lastSaved) > 3) {
      lastSaved = player.currentTime;
      store.set(`pos.${lesson.folder}.${version}`, player.currentTime);
    }
    if (player.duration && player.currentTime > player.duration * 0.9) {
      const seen = watched();
      if (!seen[lesson.folder]) { seen[lesson.folder] = true; store.set("watched", seen); drawPlaylist(); }
    }
  });
  player.addEventListener("ended", () => {
    const lesson = lessons[current];
    store.set(`pos.${lesson.folder}.${version}`, 0);
    if ($("autoplay").checked && current + 1 < lessons.length) load(current + 1, version, true, null);
  });
  $("autoplay").checked = store.get("autoplay", true);
  $("autoplay").addEventListener("change", (e) => store.set("autoplay", e.target.checked));

  // ---------------------------------------------------------------- start: the lesson in the address, or the last one
  if (!lessons.length) {
    $("title").textContent = "No lessons yet: run build_site.py";
    return;
  }
  const [folder, v] = decodeURIComponent(location.hash.slice(1)).split("/");
  const wanted = folder || store.get("lesson", lessons[0].folder);
  const start = Math.max(0, lessons.findIndex((l) => l.folder === wanted));
  load(start, v || version, false);
  started = true;
})();
