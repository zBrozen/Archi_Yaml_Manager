// Chapitres de la visite guidée (tour.js) : textes, éléments éclairés, choses à essayer.
// Une étape : `page` (adresse où elle se passe) ou `editor: true` (un YAML est ouvert dans l'éditeur) ; `target`
// (sélecteur, ou liste par ordre de préférence) ; `title`, `text` ; `enter()` prépare la page.
// À essayer, toujours facultatif : `task` (consigne), `done()` (fait ?), `show` (ce que fait « Montre-moi » : `at`
// l'élément visé, `act` le geste, un clic par défaut) ; `auto` : passer à la suite dès que c'est fait.
import { html } from "../vendor/preact-htm.js";
import { roomsEnabled } from "./rooms-api.js";
import { exampleRoom } from "./guide-room.js";

const has = (selector) => () => !!document.querySelector(selector);
const EXAMPLE = "#/rooms/exemple";
const EXAMPLE_GAME = "A Short Hike"; // officiel, court, sans ROM

// Une tuile de jeu qu'on est sûr de trouver : le jeu d'exemple, sinon le premier de la liste (filtres du visiteur).
const gameTile = () => {
  const tiles = [...document.querySelectorAll(".game-tile")];
  return tiles.find((t) => t.querySelector(".game-name")?.textContent === EXAMPLE_GAME) || tiles[0];
};

// Change le premier réglage de l'option éclairée, comme le ferait le visiteur.
function changeOption(control) {
  if (control.tagName !== "SELECT") { control.click(); return; }
  control.selectedIndex = (control.selectedIndex + 1) % control.options.length;
  control.dispatchEvent(new Event("change", { bubbles: true }));
}

// Sur écran étroit, le menu est replié derrière son bouton.
const openMenu = () => {
  const toggle = document.querySelector(".side-toggle");
  if (toggle?.offsetParent && toggle.getAttribute("aria-expanded") === "false") toggle.click();
};

// Extrait du vrai YAML ouvert : nom, jeu et options changées.
function YamlExtract({ file }) {
  const js = file?.docs[0]?.js;
  if (!js) return null;
  const game = typeof js.game === "string" ? js.game : "";
  const options = Object.entries(js[game] || {}).slice(0, 4);
  return html`<pre class="tour-yaml">${[
    `name: ${js.name ?? ""}`, `game: ${game}`, `${game}:`,
    ...options.map(([key, value]) => `  ${key}: ${typeof value === "object" ? JSON.stringify(value) : value}`), "  …",
  ].join("\n")}</pre>`;
}

const CHAPTERS = [
  {
    id: "decouvrir", title: "Comprendre Archipelago", text: "Le principe du jeu, avec un exemple à essayer.",
    steps: [
      { page: "#/", target: ".welcome-hero .lead", title: "Chacun son jeu, objets mélangés",
        text: "Chaque joueur reste sur son propre jeu, mais ses objets sont cachés chez tout le monde. Ce que vous trouvez peut débloquer un ami." },
      { page: "#/", target: ".demo", title: "Voyez-le en action",
        text: "Quatre amis jouent ensemble. Ouvrez un coffre et suivez la pièce : elle part chez le joueur à qui appartient l'objet.",
        task: "Ouvrez un coffre", done: has(".demo[data-opened]:not([data-opened='0'])"), show: { at: ".demo-open" } },
      { page: "#/", target: ".welcome-steps", title: "Une partie en cinq étapes",
        text: "Jeu, YAML, génération, connexion, objectif. Les autres chapitres de la visite suivent ce même ordre." },
      { page: "#/", target: ".welcome-words", title: "Un mot inconnu ?",
        text: "YAML, check, apworld… Ce petit lexique reste sur l'accueil : revenez-y quand vous voulez." },
    ],
  },
  {
    id: "yaml", title: "Créer mon YAML", text: "Choisir un jeu, régler ses options, récupérer le fichier.",
    steps: [
      { page: "#/editeur", target: ".editor-home .drop", title: "Vous avez déjà un YAML ?",
        text: "Déposez-le ici pour le lire et le modifier. Sinon, on en crée un ensemble à l'étape suivante." },
      { page: "#/editeur", target: ".editor-home .picker", title: "Choisissez un jeu",
        text: "Cherchez par nom ou par genre. L'étoile garde vos jeux favoris en tête de liste.",
        task: "Cliquez sur un jeu", done: has(".game-tile.selected"), show: { at: gameTile } },
      { page: "#/editeur", target: ".editor-home .picker .full button", title: "Créez le fichier",
        text: "Le YAML démarre avec les réglages par défaut du jeu : il est déjà jouable tel quel.",
        task: "Créez le YAML", done: has(".editor"), auto: true,
        show: { at: ".editor-home .picker .full button", act: (button, ctx) => (button.disabled ? ctx.createYaml(EXAMPLE_GAME) : button.click()) } },
      { editor: true, noBack: true, target: ".player", title: "Votre nom dans la partie",
        text: "C'est le nom que verront les autres, et celui à donner pour se connecter. 16 caractères au plus." },
      { editor: true, target: ".forecast", title: "Une idée de ce qui vous attend",
        text: "Durée et difficulté estimées d'après vos réglages. Déplacez un curseur : le site propose les options à changer." },
      { editor: true, target: ".game .group[open] .opt", title: "Une option, une explication",
        text: "Chaque réglage est décrit. Ce que vous changez est signalé, et « Rétablir » revient en arrière.",
        task: "Changez ce réglage", done: has(".opt.changed"),
        show: { at: (target) => target?.querySelector(".opt-control :is(select, .segmented button:not(.active), .chip-btn:not(.active))"), act: changeOption } },
      { editor: true, target: ".toolbar .search", title: "Trop d'options ?",
        text: "Cherchez par mot-clé, ou affichez seulement celles que vous avez modifiées avec le bouton voisin." },
      { editor: true, target: ".toolbar-actions", title: "Récupérez votre fichier",
        text: "Téléchargez-le et donnez-le à l'hôte, ou déposez-le dans une room. Voici un extrait du vôtre :",
        extra: (ctx) => html`<${YamlExtract} file=${ctx.file} />` },
    ],
  },
  {
    id: "installer", title: "Installer un jeu", text: "Le programme, le jeu et son guide au même endroit.",
    steps: [
      { page: "#/installer", target: ".guides > section:nth-of-type(1)", title: "D'abord, Archipelago",
        text: "Le programme à installer une seule fois. Il relie votre jeu à la partie." },
      { page: "#/installer", target: ".guides .picker", title: "Ensuite, votre jeu",
        text: "Choisissez-le pour afficher ce qu'il lui faut.",
        task: "Cliquez sur un jeu", done: has(".guide"), show: { at: gameTile } },
      { page: "#/installer", target: [".guide", ".guides .picker"], title: "Suivez son guide",
        text: "Fichiers à télécharger, étapes et liens de l'auteur : tout est réuni sous la liste. La page a une adresse à partager." },
    ],
  },
  ...(roomsEnabled() ? [{
    id: "rooms", title: "Organiser une partie", text: "Une room d'exemple, de l'invitation à la mise en ligne.",
    start: exampleRoom.reset,
    steps: [
      { page: "#/rooms", target: ".home > form:nth-of-type(1)", title: "On vous a donné un code ?",
        text: "Saisissez-le ici, choisissez un pseudo, puis déposez votre YAML. C'est tout ce qu'un joueur a à faire." },
      { page: "#/rooms", target: ".home > form:nth-of-type(2)", title: "Ou c'est vous l'hôte",
        text: "Créez une room pour réunir les YAML de vos amis. Inutile d'en créer une maintenant : on passe sur un exemple." },
      { page: EXAMPLE, enter: () => exampleRoom.tab("joueurs"), target: ".ex-invite-row", title: "Invitez vos amis",
        text: "Cette room est fictive, rien n'est envoyé. En vrai, vous partagez le code ou le lien d'invitation.",
        task: "Invitez vos amis", done: has(".ex-players tbody tr:nth-child(3)"), show: { at: ".ex-invite" } },
      { page: EXAMPLE, enter: () => { exampleRoom.ready(); exampleRoom.tab("joueurs"); }, target: ".ex-players", title: "Chacun dépose son YAML",
        text: "Vous voyez qui est arrivé, avec quel jeu, et qui manque encore." },
      { page: EXAMPLE, enter: () => { exampleRoom.ready(); exampleRoom.tab("hote"); }, target: ".ex-check", title: "Vérifiez",
        text: "L'onglet Hôte relit tous les YAML et signale les erreurs avant qu'elles ne bloquent la partie.",
        task: "Vérifiez la room", done: has(".ex-check .notice.ok"), show: { at: ".ex-check button" } },
      { page: EXAMPLE, enter: () => { exampleRoom.checked(); exampleRoom.tab("hote"); }, target: ".ex-generate", title: "Générez",
        text: "Archipelago mélange les objets de tous les jeux. Le site peut le faire en ligne pour vous.",
        task: "Générez la partie", done: has(".ex-generated"), show: { at: ".ex-generate button" } },
      { page: EXAMPLE, enter: () => { exampleRoom.generated(); exampleRoom.tab("hote"); }, target: ".ex-host", title: "Mettez en ligne",
        text: "La partie tourne sur archipelago.gg. Une fois le lien collé, tous les joueurs voient l'adresse du serveur.",
        task: "Enregistrez le lien", done: has(".server-address"), show: { at: ".ex-host button" } },
    ],
  }, {
    id: "partie", title: "Suivre la partie", text: "Progression, objets attendus et trackers.",
    start: () => { exampleRoom.reset(); exampleRoom.online("partie"); },
    steps: [
      { page: EXAMPLE, enter: () => exampleRoom.online("partie"), target: ".server-address", title: "L'adresse pour jouer",
        text: "Chaque joueur la saisit dans son jeu, avec son nom. Elle reste visible en haut de la room." },
      { page: EXAMPLE, enter: () => exampleRoom.online("partie"), target: ".ex-progress", title: "La progression de chacun",
        text: "Dans une vraie room, ces chiffres se mettent à jour tout seuls. Ici, c'est vous qui faites avancer la partie.",
        task: "Jouez un moment", done: has(".ex-progress:not([data-turn='0'])"), show: { at: ".ex-progress .ex-play" } },
      { page: EXAMPLE, enter: () => exampleRoom.online("wishlist"), target: ".ex-wishes", title: "Les objets que vous attendez",
        text: "Notez-les dans votre wishlist : ils passent au vert à l'arrivée, et la room vous prévient.",
        task: "Jouez jusqu'à recevoir un objet", done: has(".ex-wishes .wish.got"), show: { at: ".ex-wishes .ex-play" } },
      { page: "#/tracker", target: [".tracker-page .card", ".tracker-page"], title: "Que puis-je faire maintenant ?",
        text: "Le tracker répond à cette question : connecté à votre partie, il montre les endroits accessibles avec vos objets." },
    ],
  }] : []),
  {
    id: "menu", title: "Le menu et les réglages", text: "Se repérer, et adapter le site à son goût.",
    steps: [
      { page: "#/", enter: openMenu, target: ".site-nav", title: "Tout part d'ici",
        text: "Éditeur pour votre YAML, Installer pour votre jeu, Rooms et Trackers pour la partie." },
      { page: "#/", enter: () => { openMenu(); document.querySelector(".side-settings").open = true; }, target: ".side-settings", title: "Vos réglages",
        text: "Thème, langue des descriptions, fond animé. Le mode avancé ajoute les tirages au sort et le YAML brut." },
      { page: "#/", enter: openMenu, target: ".side-fishing:not(.side-tour)", title: "Bloqué dans la partie ?",
        text: "Allez pêcher en attendant qu'un ami trouve votre objet. C'est juste pour le plaisir." },
    ],
  },
];

export default CHAPTERS;
