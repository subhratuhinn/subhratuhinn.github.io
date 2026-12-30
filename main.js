{
  const $ = id => document.getElementById(id);
  /* No film starts by itself for people who ask for less motion, or whose browser is saving data */
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || !!navigator.connection?.saveData;
  const phone = matchMedia("(max-width: 720px)"), tall = matchMedia("(max-width: 1024px) and (orientation: portrait)");
  const clip = k => phone.matches && PHONE[k] ? `media/phone/${PHONE[k]}` : `media/${FILMS[k].clip || k}`;
  const film = k => `<video data-src="${clip(k)}.mp4" data-poster="${clip(k)}.webp" muted loop playsinline preload="none" aria-hidden="true"></video>`;
  const glow = src => `<img class="glow" loading="lazy" src="${src}" alt="" aria-hidden="true">`;
  const link = ([name, href]) => `<a href="${href}">${name}</a>`;

  /* A film's still is fetched when the film comes within about a screen of the viewer */
  const dress = v => { if (!v.poster) v.poster = v.dataset.poster; };
  const dresser = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => { if (on) { dress(v); dresser.unobserve(v); } }), { rootMargin: "800px 400px" });

  /* A phone in low power mode refuses films until it is touched. Its stills
     stand in, and the first touch starts whatever is on screen. */
  let refused = false;
  const play = v => v.play().catch(e => { if (e.name === "NotAllowedError") refused = true; return e; });
  const wake = () => { if (refused) { refused = false; roll(); seen.forEach(cue); } };
  ["touchend", "click"].forEach(n => document.addEventListener(n, wake, { passive: true }));

  /* 1. Opening films: each plays once, its tab fills as it goes, then the next */
  let at = 0, held = calm, near = true, busy = false, rolling = false, moveOn;
  const cutOf = h => tall.matches ? `media/phone/${h.tall}` : `media/${h.clip}`;
  $("films").innerHTML = HERO.map(h => `<video${h.lift ? ' class="lift"' : ""} data-src="${cutOf(h)}.mp4" data-poster="${cutOf(h)}.webp" muted playsinline preload="none"></video>`).join("");
  $("tabs").innerHTML = HERO.map((h, i) => `<button type="button" id="tab-${i}" aria-label="${h.tab}">${h.tab}</button>`).join("");
  const films = [...$("films").children], tabs = [...$("tabs").children];
  const load = v => { if (!v.src) { v.src = v.dataset.src; v.preload = "auto"; } };
  const arrived = v => v.buffered.length > 0 && v.buffered.end(v.buffered.length - 1) > v.duration - .3;
  /* A film left before it has arrived stops downloading, so the one on screen gets the whole line */
  const drop = v => setTimeout(() => { if (v !== films[at] && v.src && !arrived(v)) { v.removeAttribute("src"); v.load(); } }, 700);
  const after = () => (at + 1) % films.length;
  const roll = () => {
    const v = films[at], run = near && !held && !busy && !document.hidden;
    clearTimeout(moveOn);
    if (run) {
      load(v); v.muted = true;
      play(v).then(e => { if (e?.name === "NotAllowedError" && v === films[at]) { tabs[at].style.setProperty("--p", 1); moveOn = setTimeout(() => show(after()), 5000); } });
    } else v.pause();
    if (near && !rolling) { rolling = true; requestAnimationFrame(tick); }
    $("hold").classList.toggle("held", held);
    $("hold").setAttribute("aria-label", held ? "Play the opening films" : "Pause the opening films");
  };
  /* Black text while a white film, or a white stretch of one, is on */
  const white = () => { const h = HERO[at], l = tall.matches && h.tallLight || h.light, t = films[at].currentTime; return Array.isArray(l) ? l.some(([a, b]) => t >= a && t < b) : !!l; };
  const header = () => {
    const past = scrollY > $("hero").offsetHeight - 60, l = white();
    document.body.classList.toggle("past", past);
    document.body.classList.toggle("light", l && !past);
    $("hero").classList.toggle("light", l);
    if (past) sketch();
  };
  /* Letter by letter: read the frame under each caption letter and button, pick black or white */
  const letters = el => { el.innerHTML = [...el.childNodes].map(n => n.nodeType === 3 ? [...n.data].map(c => `<i>${c}</i>`).join("") : `<em>${[...n.textContent].map(c => `<i>${c}</i>`).join("")}</em>`).join(""); };
  const pad = document.createElement("canvas"), pen = pad.getContext("2d", { willReadFrequently: true });
  let spots = [], last = 0, W = 192, H = 108;
  /* Where a box on the page falls on the small copy of the frame, 192 by 108 or, for an upright film, 108 wide */
  const onto = () => {
    const box = $("hero").getBoundingClientRect(), k = Math.max(box.width / W, box.height / H);
    const dx = (box.width / k - W) / 2, dy = (box.height / k - H) / 2 - (HERO[at].lift && !tall.matches ? .17 * box.height / k : 0);
    return (l, t, w, h) => [Math.round((l - box.left) / k - dx), Math.round((t - box.top) / k - dy), Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))];
  };
  const locate = () => {
    const on = !!HERO[at].ink, v = films[at];
    [W, H] = tall.matches ? [108, Math.round(108 * (v.videoHeight / v.videoWidth || 1.5))] : [192, 108];
    pad.width = W; pad.height = H;
    const to = onto();
    $("hero").classList.toggle("ink", on);
    spots = on ? [...document.querySelectorAll(".slate i, .slate button")].map(el => { const r = el.getBoundingClientRect(); return [el, ...to(r.left, r.top, r.width, r.height)]; }) : [];
  };
  /* The signature turns black over a pale frame and white over a dark one.
     Over a film made of type it does so in eleven slices, about one a letter. */
  const sign = $("sign"), slices = Array(11).fill("#fff");
  const sketch = bright => {
    if (document.body.classList.contains("past")) slices.fill("#fff");
    else if (!bright) slices.fill(white() ? "#000" : "#fff");
    else {
      const r = sign.getBoundingClientRect(), to = onto(), n = HERO[at].ink ? 11 : 1, pale = HERO[at].ink ? 150 : 172;
      for (let i = 0; i < n; i++) { const l = bright(...to(r.left + r.width * i / n, r.top, r.width / n, r.height)); if (slices[i] === "#fff" ? l > pale : l < pale - 25) slices[i] = slices[i] === "#fff" ? "#000" : "#fff"; }
      if (n === 1) slices.fill(slices[0]);
    }
    const flat = slices.every(c => c === slices[0]);
    sign.style.background = flat ? slices[0] : `linear-gradient(90deg, ${slices.map((c, i) => `${c} ${i / .11}% ${(i + 1) / .11}%`).join(", ")})`;
  };
  const ink = now => {
    if (now - last < (spots.length ? 80 : 240) || films[at].readyState < 2) return;
    last = now;
    try {
      pen.drawImage(films[at], 0, 0, W, H);
      const px = pen.getImageData(0, 0, W, H).data;
      const bright = (x, y, w, h) => {
        let sum = 0, n = 0;
        for (let b = Math.max(0, y); b < Math.min(H, y + h); b++) for (let a = Math.max(0, x); a < Math.min(W, x + w); a++) { const p = (b * W + a) * 4; sum += px[p] * .3 + px[p + 1] * .59 + px[p + 2] * .11; n++; }
        return sum / (n || 1);
      };
      sketch(bright);
      for (const [el, ...at] of spots) {
        const l = bright(...at), was = el.classList.contains("w");
        if (was ? l > 150 : l < 125) el.classList.toggle("w");
      }
    } catch { spots = []; $("hero").classList.remove("ink"); sketch(); }
  };
  [...tabs, $("h-watch")].forEach(letters);
  addEventListener("scroll", header, { passive: true });
  addEventListener("resize", () => locate());
  const show = i => {
    at = i;
    const h = HERO[i], v = films[i];
    [i, after()].forEach(n => dress(films[n]));
    films.forEach((f, n) => { f.classList.toggle("on", n === i); if (n !== i) { f.pause(); drop(f); } });
    tabs.forEach((t, n) => { t.setAttribute("aria-pressed", n === i); t.style.setProperty("--p", calm && n === i ? 1 : 0); });
    if (v.src) v.currentTime = 0;
    $("h-title").textContent = h.title || "";
    $("h-sub").textContent = h.sub || "";
    $("h-kind").textContent = h.kind || "";
    $("h-year").textContent = h.year || "";
    $("h-watch").hidden = !h.film;
    header();
    const side = $("tabs");
    if (side.scrollWidth > side.clientWidth) side.scrollTo({ left: tabs[i].offsetLeft - 20, behavior: calm ? "auto" : "smooth" });
    if (h.ink) [$("h-title"), $("h-sub"), $("h-kind"), $("h-year")].forEach(letters);
    locate();
    roll();
  };
  const tick = now => {
    const v = films[at], all = v.duration;
    if (!near) { rolling = false; return; }
    if (all) {
      if (!calm && !v.paused) tabs[at].style.setProperty("--p", v.currentTime / all);
      /* The next film waits until this one has arrived, so they never share a slow line */
      if (!v.paused && (arrived(v) || all - v.currentTime < 2)) load(films[after()]);
      if (Array.isArray(HERO[at].light) && white() !== $("hero").classList.contains("light")) header();
    }
    ink(now);
    requestAnimationFrame(tick);
  };
  films.forEach((v, i) => {
    v.addEventListener("ended", () => { if (i === at) show(after()); });
    v.addEventListener("loadedmetadata", () => { if (i === at) locate(); });
  });
  /* A finger swipes to the next film or the one before */
  let down;
  $("hero").addEventListener("touchstart", e => { down = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  $("hero").addEventListener("touchend", e => {
    const up = e.changedTouches[0], x = down ? up.clientX - down.clientX : 0;
    if (Math.abs(x) > 45 && Math.abs(x) > 1.6 * Math.abs(up.clientY - down.clientY)) show((at + (x < 0 ? 1 : films.length - 1)) % films.length);
    down = null;
  }, { passive: true });
  /* Turning the phone swaps the upright cuts for the wide ones, and back */
  tall.addEventListener("change", () => {
    films.forEach((v, i) => { const c = cutOf(HERO[i]); v.dataset.src = `${c}.mp4`; v.dataset.poster = `${c}.webp`; v.removeAttribute("poster"); if (v.src) { v.removeAttribute("src"); v.load(); } });
    show(at);
  });
  tabs.forEach((t, i) => t.addEventListener("click", () => { held = calm; show(i); }));
  $("hold").addEventListener("click", () => { held = !held; roll(); });
  $("h-watch").addEventListener("click", () => open(HERO[at].film));
  document.addEventListener("visibilitychange", roll);

  /* 2. Who am I */
  $("ring").innerHTML = RING.map(([f, a, d, t, s, o], i) => `<span style="--a:${a}deg;--d:${d};--s:${s};--x:${[20, -16, 12, -22][i % 4]}px;--y:${[-14, 22, 17, -20, 12][i % 5]}px;--w:${7 + i * 5 % 6}s;opacity:${o}"><b><img loading="lazy" src="photos/ring/${f}.webp" alt="" style="--t:${t}deg"></b></span>`).join("");
  $("jobs").innerHTML = JOBS.map(([role, name, href, mark, when]) => `<li><img loading="lazy" src="photos/work/${mark}" alt=""><div><b>${role}</b><a href="${href}">${name}</a></div>${when ? `<small>${when}</small>` : ""}</li>`).join("");

  /* 3. What I do */
  const camera = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.2"/><path d="M17.2 6.8h.01"/></svg>`;
  $("docs").innerHTML = DOCS.map((k, i) => {
    const f = FILMS[k];
    return `<div class="flip${calm ? "" : " turned"}" style="--n:${i}"><div class="flipper"><div class="lens" aria-hidden="true">${glow(`${clip(k)}.webp`)}${f.still ? `<img class="on" loading="lazy" src="${clip(k)}.webp" alt="">` : film(k).replace("<video", '<video class="on"')}<span>${f.name}</span></div><a class="lens rear" href="${f.insta || PROFILE}">${glow(`${clip(k)}.webp`)}${camera}<small>${f.name}</small><b>Check on Instagram</b></a></div></div>`;
  }).join("");
  /* A mouse or the Tab key turns a card in CSS. A finger taps it over, then taps the link. */
  const cards = [...$("docs").children], mouse = matchMedia("(hover: hover)");
  document.addEventListener("click", e => {
    if (mouse.matches && e.pointerType !== "touch") return;
    const card = e.target.closest?.(".flip");
    if (card && !card.classList.contains("on")) e.preventDefault();
    else if (card) return;
    cards.forEach(c => c.classList.toggle("on", c === card));
  });
  const arrive = new IntersectionObserver(es => es.forEach(({ target: c, isIntersecting: on }) => { if (on) { arrive.unobserve(c); setTimeout(() => c.classList.remove("turned"), 250 + c.style.getPropertyValue("--n") % 3 * 160); } }), { threshold: .35 });
  cards.forEach(c => arrive.observe(c));
  const run = LOGOS.map(([f, name, h]) => `<li><img fetchpriority="low" src="photos/logos/${f}" alt="${name}" style="height:${h}px"></li>`).join("");
  $("belt").innerHTML = `<ul>${run}</ul>` + (calm ? "" : `<ul aria-hidden="true">${run.replace(/alt="[^"]*"/g, 'alt=""')}</ul>`);

  /* Films play only while they are on screen */
  const seen = new Set();
  const cue = v => {
    if (!seen.has(v) || calm || busy || "off" in v.dataset) return v.pause();
    if (!v.src) v.src = v.dataset.src;
    v.muted = true;
    play(v);
  };
  /* A film flicked past is left alone: it has to stay on screen a moment to be fetched */
  const watch = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => { on ? seen.add(v) : seen.delete(v); on && !v.src ? setTimeout(cue, 140, v) : cue(v); }), { rootMargin: "100px" });

  /* One frame, many films: pointing at a name, or pressing it, changes the film.
     The old film stays until the new one has a picture, then the new one fades
     in on top of it, so the frame is never empty. */
  const picker = (stage, buttons, keys, done) => {
    const made = {}, lens = stage.matches(".lens");
    let now = -1, top = 1, tidy, wait;
    const make = k => {
      if (!made[k]) {
        stage.insertAdjacentHTML("beforeend", (lens ? glow(`${clip(k)}.webp`) : "") + film(k));
        const els = [...stage.children].slice(lens ? -2 : -1), v = els.at(-1);
        made[k] = { els, v, z: 0, on: false };
        v.dataset.off = "";
        watch.observe(v); dresser.observe(v);
      }
      return made[k];
    };
    const fetchFilm = v => { if (!v.src) { v.preload = "auto"; v.src = v.dataset.src; } };
    /* Ready means the film has a frame, or, on a slow line, its still has arrived */
    const still = v => { const i = new Image(); i.src = v.dataset.poster; return i.decode().catch(() => {}); };
    const picture = v => calm ? still(v) : v.readyState > 1 ? null : new Promise(r => { v.addEventListener("loadeddata", r, { once: true }); setTimeout(() => still(v).then(r), 1500); });
    const light = (m, on) => { m.on = on; m.els.forEach(el => el.classList.toggle("on", on)); };
    const rest = () => Object.values(made).forEach(m => { if (!m.on) { m.v.dataset.off = ""; m.v.pause(); } });
    /* The films either side load early, so they are ready when the mouse gets there */
    const warm = () => { if (!calm && matchMedia("(hover: hover)").matches) [now + 1, now - 1].forEach(n => { if (keys[n]) fetchFilm(make(keys[n]).v); }); };
    const set = async i => {
      if (i === now) return;
      const k = keys[i], f = FILMS[k], opening = now < 0, m = make(k);
      now = i;
      buttons.forEach((b, n) => b.setAttribute("aria-pressed", n === i));
      const row = buttons[i].closest("[role=group]"), b = buttons[i].getBoundingClientRect(), r = row.getBoundingClientRect();
      if (!opening && row.scrollWidth > row.clientWidth) row.scrollBy({ left: b.left + b.width / 2 - r.left - r.width / 2, behavior: calm ? "auto" : "smooth" });
      stage.dataset.film = k;
      stage.setAttribute("aria-label", `Watch ${f.name}`);
      done(f);
      delete m.v.dataset.off;
      if (!opening) { if (!calm) fetchFilm(m.v); cue(m.v); await picture(m.v); if (now !== i) return; }
      stage.classList.toggle("wide", !!f.wide);
      stage.classList.toggle("post", !!f.post);
      clearTimeout(tidy);
      Object.values(made).filter(o => o.on && o !== m).sort((a, b) => b.z - a.z).slice(1).forEach(o => o.v.pause());   /* covered already */
      if (m.on) Object.values(made).forEach(o => { if (o.z > m.z) light(o, false); });   /* back to one still underneath */
      else { m.z = ++top; m.v.style.zIndex = m.z; void m.v.offsetWidth; light(m, true); }
      tidy = setTimeout(() => { Object.values(made).forEach(o => { if (o !== m) light(o, false); }); rest(); }, 600);
      if (!opening) warm();
    };
    buttons.forEach((b, i) => {
      b.addEventListener("click", () => set(i));
      b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") wait = setTimeout(set, 110, i); });
      b.addEventListener("pointerleave", () => clearTimeout(wait));
    });
    set(0);
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); warm(); } }).observe(stage);
  };
  $("names").innerHTML = SHELF.map(([group, keys]) => `<div class="g-${group.toLowerCase()}"><small>${group}</small>${keys.map(k => `<button type="button" id="name-${k}">${FILMS[k].name}</button>`).join("")}</div>`).join("");
  picker($("stage"), [...$("names").querySelectorAll("button")], SHELF.flatMap(s => s[1]), f => { $("stage-note").textContent = f.text; });
  $("eps").innerHTML = EPISODES.map(k => `<button type="button" id="ep-${k}">${FILMS[k].place}</button>`).join("");
  picker($("ep-film"), [...$("eps").children], EPISODES, f => { $("ep-text").textContent = `${f.name}. ${f.text}`; });

  /* 4. Current work */
  const plate = k => `<button type="button" class="frame" data-film="${k}" aria-label="Watch ${FILMS[k].name}">${film(k)}</button><figcaption>${FILMS[k].name}</figcaption>`;
  $("lead").innerHTML = plate(SCHOOL_LEAD);
  $("rail").innerHTML = SCHOOL.map(k => `<figure>${plate(k)}</figure>`).join("");
  const slide = d => $("rail").scrollBy({ left: d * $("rail").clientWidth * .7, behavior: calm ? "auto" : "smooth" });
  $("prev").addEventListener("click", () => slide(-1));
  $("next").addEventListener("click", () => slide(1));
  const ends = () => { const r = $("rail"); $("prev").disabled = r.scrollLeft < 8; $("next").disabled = r.scrollLeft + r.clientWidth > r.scrollWidth - 8; };
  $("rail").addEventListener("scroll", ends, { passive: true });
  addEventListener("resize", ends);

  document.querySelectorAll("video[data-src]").forEach(v => { if (!films.includes(v)) { watch.observe(v); dresser.observe(v); } });
  new IntersectionObserver(([e]) => { near = e.isIntersecting; roll(); }).observe($("hero"));
  /* Whatever moves by itself rests while it is off screen */
  const rest = new IntersectionObserver(es => es.forEach(({ target: t, isIntersecting: on }) => t.classList.toggle("rest", !on)));
  document.querySelectorAll(".sky, .belt, .deck").forEach(t => rest.observe(t));

  /* The player: a whole film, with sound */
  const box = $("player"), big = $("p-video");
  const quiet = on => { busy = on; seen.forEach(cue); roll(); };
  const open = k => {
    const f = FILMS[k];
    box.classList.toggle("wide", !!f.wide);
    box.classList.toggle("post", !!f.post);
    big.poster = `${clip(k)}.webp`;
    big.src = `media/full/${k}.mp4`;
    $("p-name").textContent = f.name;
    $("p-tag").textContent = f.tag;
    $("p-text").textContent = f.text || "";
    $("p-links").innerHTML = (f.links || []).map(link).join("");
    quiet(true);
    stop();
    box.showModal();
    big.play().catch(() => {});
  };
  document.addEventListener("click", e => { const b = e.target.closest("[data-film]"); if (b) open(b.dataset.film); });
  $("p-close").addEventListener("click", () => box.close());
  box.addEventListener("click", e => { if (e.target === box) box.close(); });
  box.addEventListener("close", () => { big.pause(); big.removeAttribute("src"); big.load(); quiet(false); });

  /* Footer */
  $("lists").innerHTML = PLAYLISTS.map((p, i) => `<li><button type="button" data-list="${i}" aria-haspopup="dialog">${p.name}<span>${p.count} videos</span></button></li>`).join("");
  const sheet = $("list"), safe = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
  const still = id => `<img src="photos/lists/${id}.jpg" alt="">`;
  $("lists").addEventListener("click", e => {
    const p = PLAYLISTS[e.target.closest("[data-list]")?.dataset.list];
    if (!p) return;
    $("sheet").href = `https://www.youtube.com/playlist?list=${p.id}`;
    $("sheet").innerHTML = `${glow(`photos/lists/${p.videos[0][0]}.jpg`)}<div class="cover"><span class="pic">${still(p.videos[0][0])}<s><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>Play all</s></span><h2>${p.name}</h2><p>Playlist, ${p.count} videos</p><p class="go">Open on YouTube <span aria-hidden="true">↗</span></p></div><ol>${p.videos.map(([id, title, by, long]) => `<li><span class="pic">${still(id)}<s>${long}</s></span><span><b>${safe(title)}</b><small>${safe(by)}</small></span></li>`).join("")}</ol>`;
    quiet(true);
    sheet.showModal();
  });
  $("l-close").addEventListener("click", () => sheet.close());
  sheet.addEventListener("click", e => { if (e.target === sheet) sheet.close(); });
  sheet.addEventListener("close", () => quiet(false));
  $("polaroids").innerHTML = POLAROIDS.map(([f, alt, x, y, r, z]) => `<figure style="--x:${x};--y:${y};--r:${r}deg;z-index:${z}"><img loading="lazy" src="photos/polaroid/${f}.webp" alt="${alt}"></figure>`).join("");
  $("mix").href = MIX.href;
  $("mix").querySelector("b").textContent = MIX.name;

  /* The turntable. It plays Spotify's own 30-second previews of the playlist. */
  const deck = $("deck"), seek = $("seek"), vol = $("vol"), sound = new Audio();
  sound.preload = "none";
  sound.preservesPitch = false;
  let cut = 0, along = 0, live = null, heard = null, idle, on = false, touched = false, deaf = false, speed = 1, slow;
  const fill = r => r.style.setProperty("--v", `${(r.value - r.min) / (r.max - r.min) * 100}%`);
  /* The arm: 4 degrees is its rest, 23 the first groove, 51 the last */
  const needle = p => $("arm").style.setProperty("--arm", `${p == null ? 4 : 23 + 28 * p}deg`);
  /* A real platter takes a moment to reach speed, and to stop */
  const turn = to => {
    cancelAnimationFrame(slow);
    const all = $("platter").getAnimations({ subtree: true }).filter(a => a.animationName === "spin"), from = all[0]?.playbackRate ?? 0, t0 = performance.now();
    const step = t => { const k = Math.min(1, Math.max(0, (t - t0) / 900)); all.forEach(a => { a.playbackRate = from + (to - from) * k * (2 - k); }); if (k < 1) slow = requestAnimationFrame(step); };
    if (all.length) step(t0);
  };
  const first = TRACKS[0];
  /* Tuhin's song is on the deck and nobody has paused it */
  const airing = () => !!live?.on && !touched;
  /* The time so far and the length: the whole song when it is Tuhin's, 30 seconds for a preview */
  const clock = () => {
    const all = live ? Math.floor(live.len / 1000) : Math.round(sound.src === TRACKS[cut].src && sound.duration || 30);
    const [now, end] = [Math.min(all, along * (live ? live.len / 1000 : all)), all].map(t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`);
    $("t-now").textContent = now; $("t-all").textContent = end;
    seek.setAttribute("aria-valuetext", `${now} of ${end}`);
  };
  const face = () => {
    const s = live || TRACKS[cut];
    $("song").href = `https://open.spotify.com/track/${s.id}`;
    $("song-art").src = s.art || `photos/mix/${s.id}.jpg`;
    $("song-title").textContent = s.title;
    $("song-artist").textContent = s.artist;
    $("song-label").textContent = deaf && on ? "No sound in this window. Hear it on Spotify" : s.id === heard?.id ? heard.on ? "Listening now" : "Last played" : s.began || heard && s === first ? "Played earlier" : s === first ? "Last played" : `From ${MIX.name}`;
    const going = on || airing();
    deck.classList.toggle("playing", going && !(deaf && on));
    seek.disabled = !!live;
    clock();
    $("play").innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${going ? "M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" : "M8 4.500v15L19.500 12z"}"/></svg>`;
    $("play").setAttribute("aria-label", going ? "Pause" : "Play");
    $("start").setAttribute("aria-pressed", going);
  };
  const mark = p => { along = p; needle(p); seek.value = p * 1000; fill(seek); clock(); };
  const place = () => Math.min(1, (Date.now() - live.began) / live.len);
  const tune = () => { live = heard; face(); live.on ? mark(place()) : (mark(0), needle(null)); };
  /* Twenty seconds after a viewer stops the record, Tuhin's song comes back */
  const settle = () => {
    face(); turn(on || !touched ? speed : 0);
    clearTimeout(idle);
    if (touched && !on) idle = setTimeout(() => { if (heard) { touched = false; tune(); turn(speed); } }, 20000);
  };
  /* A viewer who presses play hears the preview of the song on the deck */
  const lift = () => {
    if (!live) return;
    const i = TRACKS.findIndex(t => t.id === live.id);
    if (i < 0 && live.src) { if (TRACKS[0] !== first) TRACKS.shift(); TRACKS.unshift(live); }
    cut = Math.max(0, i); live = null;
  };
  const start = async () => {
    lift();
    const { src } = TRACKS[cut];
    touched = on = true;
    if (sound.src !== src) { sound.src = src; sound.defaultPlaybackRate = sound.playbackRate = speed; mark(0); }
    settle();
    try { await sound.play(); deaf = false; } catch (e) { if (e.name === "AbortError") return; deaf = e.name !== "NotAllowedError"; on = deaf; }
    settle();
  };
  const stop = () => { if (!on) return; on = false; sound.pause(); settle(); };
  const flip = () => on ? stop() : start();
  /* Pause stops Tuhin's song on the deck. Play then lets the viewer hear it. */
  const press = () => { if (airing()) { touched = true; settle(); } else flip(); };
  const go = d => {
    lift(); touched = true;
    cut = (cut + d + TRACKS.length) % TRACKS.length;
    sound.pause();
    mark(0); needle(null);
    on ? start() : settle();
  };
  $("play").addEventListener("click", press);
  $("start").addEventListener("click", press);
  $("platter").addEventListener("click", flip);
  $("skip").addEventListener("click", () => go(1));
  $("back").addEventListener("click", () => { if (sound.currentTime > 3 && on) { sound.currentTime = 0; mark(0); } else go(-1); });
  sound.addEventListener("ended", () => go(1));
  sound.addEventListener("timeupdate", () => { if (sound.duration && !sound.paused) mark(sound.currentTime / sound.duration); });
  seek.addEventListener("input", () => { if (sound.src === TRACKS[cut].src && sound.duration) { mark(seek.value / 1000); sound.currentTime = along * sound.duration; } else mark(0); });
  sound.addEventListener("durationchange", clock);
  const loud = () => { sound.volume = vol.value / 100; sound.muted = vol.value === "0"; fill(vol); };
  vol.addEventListener("input", loud);
  [["rpm-33", 1], ["rpm-45", 1.35]].forEach(([id, rate]) => $(id).addEventListener("click", () => {
    speed = sound.playbackRate = sound.defaultPlaybackRate = rate;
    ["rpm-33", "rpm-45"].forEach(n => $(n).setAttribute("aria-pressed", n === id));
    if (on || !touched) turn(speed);
  }));
  /* An iPhone keeps the volume to its own buttons, so the slider goes */
  sound.volume = .5;
  deck.classList.toggle("fixed", sound.volume !== .5);
  loud(); fill(seek); needle(null); face();

  /* Until a viewer touches the deck, it shows what is playing on Tuhin's Spotify.
     It asks only while the deck is close to the screen. */
  let from = location.hostname === "subhratuhinn.github.io" ? PLAYING : "", close = false, asking = false, next;
  try { from = sessionStorage.playingFrom || from; } catch { /* storage is off */ }
  const listen = async () => {
    clearTimeout(next);
    if (!from || !close || document.hidden || asking) return;
    asking = true;
    let wait = 30000;
    try {
      const r = await fetch(from), s = await r.json();
      if (r.ok && !s.id) from = "";                /* not connected: keep the first record */
      if (r.ok && s.id) {
        heard = { ...s, began: Date.now() - s.ms };
        if (!touched) tune(); else face();
        wait = s.on ? Math.min(5000, Math.max(1000, s.len - s.ms + 900)) : 10000;
      }
    } catch { /* no signal: keep what is on the deck and ask again */ }
    asking = false;
    next = setTimeout(listen, wait);
  };
  new IntersectionObserver(([e]) => { close = e.isIntersecting; if (close) deck.parentNode.classList.add("lit"); listen(); }, { rootMargin: "600px 0px" }).observe(deck);
  document.addEventListener("visibilitychange", listen);
  setInterval(() => { if (airing() && close) mark(place()); }, 500);

  ends();
  show(0);
}
