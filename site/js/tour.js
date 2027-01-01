// Visite guidée : la page s'assombrit autour de l'élément présenté, une bulle l'explique. Chapitres courts et
// indépendants (tour-steps.js), jamais lancés d'office. L'élément éclairé reste utilisable ; rien n'est obligatoire :
// on passe, on met en pause (Échap) ou on quitte à tout moment, et la visite reprend où elle en était.
// Ouverture depuis le reste du site : événements `tour:open` (sommaire) et `tour:start` (detail : chapitre).
import { html, useEffect, useLayoutEffect, useRef, useState } from "../vendor/preact-htm.js";
import { plural, useSetting } from "./ui.js";
import { Compass } from "./art.js";
import CHAPTERS from "./tour-steps.js";

const GAP = 14; // entre l'élément, la bulle et les bords
const PAD = 8; // autour de l'élément éclairé
const MOVE = 380; // glissement de la lumière d'une étape à l'autre (ms)
const ARRIVAL = 6000; // temps laissé à une page pour s'afficher
const NONE = { done: {}, at: {}, invited: false };

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow = () => matchMedia("(max-width: 900px)").matches;
const pageOf = () => (location.hash.split("?")[0].replace(/\/$/, "") || "#").replace(/^#$/, "#/");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isDirty = (file) => !!file?.docs.some((d) => d.dirty.length);
const chapterOf = (id) => CHAPTERS.find((c) => c.id === id);

export const openTour = () => window.dispatchEvent(new Event("tour:open"));
export const startTour = (id) => window.dispatchEvent(new CustomEvent("tour:start", { detail: id }));

const atSea = () => document.documentElement.classList.contains("fishing-open");
const visible = (node) => !!node && node.getClientRects().length > 0;
function findTarget(step) {
  for (const selector of [].concat(step.target || [])) {
    const node = document.querySelector(selector);
    if (visible(node)) return node;
  }
  return null;
}

// Haut de la zone libre : sous la barre du menu (écran étroit) et la barre collante de l'éditeur.
function topEdge(target) {
  const side = document.querySelector(".side-top"), bar = document.querySelector(".toolbar");
  let top = 0;
  if (narrow() && side && !target?.closest(".site-side")) top = Math.max(0, side.getBoundingClientRect().bottom);
  if (bar && !atSea() && !bar.contains(target) && getComputedStyle(bar).position === "sticky") top = Math.max(top, bar.getBoundingClientRect().height);
  return top;
}

// Amène l'élément à l'écran en gardant la place de la bulle à côté.
function bringIntoView(target, bubble) {
  if (atSea()) return; // la page est roulée, rien à faire défiler
  if (target.closest(".site-side")) { target.scrollIntoView({ block: "nearest" }); return; }
  const r = target.getBoundingClientRect(), head = topEdge(target) + GAP + PAD, room = innerHeight - head;
  if (target.closest(".toolbar") && r.top >= 0 && r.bottom < innerHeight) return;
  const spare = room - r.height - bubble.offsetHeight - 3 * GAP;
  const top = head + (narrow() ? 0 : Math.max(0, spare / 2));
  scrollBy({ top: r.top - top, behavior: reduced() ? "auto" : "smooth" });
}

// Zone éclairée et place de la bulle. Élément plus grand que l'écran : sa partie haute est éclairée, la bulle dessous.
function layout(target, bubble, step) {
  const w = document.documentElement.clientWidth, h = innerHeight, bw = bubble.offsetWidth, bh = bubble.offsetHeight;
  // Pêche : toute la mer est éclairée, la bulle se range à droite, au-dessus du bouton de la ligne, ou sur le tableau de bord en écran étroit.
  if (step.sea) {
    const hud = document.querySelector(".fishing-hud")?.getBoundingClientRect(), bar = document.querySelector(".fishing-actions")?.getBoundingClientRect();
    const side = document.querySelector(".site-side").getBoundingClientRect();
    if (hud && bar) {
      const hole = { l: narrow() ? 2 : side.right + 2, t: hud.bottom + 4, r: w - 2, b: h - 2 };
      return { hole, left: w - bw - GAP, top: narrow() ? side.bottom + GAP : bar.top - bh - GAP };
    }
  }
  const center = { left: (w - bw) / 2, top: Math.max(GAP, (h - bh) / 2) };
  if (!target) return { hole: null, ...center };
  const r = target.getBoundingClientRect(), min = topEdge(target) + 2;
  const hole = { l: Math.max(2, r.left - PAD), t: Math.max(min, r.top - PAD), r: Math.min(w - 2, r.right + PAD), b: Math.min(h - 2, r.bottom + PAD) };
  // Sorti de l'écran (le visiteur a fait défiler la page) : bulle en bas, avec un bouton pour y revenir.
  if (hole.b - hole.t < 24 || hole.r - hole.l < 8) return { hole: null, lost: true, left: center.left, top: h - bh - GAP };
  const clampX = (x) => Math.min(Math.max(GAP, x), w - bw - GAP);
  const clampY = (y) => Math.min(Math.max(GAP, y), h - bh - GAP);
  const x = clampX((hole.l + hole.r) / 2 - bw / 2);
  if (h - hole.b >= bh + 2 * GAP) return { hole, left: x, top: hole.b + GAP };
  if (w - hole.r >= bw + 2 * GAP) return { hole, left: hole.r + GAP, top: clampY(hole.t) };
  if (hole.l >= bw + 2 * GAP) return { hole, left: hole.l - bw - GAP, top: clampY(hole.t) };
  if (hole.t - min >= bh + 2 * GAP) return { hole, left: x, top: hole.t - bh - GAP };
  hole.b = Math.max(hole.t + 48, h - bh - 2 * GAP);
  return { hole, left: x, top: h - bh - GAP };
}

const holePath = ({ l, t, r, b }) => {
  const c = Math.min(12, (r - l) / 2, (b - t) / 2);
  return `M${l + c} ${t}H${r - c}A${c} ${c} 0 0 1 ${r} ${t + c}V${b - c}A${c} ${c} 0 0 1 ${r - c} ${b}H${l + c}A${c} ${c} 0 0 1 ${l} ${b - c}V${t + c}A${c} ${c} 0 0 1 ${l + c} ${t}Z`;
};

export function Tour({ fishing, setFishing, page, file, createYaml, closeFile }) {
  const [saved, setSaved] = useSetting("tour", NONE);
  // null : rien d'ouvert ; menu : sommaire ; run, pause, end : chapitre `id`, étape `i`.
  const [view, setView] = useState(null);
  const ctx = useRef(null);
  ctx.current = { fishing, setFishing, file, createYaml, closeFile, saved, view };

  const save = (patch) => setSaved({ ...ctx.current.saved, ...patch });
  // Changer de page ou refermer le YAML ferait perdre des modifications : on demande avant.
  const mayLeave = (step) => step.editor || step.fishing || !isDirty(ctx.current.file)
    || confirm("Votre YAML a des modifications non téléchargées : elles seront perdues si la visite continue. Continuer ?");

  const go = (id, i) => {
    const chapter = chapterOf(id);
    if (i >= chapter.steps.length) {
      save({ done: { ...ctx.current.saved.done, [id]: true }, at: { ...ctx.current.saved.at, [id]: 0 } });
      setView({ mode: "end", id, i: chapter.steps.length - 1 });
      return;
    }
    if (!mayLeave(chapter.steps[i])) return;
    save({ invited: true, at: { ...ctx.current.saved.at, [id]: i } });
    setView({ mode: "run", id, i });
  };
  const start = (id, from = 0) => {
    const chapter = chapterOf(id);
    if (!chapter) return;
    // Un YAML est déjà ouvert : le chapitre de l'éditeur s'appuie dessus.
    const first = id === "yaml" && !from && ctx.current.file ? chapter.steps.findIndex((s) => s.editor) : from;
    if (!from) chapter.start?.();
    go(id, first);
  };

  useEffect(() => {
    const open = () => setView({ mode: "menu" });
    const begin = (e) => start(e.detail);
    window.addEventListener("tour:open", open);
    window.addEventListener("tour:start", begin);
    return () => { window.removeEventListener("tour:open", open); window.removeEventListener("tour:start", begin); };
  }, []);

  // Pêche au large : la visite attend le retour de la page, sauf le chapitre qui en parle.
  if (fishing && !(["run", "pause"].includes(view?.mode) && chapterOf(view.id).steps.some((s) => s.fishing))) return null;
  if (view?.mode === "menu") {
    return html`<${TourMenu} page=${page} saved=${saved} onStart=${start} onClose=${() => { save({ invited: true }); setView(null); }} />`;
  }
  if (view?.mode === "run") {
    const chapter = chapterOf(view.id);
    return html`<${Step} chapter=${chapter} i=${view.i} ctx=${ctx} go=${(i) => go(view.id, i)}
      onPause=${() => setView({ ...view, mode: "pause" })} onQuit=${() => setView(null)} />`;
  }
  if (view?.mode === "pause") {
    const chapter = chapterOf(view.id);
    return html`<div class="tour-pill" role="status">
      <span>Visite en pause : <strong>${chapter.title}</strong>, étape ${view.i + 1} / ${chapter.steps.length}</span>
      <button type="button" class="small" onClick=${() => go(view.id, view.i)}>Reprendre</button>
      <button type="button" class="ghost small" onClick=${() => setView(null)}>Quitter</button>
    </div>`;
  }
  if (view?.mode === "end") {
    const at = CHAPTERS.findIndex((c) => c.id === view.id);
    const next = [...CHAPTERS.slice(at), ...CHAPTERS].find((c) => !saved.done[c.id]);
    return html`<${ChapterEnd} chapter=${chapterOf(view.id)} next=${next} onStart=${start}
      onMenu=${() => setView({ mode: "menu" })} onClose=${() => setView(null)} />`;
  }
  if (page === "home" && !saved.invited) {
    return html`<aside class="tour-invite" aria-label="Visite guidée">
      <${Compass} class="tour-compass" />
      <div class="stack">
        <strong>Première visite ?</strong>
        <p>Une visite guidée montre quoi faire, pas à pas. Vous pouvez l'arrêter quand vous voulez.</p>
        <div class="row">
          <button type="button" class="small" onClick=${() => start(CHAPTERS[0].id)}>Commencer</button>
          <button type="button" class="ghost small" onClick=${() => save({ invited: true })}>Non merci</button>
        </div>
      </div>
    </aside>`;
  }
  return null;
}

// Fenêtre au centre (sommaire, fin de chapitre) : Échap ferme, le focus revient où il était.
function Dialog({ label, onClose, children }) {
  const box = useRef(null), close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    const previous = document.activeElement;
    box.current.focus();
    const onKey = (e) => { if (e.key === "Escape") { e.preventDefault(); close.current(); } };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); previous?.focus?.({ preventScroll: true }); };
  }, []);
  return html`<div class="modal tour-modal" onClick=${(e) => e.target === e.currentTarget && onClose()}>
    <div class="tour-dialog" role="dialog" aria-modal="true" aria-label=${label} tabIndex="-1" ref=${box}>${children}</div>
  </div>`;
}

// Chapitre qui parle de la page ouverte, mis en avant dans le sommaire.
const CHAPTER_OF_PAGE = { home: "decouvrir", editor: "yaml", installer: "installer", rooms: "rooms", room: "rooms", example: "rooms", tracker: "partie" };

function TourMenu({ page, saved, onStart, onClose }) {
  const next = CHAPTERS.find((c) => !saved.done[c.id]);
  const count = CHAPTERS.filter((c) => saved.done[c.id]).length;
  return html`<${Dialog} label="Visite guidée" onClose=${onClose}>
    <div class="row full"><h2 class="grow">Visite guidée</h2>
      <button type="button" class="ghost small" onClick=${onClose}>Fermer</button></div>
    <p>Faites les chapitres dans l'ordre que vous voulez.
      ${count > 0 && html` <span class="hint">${count} / ${CHAPTERS.length} chapitres vus.</span>`}</p>
    <ol class="tour-chapters">${CHAPTERS.map((c) => {
      const done = saved.done[c.id], at = saved.at[c.id] || 0;
      return html`<li class=${done ? "done" : ""}>
        <span class="tour-mark" aria-hidden="true">${done ? "✓" : ""}</span>
        <div><strong>${c.title}</strong>
          ${done && html` <span class="badge ok">Vu</span>`}
          ${CHAPTER_OF_PAGE[page] === c.id && html` <span class="badge accent">Cette page</span>`}
          <p class="hint">${c.text} ${plural(c.steps.length, "étape")}.</p></div>
        <button type="button" class=${`small ${c === next ? "" : "ghost"}`} aria-label=${`${at ? "Reprendre" : done ? "Revoir" : "Commencer"} : ${c.title}`}
          onClick=${() => onStart(c.id, at)}>${at ? "Reprendre" : done ? "Revoir" : "Commencer"}</button>
      </li>`;
    })}</ol>
  <//>`;
}

function ChapterEnd({ chapter, next, onStart, onMenu, onClose }) {
  return html`<${Dialog} label="Chapitre terminé" onClose=${onClose}>
    <div class="tour-end">
      <${Compass} class="tour-compass" />
      <h2>${next ? "Chapitre terminé" : "Visite terminée"}</h2>
      <p>${next ? html`Vous avez terminé « ${chapter.title} ».` : "Vous avez vu tous les chapitres."}
        ${" "}La visite reste disponible dans le menu.</p>
      <div class="row">
        ${next && html`<button type="button" onClick=${() => onStart(next.id)}>Suite : ${next.title}</button>`}
        <button type="button" class="ghost" onClick=${onMenu}>Tous les chapitres</button>
        <button type="button" class=${next ? "ghost" : ""} onClick=${onClose}>J'explore seul</button>
      </div>
    </div>
  <//>`;
}

function Step({ chapter, i, ctx, go, onPause, onQuit }) {
  const step = chapter.steps[i];
  const [done, setDone] = useState(false);
  const [lost, setLost] = useState(false);
  const [showing, setShowing] = useState(false);
  const bubble = useRef(null), shade = useRef(null), ring = useRef(null), cursor = useRef(null);
  const lastHole = useRef(null);
  const live = useRef(null);
  live.current = { go, onPause, step, i };

  // Une étape est en place quand sa page est ouverte (et qu'aucun YAML ne la recouvre), ou que l'éditeur est ouvert.
  const inPlace = (s) => (s.fishing ? ctx.current.fishing : ctx.current.fishing ? false
    : s.editor ? !!ctx.current.file : !ctx.current.file && pageOf() === s.page);

  useEffect(() => {
    let alive = true, frame = 0, settled = false, target = null, foundAt = 0, placedAt = 0, offset = 0, isDone = false, isLost = false, focused = false;
    const began = performance.now(), from = lastHole.current;
    setDone(false);
    setLost(false);

    (async () => {
      if (step.fishing) {
        if (!ctx.current.fishing) ctx.current.setFishing(true);
      } else if (!inPlace(step)) {
        ctx.current.setFishing(false);
        const wanted = step.editor ? "#/editeur" : step.page;
        if (pageOf() !== wanted) {
          location.hash = wanted;
          await sleep(60); // le changement d'adresse referme le YAML ouvert : on n'en crée un qu'après
        } else if (!step.editor && ctx.current.file) ctx.current.closeFile();
        if (alive && step.editor && !ctx.current.file) ctx.current.createYaml("A Short Hike");
      }
    })();

    const draw = (now) => {
      if (!alive) return;
      frame = requestAnimationFrame(draw);
      if (!inPlace(step)) {
        if (!settled && now - began < ARRIVAL) return;
        // Le visiteur est allé plus loin par lui-même (YAML créé, fichier déposé) : on l'y rejoint. Sinon, pause.
        const ahead = chapter.steps.findIndex((s, k) => k > i && inPlace(s));
        if (settled && ahead > 0) live.current.go(ahead);
        else live.current.onPause();
        return;
      }
      if (!settled) { settled = true; placedAt = now; step.enter?.(); }
      target = findTarget(step);
      if (target) {
        // Arrivée, ou contenu chargé au-dessus entre-temps : on recadre.
        const y = target.getBoundingClientRect().top + scrollY;
        if (!foundAt || (now - foundAt < 2500 && Math.abs(y - offset) > 40 && !target.closest(".toolbar, .site-side"))) {
          bringIntoView(target, bubble.current);
          foundAt ||= now;
        }
        offset = y;
      }
      if (step.sea) foundAt ||= now;
      const place = layout(target, bubble.current, step);
      const t = reduced() || !from ? 1 : Math.min(1, (now - (foundAt || now)) / MOVE), ease = 1 - (1 - t) ** 3;
      let hole = place.hole;
      if (hole && t < 1) hole = Object.fromEntries(Object.entries(hole).map(([k, v]) => [k, from[k] + (v - from[k]) * ease]));
      // Page pas encore affichée : la lumière reste où elle était.
      if (!hole && !foundAt && from && now - placedAt < 400) hole = from;
      const around = `M0 0H${innerWidth}V${innerHeight}H0Z`;
      shade.current.setAttribute("d", hole ? around + holePath(hole) : around);
      ring.current.setAttribute("d", hole ? holePath(hole) : "");
      bubble.current.style.transform = `translate(${Math.round(place.left)}px, ${Math.round(place.top)}px)`;
      bubble.current.style.visibility = "visible";
      if (!focused) { focused = true; bubble.current.focus({ preventScroll: true }); } // impossible tant que la bulle est masquée
      lastHole.current = hole;
      if (!!place.lost !== isLost) { isLost = !!place.lost; setLost(isLost); }
      // Laisse à la page le temps de se dessiner avant de juger si c'est fait.
      const nowDone = isDone || (!!step.done && now - placedAt > 150 && step.done());
      if (nowDone !== isDone) {
        isDone = nowDone;
        setDone(nowDone);
        // Le résultat agrandit souvent l'élément : on le recadre une fois affiché.
        setTimeout(() => { if (alive && target?.isConnected) bringIntoView(target, bubble.current); }, 250);
      }
      if (nowDone && step.auto) live.current.go(i + 1);
    };
    frame = requestAnimationFrame(draw);
    return () => { alive = false; cancelAnimationFrame(frame); if (settled) step.leave?.(); };
  }, [chapter.id, i]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || document.querySelector(".modal")) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); live.current.onPause(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || !bubble.current?.contains(document.activeElement)) return;
      if (e.key.startsWith("Arrow")) e.stopPropagation(); // à la pêche, les flèches visent
      if (e.key === "ArrowRight") live.current.go(live.current.i + 1);
      if (e.key === "ArrowLeft" && live.current.i > 0 && !live.current.step.noBack) live.current.go(live.current.i - 1);
    };
    window.addEventListener("keydown", onKey, true); // avant les raccourcis de la page
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  // Marge en bas de page (styles.css), pour pouvoir remonter le dernier élément au-dessus de la bulle.
  useEffect(() => {
    document.documentElement.classList.add("tour-on");
    return () => document.documentElement.classList.remove("tour-on");
  }, []);

  // « Montre-moi » : une main se déplace jusqu'au bouton et fait le geste à la place du visiteur.
  const show = async () => {
    const { at, act } = step.show;
    const node = typeof at === "string" ? document.querySelector(at) : at(findTarget(step));
    if (!node) return;
    setShowing(true);
    try {
      const calm = reduced();
      node.scrollIntoView({ block: "nearest" });
      await sleep(60);
      const a = bubble.current.getBoundingClientRect(), b = node.getBoundingClientRect(), hand = cursor.current;
      const end = `translate(${b.left + Math.min(b.width / 2, 120)}px, ${b.top + b.height / 2}px)`;
      hand.style.opacity = 1;
      await hand.animate([{ transform: calm ? end : `translate(${a.left + a.width / 2}px, ${a.top + 20}px)` }, { transform: end }],
        { duration: calm ? 300 : 750, easing: "cubic-bezier(0.45, 0, 0.2, 1)", fill: "forwards" }).finished;
      hand.classList.add("press");
      await sleep(220);
      const wanted = () => live.current.step === step && !!bubble.current;
      if (wanted()) await (act || ((n) => n.click()))(node, ctx.current, wanted);
      await sleep(260);
    } finally {
      if (cursor.current) { cursor.current.classList.remove("press"); cursor.current.style.opacity = 0; }
      setShowing(false);
    }
  };

  // Clic sur la partie sombre : la visite ne se ferme pas par accident, la bulle se signale.
  const nudge = () => !reduced() && bubble.current.firstElementChild.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.03)" }, { transform: "scale(1)" }], { duration: 220 });
  const pending = step.task && !done;
  const last = i === chapter.steps.length - 1;

  return html`<div class="tour">
    <svg class="tour-shade" aria-hidden="true"><path ref=${shade} fill-rule="evenodd" onClick=${nudge} /><path ref=${ring} class="tour-ring" /></svg>
    <div class="tour-place" role="dialog" aria-label=${`Visite guidée, étape ${i + 1} sur ${chapter.steps.length} : ${step.title}`} tabIndex="-1" ref=${bubble}>
      <div class="tour-bubble">
        <div class="tour-head">
          <span>${chapter.title} · ${i + 1} / ${chapter.steps.length}</span>
          <button type="button" class="link" onClick=${onPause} title="Échap">Pause</button>
          <button type="button" class="icon" aria-label="Quitter la visite" title="Quitter la visite" onClick=${onQuit}>✕</button>
        </div>
        <div class="tour-bar" aria-hidden="true"><span style=${`transform: scaleX(${(i + 1) / chapter.steps.length})`}></span></div>
        <h2>${step.title}</h2>
        <p>${step.text}</p>
        ${step.extra?.(ctx.current)}
        ${step.task && html`<p class=${`tour-task ${done ? "done" : ""}`} role="status">
          <span aria-hidden="true">${done ? "✓" : "➜"}</span> ${done ? "C'est fait !" : html`<strong>À vous :</strong> ${step.task[0].toLowerCase() + step.task.slice(1)}.`}</p>`}
        ${lost && html`<button type="button" class="link" onClick=${() => bringIntoView(findTarget(step), bubble.current)}>Revenir à l'élément présenté</button>`}
        <div class="tour-actions">
          ${i > 0 && !step.noBack && html`<button type="button" class="ghost small" onClick=${() => go(i - 1)}>Précédent</button>`}
          <span class="spacer"></span>
          ${pending && step.show && html`<button type="button" class="small" disabled=${showing} onClick=${show}>Montre-moi</button>`}
          <button type="button" class=${`small ${pending ? "ghost" : ""}`} onClick=${() => go(i + 1)}>${pending ? "Passer" : last ? "Terminer" : "Suivant"}</button>
        </div>
      </div>
    </div>
    <svg class="tour-hand" ref=${cursor} viewBox="0 0 32 32" aria-hidden="true"><path d="M4 2l20 12-9 2.5L10 26z" /></svg>
  </div>`;
}
