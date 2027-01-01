// Partie en cours sur archipelago.gg : progression de chaque joueur (API publique du tracker) et client texte
// dans le navigateur (archipelago.js), pour le chat et les commandes !hint, !remaining… sans lancer Archipelago.
import { html, useState, useEffect, useMemo, useRef } from "../vendor/preact-htm.js";
import { Client } from "../vendor/archipelago.js";
import { api, apRoomStatus } from "./rooms-api.js";
import { plural, useSetting } from "./ui.js";
import { useTrackers, packsFor, trackerLink } from "./trackers.js";

const STATUS = {
  0: { label: "Hors ligne", cls: "" },
  5: { label: "Connecté", cls: "accent" },
  10: { label: "Prêt", cls: "accent" },
  20: { label: "En jeu", cls: "accent" },
  30: { label: "Terminé", cls: "ok" },
};
const IDLE_WARNING = 48 * 3600 * 1000; // en async, joueur sans activité depuis 2 jours

export function ago(ms) {
  const minutes = Math.round((Date.now() - ms) / 60000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `il y a ${hours} h`;
  return `il y a ${Math.round(hours / 24)} j`;
}

const bySlot = (list, key) => new Map((list || []).filter((e) => e.team === 0).map((e) => [e.player, e[key]]));

// --- Progression -------------------------------------------------------------------

// Une ligne par joueur, à partir des API tracker (`live`) et static_tracker (`fixed`) d'archipelago.gg.
export function progressRows(status, live, fixed) {
  const done = bySlot(live.player_checks_done, "locations");
  const states = bySlot(live.player_status, "status");
  const activity = bySlot(live.activity_timers, "time");
  const connection = bySlot(live.connection_timers, "time");
  const hints = bySlot(live.hints, "hints");
  const received = bySlot(live.player_items_received, "items");
  const totals = bySlot(fixed.player_locations_total, "total_locations");
  return status.slots.filter((s) => totals.has(s.slot)).map((s) => {
    const last = activity.get(s.slot) || connection.get(s.slot);
    return {
      ...s,
      checks: done.get(s.slot)?.length || 0,
      total: totals.get(s.slot) || 0,
      state: STATUS[states.get(s.slot)] || STATUS[0],
      finished: states.get(s.slot) === 30,
      last: last ? Date.parse(last) : null,
      hints: hints.get(s.slot)?.length || 0,
      items: received.get(s.slot)?.length || 0,
    };
  });
}

// Tracker de la partie (API publique d'archipelago.gg), relu chaque minute tant que la page est visible.
export function useTracker(status) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const trackerId = status?.trackerId;
  const origin = status?.origin;

  useEffect(() => {
    if (!trackerId) return;
    let alive = true;
    const get = (path) => fetch(`${origin}/api/${path}/${trackerId}`).then((r) => {
      if (!r.ok) throw new Error(`Tracker indisponible (${r.status}).`);
      return r.json();
    });
    const totals = get("static_tracker");
    const load = () => Promise.all([get("tracker"), totals])
      .then(([live, fixed]) => alive && (setData({ live, fixed }), setError(null)))
      .catch((e) => alive && setError(e.message));
    load();
    // Le tracker d'archipelago.gg est mis en cache une minute : inutile de demander plus souvent.
    const timer = setInterval(() => document.visibilityState === "visible" && load(), 60000);
    return () => { alive = false; clearInterval(timer); };
  }, [trackerId, origin]);

  return { trackerId, data, error };
}

// Tracker détaillé d'un joueur de la partie (`slot` : entrée de `status.slots`), qui s'y connecte en ouvrant la page.
export const slotTracker = (status, slot, code) => trackerLink({
  game: slot.game, server: status.port ? `${status.host}:${status.port}` : "", slot: slot.name, room: code, connect: status.port ? "1" : "",
});

// `compact` : total et lignes de vos joueurs seulement, avec un lien vers la vue détaillée (`onDetails`).
// `onItems(slot)` : ouvre les objets reçus d'un joueur.
export function ProgressPanel({ status, tracker, mode, mine, code, compact = false, onDetails, onItems }) {
  const { trackerId, data, error } = tracker;
  const packs = useTrackers();
  if (!trackerId) return null;
  if (error && !data) return html`<p class="hint">${error}</p>`;
  if (!data) return html`<p class="hint">Chargement de la progression…</p>`;

  const names = new Set(mine.map((s) => s.name.toLowerCase()));
  const rows = progressRows(status, data.live, data.fixed).map((r) => ({ ...r, mine: names.has(r.name.toLowerCase()) }));
  const sum = rows.reduce((n, r) => n + r.checks, 0);
  const all = rows.reduce((n, r) => n + r.total, 0);
  const finished = rows.filter((r) => r.finished).length;
  const pct = (a, b) => (b ? Math.floor((a / b) * 100) : 0);
  const shown = compact ? rows.filter((r) => r.mine) : rows;

  return html`<div class="stack full">
    <div class="row full">
      <h3 class="grow">Progression</h3>
      <span class="hint" title="archipelago.gg n'enregistre la progression qu'une fois par minute, et son tracker la garde en cache une minute de plus : mise à jour toutes les 1 à 3 minutes.">
        ${sum} / ${all} checks (${pct(sum, all)} %) · ${finished} / ${rows.length} terminé${finished > 1 ? "s" : ""}</span>
    </div>
    <div class="progress full" title=${`${pct(sum, all)} %`}><span style=${`width: ${pct(sum, all)}%`}></span></div>
    ${shown.length > 0 && html`<div class="table-wrap full"><table class="room-table progress-table">
      <thead><tr><th>Joueur</th><th>Checks</th><th>Objets reçus</th><th>État</th><th>Tracker</th></tr></thead>
      <tbody>${shown.map((r) => {
        const idle = mode === "async" && !r.finished && r.last && Date.now() - r.last > IDLE_WARNING;
        return html`<tr class=${r.mine ? "mine" : ""}>
          <td><div class="progress-player"><strong>${r.name}</strong><span class="hint">${r.game}</span></div></td>
          <td><div class="progress-cell">
            <div class="progress small" title=${`${pct(r.checks, r.total)} %`}><span class=${r.finished ? "ok" : ""} style=${`width: ${pct(r.checks, r.total)}%`}></span></div>
            <span class="hint">${r.checks} / ${r.total}${r.hints ? ` · ${r.hints} indice${r.hints > 1 ? "s" : ""}` : ""}</span>
          </div></td>
          <td>${onItems && r.items
            ? html`<button type="button" class="link" onClick=${() => onItems(r.slot)} title="Voir les objets reçus">${plural(r.items, "objet")}</button>`
            : html`<span class="hint">${plural(r.items, "objet")}</span>`}</td>
          <td><div class="progress-state"><span class=${`badge ${r.state.cls}`}>${r.state.label}</span>
            <span class=${idle ? "badge warn" : "hint"} title="Dernière activité">${r.last ? ago(r.last) : "jamais actif"}</span></div></td>
          <td><a class="button ghost small" href=${slotTracker(status, r, code)}
            title=${`Ouvre le tracker détaillé, connecté à la partie en tant que ${r.name} : lieux en logique${packsFor(packs, r.game).some((p) => p.url) ? ", objets et cartes du pack PopTracker" : ""}`}>Se connecter</a></td>
        </tr>`;
      })}</tbody>
    </table></div>`}
    ${compact && onDetails && html`<button type="button" class="link" onClick=${onDetails}>Voir la progression de tous les joueurs →</button>`}
    ${error && html`<p class="hint">${error} Dernières données affichées.</p>`}
  </div>`;
}

// --- Objets reçus ------------------------------------------------------------------

// Le tracker donne les objets en identifiants : [objet, lieu, joueur qui l'a envoyé, drapeaux]. Les noms
// viennent du « datapackage » de chaque jeu (objets : jeu du joueur qui reçoit ; lieux : jeu de celui qui envoie).
const packages = new Map();
const invert = (names) => new Map(Object.entries(names || {}).map(([name, id]) => [id, name]));
function loadPackage(origin, checksum) {
  const key = `${origin}/${checksum}`;
  if (!packages.has(key)) {
    packages.set(key, fetch(`${origin}/api/datapackage/${checksum}`)
      .then((r) => { if (!r.ok) throw new Error(`Noms des objets indisponibles (${r.status}).`); return r.json(); })
      .then((p) => ({
        items: invert(p.item_name_to_id),
        locations: invert(p.location_name_to_id),
        locationIds: new Map(Object.entries(p.location_name_to_id || {})),
      }))
      .catch((e) => { packages.delete(key); throw e; }));
  }
  return packages.get(key);
}

export function usePackages(origin, fixed, games) {
  const [loaded, setLoaded] = useState({});
  const [error, setError] = useState(null);
  const key = games.join("\n");
  useEffect(() => {
    let alive = true;
    for (const game of games) {
      const checksum = fixed?.datapackage?.[game]?.checksum;
      if (!checksum || loaded[game]) continue;
      loadPackage(origin, checksum).then(
        (p) => alive && setLoaded((all) => ({ ...all, [game]: p })),
        (e) => alive && setError(e.message),
      );
    }
    return () => { alive = false; };
  }, [origin, key, fixed]);
  return { loaded, error };
}

const asItem = (i) => (Array.isArray(i) ? { item: i[0], location: i[1], player: i[2], flags: i[3] } : i);
// Objets reçus par un joueur (numéro de slot), d'après le tracker.
export const receivedItems = (live, slot) => (live?.player_items_received || [])
  .find((e) => e.team === 0 && e.player === slot)?.items.map(asItem) || [];
const kindOf = (flags) => (flags & 1 ? "progression" : flags & 4 ? "trap" : flags & 2 ? "useful" : "filler");
const GROUPS = [
  ["progression", "Progression", "de progression"],
  ["useful", "Utiles", "utile"],
  ["trap", "Pièges", "piège"],
  ["filler", "Autres objets", null],
];
const RECENT = 12;

// Indices d'un joueur (API du tracker : ceux qu'il a demandés et ceux qui le concernent, comme receveur ou comme
// monde où l'objet se trouve). Un indice est un Hint d'Archipelago (NetUtils.py), en liste ou en objet selon le
// sérialiseur : [joueur qui reçoit, joueur qui trouve, lieu, objet, trouvé, entrée, drapeaux de l'objet, statut].
const HINT_FIELDS = ["receiving_player", "finding_player", "location", "item", "found", "entrance", "item_flags", "status"];
const asHint = (h) => (Array.isArray(h) ? Object.fromEntries(HINT_FIELDS.map((key, i) => [key, h[i]])) : h);
export function playerHints(live, slot) {
  const list = (live?.hints || []).find((e) => e.team === 0 && e.player === slot)?.hints.map(asHint) || [];
  const seen = new Set();
  return list.filter((h) => {
    const key = `${h.finding_player}:${h.location}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
// Statut choisi par le joueur qui reçoit (HintStatus) ; 0 : non précisé, 40 : trouvé.
const HINT_STATUS = { 10: "sans priorité", 20: "à éviter", 30: "prioritaire" };

// --- Inventaire de départ ----------------------------------------------------------
// Sphère 0 : objets avec lesquels un joueur commence (start_inventory de son YAML, ou donnés par son monde). L'API du
// tracker ne les donne pas : le service lit l'inventaire du tracker générique du joueur, qui les compte avec les objets
// reçus ; la différence avec les objets reçus de l'API donne ceux de départ. Le résultat n'est gardé que si les deux
// lectures sont du même moment : le dernier objet reçu selon l'API est aussi le dernier arrivé sur la page.
// `rows` : [{ name, amount, order }] (order : rang de la dernière arrivée, l'inventaire de départ d'abord).
// Renvoie Map(nom → nombre), ou null si les deux lectures ne concordent pas.
export function startingFrom(rows, received, itemName) {
  const total = rows.reduce((n, r) => n + r.amount, 0);
  if (total < received.length) return null;
  if (received.length) {
    const last = itemName(received.at(-1).item);
    if (!rows.some((r) => r.order === total - 1 && r.name === last)) return null;
  }
  const counts = new Map();
  for (const i of received) counts.set(itemName(i.item), (counts.get(itemName(i.item)) || 0) + 1);
  const start = new Map();
  for (const r of rows) if (r.amount > (counts.get(r.name) || 0)) start.set(r.name, r.amount - (counts.get(r.name) || 0));
  return start;
}

// Inventaire de départ d'un joueur, calculé une fois par visite (il ne change pas pendant la partie). Tant que le
// tracker générique et l'API ne concordent pas, nouvel essai à chaque rafraîchissement du tracker.
// `itemName` : null tant que les noms des objets du jeu ne sont pas chargés. Renvoie undefined tant qu'il n'est pas connu.
const startingItems = new Map(); // `code|slot` → Map(nom → nombre), ou null (room hors d'archipelago.gg)
function useStartingItems(code, slot, received, itemName) {
  const key = `${code}|${slot}`;
  const [, setFound] = useState(0);
  useEffect(() => {
    if (!code || !itemName || startingItems.has(key)) return undefined;
    let alive = true;
    api.apInventory(code, slot).then(({ items }) => {
      const start = items ? startingFrom(items, received, itemName) : null;
      if (start || !items) startingItems.set(key, start);
      if (alive && startingItems.has(key)) setFound((n) => n + 1);
    }).catch(() => { /* tracker indisponible : nouvel essai au prochain rafraîchissement */ });
    return () => { alive = false; };
  }, [key, !!itemName, received.length]);
  return startingItems.get(key);
}

// Joueurs affichés par défaut : les vôtres, sinon le premier de la partie.
export function defaultItemSlots(status, mine) {
  const own = status.slots.filter((s) => mine.some((m) => m.name.toLowerCase() === s.name.toLowerCase())).map((s) => s.slot);
  return own.length ? own : status.slots.slice(0, 1).map((s) => s.slot);
}

// Objets reçus par les joueurs cochés (`selected` : numéros de slot), avec une recherche commune à tous.
export function ItemsPanel({ status, tracker, mine, selected, onSelected, code }) {
  const [search, setSearch] = useState("");
  const [hideFiller, setHideFiller] = useSetting("hintsHideFiller", false);
  const names = new Set(mine.map((s) => s.name.toLowerCase()));
  const own = status.slots.filter((s) => names.has(s.name.toLowerCase()));
  const slots = [...own, ...status.slots.filter((s) => !names.has(s.name.toLowerCase()))];
  const live = tracker.data?.live;
  const shown = slots.filter((s) => selected.includes(s.slot));
  const needle = search.trim().toLowerCase();
  const toggle = (slot, on) => onSelected(on ? [...selected, slot] : selected.filter((n) => n !== slot));

  return html`<div class="row full">
      <h2 class="grow">Objets reçus et indices</h2>
      <input type="search" class="items-search" placeholder="Rechercher un objet ou un lieu…" value=${search}
        onInput=${(e) => setSearch(e.target.value)} aria-label="Rechercher un objet reçu ou un indice" />
    </div>
    <fieldset class="items-players full">
      <legend>Joueurs affichés</legend>
      <div class="items-players-list">${slots.map((s) => {
        const n = receivedItems(live, s.slot).length;
        return html`<label class=${`player-check ${selected.includes(s.slot) ? "on" : ""}`}>
          <input type="checkbox" checked=${selected.includes(s.slot)} onChange=${(e) => toggle(s.slot, e.target.checked)} />
          <span><strong>${s.name}</strong> <span class="hint">${s.game}${live ? ` · ${plural(n, "objet")}` : ""}</span></span>
        </label>`;
      })}</div>
      <div class="row">
        <button type="button" class="link" onClick=${() => onSelected(slots.map((s) => s.slot))}>Tout cocher</button>
        ${own.length > 0 && html`<button type="button" class="link" onClick=${() => onSelected(own.map((s) => s.slot))}>Mes joueurs</button>`}
        <button type="button" class="link" onClick=${() => onSelected([])}>Tout décocher</button>
      </div>
    </fieldset>
    <label class="check items-hide-filler"><input type="checkbox" checked=${hideFiller} onChange=${(e) => setHideFiller(e.target.checked)} />
      Masquer les indices sur des objets sans importance</label>
    ${!live ? html`<p class="hint">${tracker.error || "Chargement des objets…"}</p>`
      : !shown.length ? html`<p class="hint">Cochez un ou plusieurs joueurs pour voir leurs objets.</p>`
      : html`<div class="items-players-view full">${shown.map((s) => html`<${PlayerItems} key=${s.slot} slot=${s} status=${status} code=${code}
          tracker=${tracker} needle=${needle} search=${search.trim()} titled=${shown.length > 1} hideFiller=${hideFiller} />`)}</div>`}`;
}

// Objets d'un joueur : regroupés par importance (avec le nombre d'exemplaires), puis les derniers arrivés.
// Avec une recherche, seuls les objets dont le nom la contient restent, et tous ceux arrivés sont listés.
// `compact` : aperçu épuré (client texte) : objets de progression, utiles et pièges seulement, inventaire de départ replié.
// `hideFiller` : indices sur des objets sans importance masqués (leur nombre reste indiqué).
function PlayerItems({ slot, status, tracker, needle = "", search = "", titled, code, compact = false, hideFiller = false }) {
  const [all, setAll] = useState(false);
  const received = receivedItems(tracker.data.live, slot.slot);
  const gameOf = (player) => (player === 0 ? "Archipelago" : status.slots.find((s) => s.slot === player)?.game);
  const nameOf = (player) => status.slots.find((s) => s.slot === player)?.name || `Joueur ${player}`;
  const hints = playerHints(tracker.data.live, slot.slot);
  const games = [...new Set([slot.game, ...received.map((i) => gameOf(i.player)),
    ...hints.flatMap((h) => [gameOf(h.receiving_player), gameOf(h.finding_player)])].filter(Boolean))].sort();
  const { loaded, error } = usePackages(status.origin, tracker.data.fixed, games);

  const pkg = loaded[slot.game];
  const waiting = !pkg && !error && tracker.data.fixed?.datapackage?.[slot.game];
  const itemName = (id) => pkg?.items.get(id) || `Objet n° ${id}`;
  const origin = (i) => {
    if (i.player === 0) return i.location === -2 ? "inventaire de départ" : "donné par le serveur";
    const place = loaded[gameOf(i.player)]?.locations.get(i.location);
    const from = i.player === slot.slot ? "trouvé dans son propre monde" : `envoyé par ${nameOf(i.player)}`;
    return place ? `${from} · ${place}` : from;
  };
  const matching = received.map((i, index) => ({ ...i, index, name: itemName(i.item) }))
    .filter((i) => !needle || i.name.toLowerCase().includes(needle));
  const start = useStartingItems(code, slot.slot, received, pkg ? itemName : null);
  const startShown = [...(start || [])].filter(([name]) => !needle || name.toLowerCase().includes(needle))
    .sort((a, b) => a[0].localeCompare(b[0]));
  const startCount = startShown.reduce((n, [, k]) => n + k, 0);
  // Indices : d'abord ceux qui restent à trouver ; l'aperçu épuré n'en garde que ceux-là.
  const hintItem = (h) => loaded[gameOf(h.receiving_player)]?.items.get(h.item) || `Objet n° ${h.item}`;
  const hintPlace = (h) => loaded[gameOf(h.finding_player)]?.locations.get(h.location) || `Lieu n° ${h.location}`;
  const hintsMatching = hints.filter((h) => !(compact && h.found))
    .filter((h) => !needle || hintItem(h).toLowerCase().includes(needle) || hintPlace(h).toLowerCase().includes(needle));
  const hintsShown = hintsMatching.filter((h) => !hideFiller || kindOf(h.item_flags || 0) !== "filler")
    .sort((a, b) => Number(a.found) - Number(b.found));
  const hiddenHints = hintsMatching.length - hintsShown.length;
  const hintList = hintsMatching.length > 0 && html`<div class="items-group">
    <h4>Indices <span class="hint">${hintsShown.filter((h) => !h.found).length} à trouver${compact ? "" : ` sur ${hintsShown.length}`}${
      hiddenHints ? ` · ${hiddenHints} sans importance masqué${hiddenHints > 1 ? "s" : ""}` : ""}</span></h4>
    <ul class="hint-list">${hintsShown.map((h) => {
      const kind = ITEM_KINDS[kindOf(h.item_flags || 0)];
      const forMe = h.receiving_player === slot.slot;
      const where = h.finding_player === slot.slot ? (forMe ? "dans son propre monde" : "dans son monde") : `chez ${nameOf(h.finding_player)}`;
      return html`<li key=${`${h.finding_player}:${h.location}`} class=${h.found ? "found" : ""}>
        <span class="hint-state">${h.found ? "✓ Trouvé" : "À trouver"}</span>
        <span><span class=${kind.cls} title=${kind.title}>${kind.mark}${hintItem(h)}</span>${forMe ? "" : html` pour <strong>${nameOf(h.receiving_player)}</strong>`}
          ${" "}<span class="hint">à</span> <span class="ap-location">${hintPlace(h)}</span> <span class="hint">${where}${h.entrance ? ` (${h.entrance})` : ""}</span>
          ${!h.found && HINT_STATUS[h.status] && html` <span class=${`badge ${h.status === 30 ? "accent" : h.status === 20 ? "warn" : ""}`}>${HINT_STATUS[h.status]}</span>`}</span>
      </li>`;
    })}</ul>
  </div>`;

  const groups = Object.fromEntries(GROUPS.map(([kind]) => [kind, new Map()]));
  for (const i of matching) {
    const group = groups[kindOf(i.flags)];
    group.set(i.name, (group.get(i.name) || 0) + 1);
  }
  const counts = GROUPS.map(([kind, label, word]) => ({ kind, label, word, n: [...groups[kind].values()].reduce((a, b) => a + b, 0) }))
    .filter((g) => g.n && !(compact && g.kind === "filler"));
  const recent = [...matching].reverse().slice(0, all || needle ? undefined : RECENT);

  const tags = (kind) => html`<ul class="item-tags">${[...groups[kind]].sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, n]) => html`<li><span class=${ITEM_KINDS[kind].cls}>${name}</span>${n > 1 && html`<span class="item-count">×${n}</span>`}</li>`)}</ul>`;
  const title = ({ kind, label, n }) => html`<h4><span class=${ITEM_KINDS[kind].cls}>${ITEM_KINDS[kind].mark}${label}</span> <span class="hint">${n}</span></h4>`;
  const summary = needle
    ? `${plural(matching.length, "objet")} sur ${received.length} pour « ${search} »${startCount ? ` · ${startCount} au départ` : ""}`
    : `${plural(received.length, "objet")} reçu${received.length > 1 ? "s" : ""}${counts.filter((g) => g.word)
      .map((g) => ` · ${g.n} ${g.kind === "progression" || g.n < 2 ? g.word : `${g.word}s`}`).join("")}${
      startCount ? ` · ${startCount} au départ` : ""}`;

  // Recherche sans résultat chez ce joueur : une seule ligne, pour ne pas encombrer quand plusieurs sont cochés.
  if (needle && pkg && !matching.length && !startCount && !hintsMatching.length) {
    return html`<p class="items-player-block items-none hint">${titled && html`<strong>${slot.name}</strong> : `}aucun objet reçu ne contient « ${search} » (${plural(received.length, "objet")} au total).</p>`;
  }
  if (compact) {
    return html`<section class="items-player-block inventory-compact">
      <h3>Inventaire de ${slot.name} <span class="hint">${plural(received.length, "objet")}</span></h3>
      ${received.length === 0 && !startCount && !hintsMatching.length ? html`<p class="hint">Aucun objet reçu pour l'instant.</p>`
        : waiting ? html`<p class="hint">Chargement des noms d'objets…</p>`
        : html`${counts.map((g) => html`<div class="items-group">${title(g)}${tags(g.kind)}</div>`)}
          ${!counts.length && html`<p class="hint">Que des objets sans importance pour l'instant.</p>`}
          ${hintList}
          ${startCount > 0 && html`<details class="items-group"><summary><h4>Inventaire de départ <span class="hint">${startCount}</span></h4></summary>
            <ul class="item-tags">${startShown.map(([name, n]) => html`<li><span>${name}</span>${n > 1 && html`<span class="item-count">×${n}</span>`}</li>`)}</ul>
          </details>`}`}
      <p class="hint">Tout le détail (objets sans importance, derniers arrivés, indices trouvés) : onglet « Progression ».</p>
    </section>`;
  }
  return html`<section class="items-player-block">
    ${titled && html`<h3>${slot.name} <span class="hint">${slot.game}</span></h3>`}
    <p class="hint">${summary}</p>
    ${error && html`<p class="hint">${error} Les objets sont affichés par numéro.</p>`}
    ${received.length === 0 && !startCount && !hintsMatching.length ? html`<p class="hint">Aucun objet reçu pour l'instant.</p>`
      : waiting ? html`<p class="hint">Chargement des noms d'objets…</p>`
      : html`<div class="items-panel">
        ${startCount > 0 && html`<div class="items-group">
          <h4>Inventaire de départ <span class="hint">sphère 0 · ${startCount}</span></h4>
          <ul class="item-tags">${startShown.map(([name, n]) => html`<li><span>${name}</span>${n > 1 && html`<span class="item-count">×${n}</span>`}</li>`)}</ul>
        </div>`}
        ${counts.map((g) => (g.kind === "filler"
          ? html`<details class="items-group" open=${!!needle}><summary>${title(g)}</summary>${tags(g.kind)}</details>`
          : html`<div class="items-group">${title(g)}${tags(g.kind)}</div>`))}
        ${hintList}
        ${matching.length > 0 && html`<div class="items-group">
          <h4>${needle ? "Arrivées correspondantes" : "Derniers objets reçus"}</h4>
          <ol class="item-feed">${recent.map((i) => {
            const kind = ITEM_KINDS[kindOf(i.flags)];
            return html`<li key=${i.index}>
              <span class="hint item-index">${i.index + 1}</span>
              <span class=${kind.cls} title=${kind.title}>${kind.mark}${i.name}</span>
              <span class="hint item-origin">${origin(i)}</span>
            </li>`;
          })}</ol>
          ${!needle && received.length > RECENT && html`<button type="button" class="link" onClick=${() => setAll(!all)}>
            ${all ? "Afficher seulement les derniers" : `Afficher les ${received.length} objets`}</button>`}
        </div>`}
      </div>`}
  </section>`;
}

// --- Client texte ------------------------------------------------------------------

const QUICK = [
  { text: "!hint ", label: "!hint", title: "Demander un indice : complétez avec le nom d'un objet", fill: true },
  { text: "!hint_location ", label: "!hint_location", title: "Savoir ce que contient un lieu de votre monde : complétez avec son nom", fill: true },
  { text: "!remaining", label: "!remaining", title: "Objets qu'il vous reste à recevoir" },
  { text: "!release", label: "!release", title: "Envoyer vos objets restants aux autres (selon les réglages de la partie)",
    confirm: "Envoyer à tous les autres joueurs les objets qui restent dans votre monde ? C'est définitif." },
  { text: "!collect", label: "!collect", title: "Récupérer vos objets chez les autres (selon les réglages de la partie)" },
  { text: "!help", label: "!help", title: "Liste des commandes" },
];

// Couleurs du client texte d'Archipelago : vous en magenta, les autres joueurs en jaune, objets selon leur
// importance (progression, utile, piège, sans importance), lieux en vert, entrées en bleu. Les couleurs et
// mises en forme envoyées par le serveur (hints trouvés, erreurs…) sont reprises telles quelles.
// `mark` : symbole affiché devant l'objet quand il ne faut pas compter sur la couleur seule (overlay de stream).
const ITEM_KINDS = {
  progression: { cls: "ap-progression", title: "Objet de progression", mark: "★ " },
  trap: { cls: "ap-trap", title: "Piège", mark: "⚠ " },
  useful: { cls: "ap-useful", title: "Objet utile", mark: "" },
  filler: { cls: "ap-filler", title: "Objet sans importance", mark: "" },
};
export const itemKind = (item) => ITEM_KINDS[item.progression ? "progression" : item.trap ? "trap" : item.useful ? "useful" : "filler"];

// Wishlists de la room ({ joueur: [objets] }) : un objet de la wishlist de celui qui le reçoit est mis en avant
// (♥, et la ligne entière quand il vient d'être envoyé : pas pour un indice, l'objet n'est alors pas encore reçu).
// Objet de wishlist : un nom, ou { name, after } quand le joueur attend un exemplaire de plus d'un objet déjà reçu
// `after` fois (progressif, cumulable…).
export const wishEntry = (w) => (w && typeof w === "object" ? { name: String(w.name), after: Number(w.after) || 0 } : { name: String(w), after: 0 });
export const wishIndex = (wishlists = {}) => new Map(Object.entries(wishlists)
  .map(([slot, items]) => [slot.toLowerCase(), new Set(items.map((i) => wishEntry(i).name))]));
const isWished = (wishes, node) => node.type === "item" && !!wishes?.get(String(node.item.receiver?.name).toLowerCase())?.has(node.item.name);
export const wishHit = (wishes, nodes) => !!wishes?.size && !String(nodes[0]?.text || "").startsWith("[Hint]")
  && nodes.some((node) => isWished(wishes, node));

// Objet qui concerne l'un des joueurs de `mine` (noms en minuscules) : reçu ou envoyé par lui, sauf un objet sans
// importance (bleu clair). Surligné dans le client texte et les messages de l'overlay.
export const mineHit = (mine, node) => node.type === "item" && !!mine?.size && itemKind(node.item) !== ITEM_KINDS.filler
  && [node.item.receiver?.name, node.item.sender?.name].some((name) => name && mine.has(String(name).toLowerCase()));

// `mine` : joueurs dont les objets sont surlignés (voir mineHit).
export function MessagePart({ node, self, marks = false, wishes, mine }) {
  switch (node.type) {
    case "player":
      return html`<span class=${node.player?.name === self || node.text === self ? "ap-self" : "ap-player"}>${node.text}</span>`;
    case "item": {
      const kind = itemKind(node.item);
      const wished = isWished(wishes, node);
      const own = mineHit(mine, node);
      const title = `${kind.title}${wished ? `, dans la wishlist de ${node.item.receiver?.name}` : ""}${own ? ", vous concerne" : ""}`;
      return html`<span class=${`${kind.cls} ${wished ? "wish-item" : ""} ${own ? "mine-item" : ""}`} title=${title}>${
        wished && "♥ "}${marks && kind.mark}${node.text}</span>`;
    }
    case "location":
      return html`<span class="ap-location">${node.text}</span>`;
    case "entrance":
      return html`<span class="ap-entrance">${node.text}</span>`;
    case "color":
      return html`<span class=${`ap-${String(node.color).replace(/_/g, "-")}`}>${node.text}</span>`;
    default:
      return node.text;
  }
}

// --- Affichage des messages (client texte et overlay) ---------------------------------------
// `lieux` : lieu où un objet envoyé a été trouvé ; `heure` : heure de chaque message ; `resumes` : un objet sans
// importance envoyé (ou un indice sur un tel objet) tient en une ligne courte, et ceux qui arrivent à la suite s'y cumulent.
// `console` : messages du serveur sur les clients (voir CONSOLE_EVENTS ; client texte seulement, l'overlay ne les reçoit pas).
export const MESSAGE_OPTIONS = { lieux: true, heure: false, resumes: false, console: true };
// Événements d'archipelago.js des messages de console : un client rejoint la partie (« … tracking/playing … has
// joined »), la quitte, change de tags, et le tutoriel envoyé à la connexion.
const CONSOLE_EVENTS = ["connected", "disconnected", "tagsUpdated", "tutorial"];

const isHintLine = (nodes) => String(nodes[0]?.text || "").startsWith("[Hint]");

// Message sans le lieu entre parenthèses de l'objet envoyé : « Alice sent Épée to Bob (Coffre) » → « Alice sent Épée
// to Bob ». Le lieu d'un indice (« … is at Coffre in … ») n'est pas entre parenthèses : il reste.
export function withoutLocation(nodes) {
  const out = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const before = out.at(-1);
    const after = nodes[i + 1];
    if (node.type === "location" && before?.type === "text" && /\s*\($/.test(before.text)
      && after?.type === "text" && after.text.startsWith(")")) {
      out[out.length - 1] = { type: "text", text: before.text.replace(/\s*\($/, "") };
      const rest = after.text.slice(1);
      if (rest) out.push({ type: "text", text: rest });
      i++;
    } else {
      out.push(node);
    }
  }
  return out;
}

// Message d'un seul objet sans importance : « sent » (objet envoyé), « hint » (indice), sinon null.
function fillerKind(nodes) {
  const items = nodes.filter((node) => node.type === "item");
  if (items.length !== 1 || itemKind(items[0].item) !== ITEM_KINDS.filler) return null;
  return isHintLine(nodes) ? "hint" : "sent";
}
const FILLER_LABELS = {
  sent: { text: "Objet sans importance", title: "Objet sans importance envoyé" },
  hint: { text: "Indice : objet sans importance", title: "Indice sur un objet sans importance" },
};

// Lignes à afficher (`lines` : { id, time, nodes } ou { id, time, info }) selon les options. Une ligne résumée a
// `filler` (nombre de messages cumulés : objets envoyés, ou indices, à la suite), `fillerKind` et l'heure du dernier ;
// un objet de wishlist n'est jamais résumé.
export function displayLines(lines, options, wishes) {
  const out = [];
  for (const line of lines) {
    if (line.info) { out.push(line); continue; }
    if (line.console && !options.console) continue;
    const wish = wishHit(wishes, line.nodes);
    const kind = options.resumes && !wish && fillerKind(line.nodes);
    if (kind) {
      const last = out.at(-1);
      if (last?.fillerKind === kind) out[out.length - 1] = { ...last, filler: last.filler + 1, time: line.time };
      else out.push({ ...line, filler: 1, fillerKind: kind });
      continue;
    }
    out.push({ ...line, wish, nodes: options.lieux ? line.nodes : withoutLocation(line.nodes) });
  }
  return out;
}

const clock = (time) => new Date(time).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

// Contenu d'une ligne de `displayLines` : heure, mention de wishlist, puis le message (ou son résumé).
export function MessageLine({ line, options, self, marks = false, wishes, mine }) {
  return html`${options.heure && line.time && html`<time class="msg-time" datetime=${new Date(line.time).toISOString()}>${clock(line.time)}</time>`}
    ${line.wish && html`<span class="wish-label">♥ Wishlist</span>`}
    ${line.filler
      ? html`<span class="ap-filler msg-filler" title=${FILLER_LABELS[line.fillerKind].title}>${FILLER_LABELS[line.fillerKind].text}</span>${line.filler > 1 && html` <span class="item-count">×${line.filler}</span>`}`
      : line.nodes.map((node) => html`<${MessagePart} node=${node} self=${self} marks=${marks} wishes=${wishes} mine=${mine} />`)}`;
}

// Cases des options d'affichage (client texte).
function MessageOptions({ options, onChange }) {
  const box = (key, label) => html`<label class="check"><input type="checkbox" checked=${options[key]}
    onChange=${(e) => onChange({ ...options, [key]: e.target.checked })} /> ${label}</label>`;
  return html`<div class="message-options">
    ${box("lieux", "Lieu des objets envoyés")}
    ${box("heure", "Heure des messages")}
    ${box("resumes", "Résumer les objets sans importance")}
    ${box("console", "Messages de console (connexions, tracking, tags)")}
  </div>`;
}

// --- Saisie des commandes d'indice -------------------------------------------------------
// Pendant la saisie de « !hint … » (objets du jeu du joueur connecté) ou de « !hint_location … » (lieux de son monde
// dans cette partie), le client propose les noms exacts : le serveur refuse un nom mal écrit, ou le devine.
const HINT_INPUT = /^(!hint_location|!hint)\s+(.*)$/i;
const SUGGESTIONS = 8;

// Rang d'un nom pour la recherche (plus petit : meilleur), -1 s'il ne correspond pas : nom exact, début du nom,
// début d'un mot, ailleurs dans le nom, puis tous les mots cherchés présents, dans n'importe quel ordre.
function matchRank(lower, needle) {
  if (lower === needle) return 0;
  let i = lower.indexOf(needle);
  if (i === 0) return 1;
  if (i > 0) {
    for (; i > 0; i = lower.indexOf(needle, i + 1)) if (!/[\p{L}\p{N}]/u.test(lower[i - 1])) return 2;
    return 3;
  }
  const words = needle.split(/\s+/).filter(Boolean);
  return words.length > 1 && words.every((w) => lower.includes(w)) ? 4 : -1;
}

// `names` : [{ name, lower, tag, done }] ; `done` (objet déjà reçu, lieu déjà fait) passe après les autres.
export function hintSuggestions(names, query, limit = SUGGESTIONS) {
  const needle = query.trim().toLowerCase();
  if (!needle) return { list: [], more: 0 };
  const found = [];
  for (const entry of names) {
    const rank = matchRank(entry.lower, needle);
    if (rank >= 0) found.push({ ...entry, rank });
  }
  found.sort((a, b) => a.rank - b.rank || Number(!!a.done) - Number(!!b.done) || a.name.localeCompare(b.name));
  return { list: found.slice(0, limit), more: Math.max(0, found.length - limit) };
}

// Noms proposés au joueur `slot` (numéro) : objets de son jeu, avec ceux déjà reçus et déjà indiqués (tracker), et
// lieux de son monde dans cette partie (`room` : état de la room du client connecté, lieux faits compris).
export function hintTargets(pkg, slot, live, room) {
  if (!pkg || slot === undefined) return { items: null, locations: null };
  const received = new Map();
  for (const i of receivedItems(live, slot)) received.set(i.item, (received.get(i.item) || 0) + 1);
  const hints = playerHints(live, slot);
  const hintedItems = new Set(hints.filter((h) => h.receiving_player === slot).map((h) => h.item));
  const hintedPlaces = new Set(hints.filter((h) => h.finding_player === slot).map((h) => h.location));
  const entry = (name, tags, done) => ({ name, lower: name.toLowerCase(), tag: tags.filter(Boolean).join(" · "), done });
  const items = [...pkg.items].map(([id, name]) => {
    const n = received.get(id) || 0;
    return entry(name, [n > 1 ? `reçu ×${n}` : n && "reçu", hintedItems.has(id) && "indice déjà obtenu"], n > 0);
  });
  const checked = new Set(room?.checkedLocations || []);
  const locations = (room?.allLocations || []).filter((id) => pkg.locations.has(id)).map((id) => entry(pkg.locations.get(id),
    [checked.has(id) && "déjà fait", hintedPlaces.has(id) && "indice déjà obtenu"], checked.has(id)));
  return { items, locations };
}

// Points d'indice du joueur connecté (état de la room d'archipelago.js : coût calculé sur le nombre de lieux de son monde).
function hintPointsText(room) {
  const { hintPoints: points, hintCost: cost, locationCheckPoints: perCheck } = room;
  if (!cost) return "Indices gratuits dans cette partie.";
  const afford = Math.floor(points / cost);
  const checks = perCheck > 0 ? Math.ceil((cost - points) / perCheck) : 0;
  const next = afford > 0 ? ` · de quoi en demander ${afford}` : checks > 0 ? ` · encore ${plural(checks, "check")} avant le prochain` : "";
  return `Points d'indice : ${points} · un indice en coûte ${cost}${next}.`;
}

// Champ du client texte, avec la liste des noms proposés : ↑ ↓ pour choisir, Entrée ou Tab pour compléter, Échap pour
// fermer la liste (Entrée envoie alors le texte tel quel).
export function CommandInput({ value, onChange, inputRef, items, locations }) {
  const [active, setActive] = useState(0);
  const [closed, setClosed] = useState(false);
  const typed = HINT_INPUT.exec(value);
  const command = typed?.[1].toLowerCase();
  const query = typed?.[2] ?? "";
  const pool = command === "!hint" ? items : command === "!hint_location" ? locations : null;
  const { list, more } = useMemo(() => (pool ? hintSuggestions(pool, query) : { list: [], more: 0 }), [pool, query]);
  // Nom déjà complet (choisi dans la liste, ou tapé tel quel) : plus rien à proposer.
  const open = !closed && list.length > 0 && list[0].name !== query.trim();
  const index = Math.min(active, list.length - 1);
  const pick = (entry) => {
    onChange(`${command} ${entry.name}`);
    setActive(0);
  };
  const onKeyDown = (e) => {
    if (!open) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((index + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      pick(list[index]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setClosed(true);
    }
  };
  return html`<div class="suggest grow command-input">
    <input type="text" ref=${inputRef} placeholder="Message ou commande (!hint objet…)" value=${value} autocomplete="off"
      spellcheck=${false} role="combobox" aria-autocomplete="list" aria-expanded=${open} aria-controls="hint-suggestions"
      aria-activedescendant=${open ? `hint-suggestion-${index}` : undefined}
      onInput=${(e) => { onChange(e.target.value); setActive(0); setClosed(false); }}
      onKeyDown=${onKeyDown} onFocus=${() => setClosed(false)} onBlur=${() => setClosed(true)} />
    ${open && html`<ul class="suggest-list" id="hint-suggestions" role="listbox" aria-label=${command === "!hint" ? "Objets" : "Lieux"}>
      ${list.map((entry, i) => html`<li key=${entry.name} id=${`hint-suggestion-${i}`} role="option" aria-selected=${i === index}
        class=${i === index ? "active" : ""} onMouseDown=${(e) => { e.preventDefault(); pick(entry); }} onMouseEnter=${() => setActive(i)}>
        <span lang="en">${entry.name}</span>${entry.tag && html`<span class="suggest-tag">${entry.tag}</span>`}
      </li>`)}
      <li class="suggest-help" role="presentation">${more > 0 ? `${plural(more, "autre nom")} : précisez · ` : ""}Entrée ou Tab : compléter · Échap : fermer</li>
    </ul>`}
  </div>`;
}

// `tracker` : tracker de la partie (lu par la page de la room), pour l'inventaire du joueur choisi.
export function TextClient({ room, status, mine, wishlists, tracker }) {
  const own = status.slots.filter((s) => mine.some((m) => m.name.toLowerCase() === s.name.toLowerCase()));
  const [slot, setSlot] = useState((own[0] || status.slots[0])?.name || "");
  const [password, setPassword] = useState("");
  const [state, setState] = useState("idle"); // idle, connecting, connected, closed
  const [error, setError] = useState(null);
  const [lines, setLines] = useState([]);
  const [input, setInput] = useState("");
  const [stored, setOptions] = useSetting("clientMessages", MESSAGE_OPTIONS);
  const options = { ...MESSAGE_OPTIONS, ...stored };
  const client = useRef(null);
  const log = useRef(null);
  const field = useRef(null);
  const nextId = useRef(0);
  const [roomVersion, setRoomVersion] = useState(0); // points d'indice ou lieux faits changés

  const wishes = wishIndex(wishlists);
  // Objets surlignés : ceux de vos joueurs, et du joueur dont le client est connecté.
  const mineNames = new Set([...own.map((s) => s.name), slot].filter(Boolean).map((n) => n.toLowerCase()));
  const shownSlot = status.slots.find((s) => s.name === slot);
  const push = (line) => setLines((all) => [...all.slice(-499), { id: nextId.current++, time: Date.now(), ...line }]);
  const shown = displayLines(lines, options, wishes);
  useEffect(() => () => client.current?.socket.disconnect(), []);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [lines, stored]);

  // Noms proposés pour !hint et !hint_location, et points d'indice : joueur connecté seulement.
  const apRoom = client.current && state === "connected" ? client.current.room : null;
  const { loaded } = usePackages(status.origin, tracker?.data?.fixed, shownSlot ? [shownSlot.game] : []);
  const pkg = shownSlot && loaded[shownSlot.game];
  const targets = useMemo(() => hintTargets(pkg, shownSlot?.slot, tracker?.data?.live, apRoom),
    [pkg, shownSlot?.slot, tracker?.data?.live, apRoom, roomVersion]);

  const connect = async () => {
    setState("connecting");
    setError(null);
    try {
      // Lire la page de la room (par le service) réveille le serveur s'il est en veille ; le port peut alors changer.
      await api.apLinks(room.code).catch(() => {});
      const fresh = await apRoomStatus(room.code, room.ap_room_url);
      if (!fresh.port) throw new Error("Le serveur de la partie ne répond pas encore : réessayez dans quelques secondes.");
      const next = new Client();
      // Messages de console (arrivées, départs, tags, tutoriel) : leur événement passe juste avant « message ».
      let fromConsole = false;
      for (const event of CONSOLE_EVENTS) next.messages.on(event, () => { fromConsole = true; });
      next.messages.on("message", (text, nodes) => { push({ nodes, console: fromConsole }); fromConsole = false; });
      const changed = () => { if (client.current === next) setRoomVersion((v) => v + 1); };
      for (const event of ["hintPointsUpdated", "hintCostUpdated", "locationCheckPointsUpdated", "locationsChecked"]) next.room.on(event, changed);
      next.socket.on("disconnected", () => { if (client.current === next) setState("closed"); });
      client.current = next;
      push({ info: `Connexion à ${fresh.host}:${fresh.port} en tant que ${slot}…` });
      await next.login(`wss://${fresh.host}:${fresh.port}`, slot, undefined, { password, slotData: false, tags: ["TextOnly"] });
      setState("connected");
    } catch (e) {
      client.current?.socket.disconnect();
      client.current = null;
      setState("idle");
      setError(e?.message || String(e));
    }
  };
  const disconnect = () => {
    const current = client.current;
    client.current = null;
    current?.socket.disconnect();
    setState("closed");
    push({ info: "Déconnecté." });
  };
  const send = async (text) => {
    const message = text.trim();
    if (!message || state !== "connected") return;
    setInput("");
    try { await client.current.messages.say(message); } catch (e) { setError(e?.message || String(e)); }
  };

  const connected = state === "connected";
  // Aperçu de l'inventaire du joueur choisi, à côté du chat sur un écran large.
  const inventory = shownSlot && tracker?.data && html`<${PlayerItems} key=${shownSlot.slot} slot=${shownSlot} status=${status}
    tracker=${tracker} code=${room.code} compact />`;
  return html`<div class="stack full text-client">
    <p class="hint">Chat et commandes (<code>!hint</code>, <code>!remaining</code>…) sans lancer Archipelago. Les autres joueurs
      voient ce client rejoindre la partie.</p>
    ${!connected && html`<div class="row full">
      <select class="grow" value=${slot} disabled=${state === "connecting"} onChange=${(e) => setSlot(e.target.value)}>
        ${own.length > 0 && html`<optgroup label="Vos joueurs">${own.map((s) => html`<option value=${s.name}>${s.name} (${s.game})</option>`)}</optgroup>`}
        <optgroup label=${own.length ? "Autres joueurs" : "Joueurs"}>${status.slots.filter((s) => !own.includes(s))
          .map((s) => html`<option value=${s.name}>${s.name} (${s.game})</option>`)}</optgroup>
      </select>
      <input type="text" class="grow" placeholder="Mot de passe (si la partie en a un)" value=${password}
        onInput=${(e) => setPassword(e.target.value)} autocomplete="off" />
      <button type="button" disabled=${state === "connecting" || !slot} onClick=${connect}>
        ${state === "connecting" ? "Connexion…" : state === "closed" ? "Se reconnecter" : "Se connecter"}</button>
    </div>`}
    ${error && html`<div class="notice error full">${error}</div>`}
    <div class=${`client-main full ${lines.length > 0 && inventory ? "with-inventory" : ""}`}>
    <div class="stack full">
    ${lines.length > 0 && html`<div class="client-log full" ref=${log} role="log" aria-live="polite">
      ${shown.map((line) => html`<div key=${line.id} class=${line.info ? "hint" : line.wish ? "wish-hit" : ""}>
        ${line.info ? html`${options.heure && html`<time class="msg-time">${clock(line.time)}</time>`}${line.info}`
          : html`<${MessageLine} line=${line} options=${options} self=${slot} wishes=${wishes} mine=${mineNames} />`}</div>`)}
    </div>`}
    ${connected && html`<form class="row full" onSubmit=${(e) => { e.preventDefault(); send(input); }}>
      <${CommandInput} value=${input} onChange=${setInput} inputRef=${field} items=${targets.items} locations=${targets.locations} />
      <button type="submit" disabled=${!input.trim()}>Envoyer</button>
      <button type="button" class="ghost" onClick=${disconnect}>Se déconnecter</button>
    </form>
    ${apRoom && html`<p class="hint">${hintPointsText(apRoom)}</p>`}
    <div class="chips-row">${QUICK.map((q) => html`<button type="button" class="chip-btn" title=${q.title}
      onClick=${() => (q.fill ? (setInput(q.text), field.current?.focus()) : (!q.confirm || confirm(q.confirm)) && send(q.text))}>${q.label}</button>`)}</div>`}
    <${MessageOptions} options=${options} onChange=${setOptions} />
    ${lines.length > 0 && html`<p class="hint">Surlignés : les objets reçus ou envoyés par ${[...new Set([...own.map((s) => s.name), slot])].join(", ")}
      (sauf les objets sans importance).</p>`}
    </div>
    ${inventory && html`<aside class="client-inventory">${inventory}</aside>`}
    </div>
  </div>`;
}
