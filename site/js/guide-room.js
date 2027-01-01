// Room d'exemple (#/rooms/exemple) : une partie fictive à manipuler sans risque, pour voir ce que donne une room de
// l'invitation jusqu'aux objets reçus. Étapes et textes suivent la vraie page (rooms.js), mais tout est inventé et reste
// dans la page : aucun appel au service. La visite guidée (guide.js) s'appuie dessus ; elle se parcourt aussi seule.
import { html, useEffect, useState } from "../vendor/preact-htm.js";

const ME = { pseudo: "Vous", name: "Vous-HK", game: "Hollow Knight", total: 181, done: 12, forecast: "Standard · Normale" };
const FRIENDS = [
  { pseudo: "Sam", name: "Sam-SDV", game: "Stardew Valley", total: 240, done: 31, forecast: "Longue · Normale" },
  { pseudo: "Lou", name: "Lou-Short", game: "A Short Hike", total: 102, done: 20, forecast: "Courte · Facile" },
];
// Ce que « Jouer un moment » fait arriver, dans l'ordre : l'objet attendu de la wishlist vient au deuxième appui.
const EVENTS = [
  { from: 1, to: 2, item: "Golden Feather", kind: "progression" },
  { from: 2, to: 0, item: "Mantis Claw", kind: "progression" },
  { from: 0, to: 1, item: "Greenhouse", kind: "useful" },
  { from: 1, to: 0, item: "Monarch Wings", kind: "progression" },
  { from: 2, to: 1, item: "Progressive Hoe", kind: "useful" },
];
const KINDS = { progression: "★ Progression", useful: "◆ Utile" };
const WISHES = ["Mantis Claw", "Crystal Heart"];

const FRESH = { tab: "joueurs", players: [ME], inviting: false, checked: false, gen: null, online: false, log: [], turn: 0 };
let state = FRESH;
let timers = [];
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  for (const listener of listeners) listener(state);
};
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };

export const exampleRoom = {
  reset() { stopTimers(); set(FRESH); },
  tab(tab) { set({ tab }); },
  // État voulu par une étape de la visite, même si on y arrive sans avoir fait les précédentes.
  ready() {
    if (state.players.length > FRIENDS.length) return;
    stopTimers();
    set({ players: [ME, ...FRIENDS], inviting: false });
  },
  checked() {
    exampleRoom.ready();
    if (!state.checked) set({ checked: true });
  },
  generated() {
    exampleRoom.checked();
    if (state.gen !== "done") { stopTimers(); set({ gen: "done" }); }
  },
  online(tab) {
    if (state.online) { set({ tab }); return; }
    stopTimers();
    set({ players: [ME, ...FRIENDS], inviting: false, checked: true, gen: "done", online: true, tab });
  },
};

function invite() {
  if (state.inviting || state.players.length > 1) return;
  set({ inviting: true });
  FRIENDS.forEach((friend, i) => later(() => set({
    players: [...state.players, friend], inviting: i < FRIENDS.length - 1,
  }), 900 * (i + 1)));
}

function generate() {
  set({ gen: "running" });
  later(() => set({ gen: "done" }), 2200);
}

function play() {
  const event = EVENTS[state.turn % EVENTS.length];
  const gains = state.players.map((_, i) => (i === event.from ? 9 : 4));
  set({
    turn: state.turn + 1,
    players: state.players.map((p, i) => ({ ...p, done: Math.min(p.total, p.done + gains[i]) })),
    log: [{ ...event, id: state.turn }, ...state.log].slice(0, 5),
  });
}

function useExample() {
  const [value, setValue] = useState(state);
  useEffect(() => {
    setValue(state);
    listeners.add(setValue);
    return () => listeners.delete(setValue);
  }, []);
  return value;
}

export function ExampleRoom() {
  const room = useExample();
  const tabs = [
    ["joueurs", `Joueurs (${room.players.length})`],
    ...(room.online ? [["partie", "Progression"], ["wishlist", "Wishlist"]] : []),
    ["hote", "Hôte"],
  ];
  return html`<main class="room example-room">
    <div class="notice row">
      <span class="grow"><strong>Room d'exemple.</strong> Joueurs et partie sont inventés, rien n'est envoyé : essayez tous les boutons.</span>
      <button type="button" class="ghost small" onClick=${exampleRoom.reset}>Recommencer</button>
      <a class="button ghost small" href="#/rooms">Quitter l'exemple</a>
    </div>
    <section class="card room-head">
      <div class="row">
        <h1 class="grow">Async du vendredi</h1>
        <span class="badge accent">Async</span>
        <span class="badge ok">${room.online ? "Partie en ligne" : "Dépôts ouverts"}</span>
      </div>
      <div class="row ex-invite-row">
        <span>Code : <strong class="room-code">EXEMPLE</strong></span>
        <button type="button" class="ghost small ex-invite" disabled=${room.inviting || room.players.length > 1} onClick=${invite}>
          ${room.players.length > FRIENDS.length ? "Amis invités ✓" : room.inviting ? "Vos amis arrivent…" : "Inviter mes amis"}</button>
      </div>
      ${room.online
        ? html`<div class="server-address full"><span class="hint">Se connecter à</span>
            <strong class="room-code">archipelago.gg:12345</strong></div>`
        : html`<p class="hint">3 YAML maximum par joueur</p>`}
    </section>
    <nav class="room-tabs" role="tablist" aria-label="Vues de la room d'exemple">${tabs.map(([id, label]) => html`<button type="button"
      role="tab" aria-selected=${room.tab === id} class=${room.tab === id ? "active" : ""} onClick=${() => exampleRoom.tab(id)}>${label}</button>`)}
    </nav>
    ${room.tab === "joueurs" && html`<${Players} room=${room} />`}
    ${room.tab === "hote" && html`<${Host} room=${room} />`}
    ${room.tab === "partie" && html`<${Progress} room=${room} />`}
    ${room.tab === "wishlist" && html`<${Wishes} room=${room} />`}
  </main>`;
}

function Players({ room }) {
  return html`<section class="card stack ex-players">
    <h2>Joueurs et jeux</h2>
    <div class="table-wrap full"><table class="room-table">
      <thead><tr><th>Joueur</th><th>Nom dans la partie</th><th>Jeu</th></tr></thead>
      <tbody>${room.players.map((p) => html`<tr class="first" key=${p.name}>
        <td><strong>${p.pseudo}</strong></td><td>${p.name}</td><td>${p.game}</td></tr>`)}</tbody>
    </table></div>
    ${room.players.length === 1 && html`<p class="hint">Vous êtes seul pour l'instant : invitez vos amis avec le bouton de l'en-tête.</p>`}
  </section>`;
}

function Host({ room }) {
  const ready = room.players.length > FRIENDS.length;
  return html`<section class="card stack ex-check">
      <div class="row full"><h3 class="grow">1. Vérifier</h3>
        <button type="button" disabled=${!ready} onClick=${() => set({ checked: true })}>${room.checked ? "Vérifier à nouveau" : "Vérifier la room"}</button></div>
      ${!ready && html`<p class="hint">Invitez d'abord vos amis.</p>`}
      ${room.checked && html`<div class="notice ok full">Tout est en ordre.</div>
        <div class="table-wrap full"><table class="room-table">
          <thead><tr><th>Nom</th><th>Jeu</th><th>Prévision</th><th>État</th></tr></thead>
          <tbody>${room.players.map((p) => html`<tr><td><strong>${p.name}</strong></td><td>${p.game}</td><td>${p.forecast}</td>
            <td><span class="badge ok">OK</span></td></tr>`)}</tbody>
        </table></div>`}
    </section>
    <section class="card stack ex-generate">
      <div class="row full"><h3 class="grow">2. Générer</h3>
        <button type="button" disabled=${!room.checked || !!room.gen} onClick=${generate}>Générer en ligne</button></div>
      ${room.gen === "running" && html`<div class="notice full">Génération en cours (quelques minutes en vrai)…</div>`}
      ${room.gen === "done" && html`<div class="notice ok full ex-generated">Partie générée : les objets des ${room.players.length} jeux sont mélangés.</div>`}
    </section>
    <section class="card stack ex-host">
      <h3>3. Héberger</h3>
      <p>En vrai, vous envoyez le fichier généré sur archipelago.gg, puis vous collez ici le lien de la partie.</p>
      <div class="row full">
        <input type="text" class="grow" readOnly aria-label="Lien de la partie (exemple)" value="https://archipelago.gg/room/exemple" />
        <button type="button" disabled=${room.gen !== "done" || room.online} onClick=${() => set({ online: true })}>${room.online ? "En ligne ✓" : "Enregistrer"}</button>
      </div>
    </section>`;
}

function Progress({ room }) {
  const sum = room.players.reduce((n, p) => n + p.done, 0), all = room.players.reduce((n, p) => n + p.total, 0);
  const pct = (a, b) => Math.floor((a / b) * 100);
  return html`<section class="card stack ex-progress" data-turn=${room.turn}>
    <div class="row full"><h2 class="grow">Progression</h2>
      <button type="button" class="ex-play" onClick=${play}>Jouer un moment</button></div>
    <p class="hint">${sum} / ${all} checks (${pct(sum, all)} %)</p>
    <div class="table-wrap full"><table class="room-table progress-table">
      <thead><tr><th>Joueur</th><th>Checks</th></tr></thead>
      <tbody>${room.players.map((p, i) => html`<tr class=${i === 0 ? "mine" : ""}>
        <td><div class="progress-player"><strong>${p.name}</strong><span class="hint">${p.game}</span></div></td>
        <td><div class="progress-cell"><div class="progress small"><span style=${`width: ${pct(p.done, p.total)}%`}></span></div>
          <span class="hint">${p.done} / ${p.total}</span></div></td></tr>`)}</tbody>
    </table></div>
    <h3>Derniers objets</h3>
    ${room.log.length === 0
      ? html`<p class="hint">Rien pour l'instant : appuyez sur « Jouer un moment ».</p>`
      : html`<ul class="slot-list full">${room.log.map((e) => html`<li key=${e.id}><span class="grow"><strong>${room.players[e.from].name}</strong>
          → <strong>${room.players[e.to].name}</strong> : ${e.item}</span><span class="badge">${KINDS[e.kind]}</span></li>`)}</ul>`}
  </section>`;
}

function Wishes({ room }) {
  // Le journal ne garde que les derniers objets : on relit tout ce qui est arrivé depuis le début.
  const got = new Set(EVENTS.slice(0, room.turn).filter((e) => e.to === 0).map((e) => e.item));
  return html`<section class="card stack ex-wishes">
    <div class="row full"><h2 class="grow">Wishlist</h2><span class="hint">${WISHES.filter((w) => got.has(w)).length} / ${WISHES.length} reçu</span></div>
    <p class="hint">Les objets que vous attendez : en rouge tant qu'ils ne sont pas arrivés, en vert une fois reçus.</p>
    <ul class="wish-list full">${WISHES.map((name) => html`<li class=${`wish ${got.has(name) ? "got" : "missing"}`}>
      <span class="wish-state">${got.has(name) ? "✓ Reçu" : "✗ Pas encore reçu"}</span><strong class="wish-name">${name}</strong></li>`)}</ul>
    <button type="button" class="ghost ex-play" onClick=${play}>Jouer un moment</button>
  </section>`;
}
