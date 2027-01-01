// Chapitres de la visite guidée (tour.js) : textes, éléments éclairés, choses à essayer.
// Une étape : `page` (adresse où elle se passe) ou `editor: true` (un YAML est ouvert dans l'éditeur) ; `target`
// (sélecteur, ou liste par ordre de préférence) ; `title`, `text` ; `enter()` prépare la page.
// À essayer, toujours facultatif : `task` (consigne), `done()` (fait ?), `show` (ce que fait « Montre-moi » : `at`
// l'élément visé, `act` le geste, un clic par défaut) ; `auto` : passer à la suite dès que c'est fait.
// Pêche au large : `fishing: true` (la feuille est roulée) ; `sea: true` éclaire toute la mer ; `leave()` range l'étape.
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
const setMenu = (open) => {
  const toggle = document.querySelector(".side-toggle");
  if (toggle?.offsetParent && toggle.getAttribute("aria-expanded") === String(!open)) toggle.click();
};
const openMenu = () => setMenu(true);
const closeMenu = () => setMenu(false);

// Une prise complète, au rythme du jeu : lancer, attendre que ça morde, ferrer, remonter.
async function catchFish(button, ctx, wanted) {
  const end = Date.now() + 45000;
  let landing = 0;
  while (wanted() && Date.now() < end && !document.querySelector(".fishing-catch")) {
    const label = button.textContent.trim();
    if (/^(Remonter|Ça remonte)/.test(label)) landing = Date.now() + 1800; // le poisson saute : ne pas relancer
    if (/^(Ferrer|Remonter)/.test(label) || (label.startsWith("Lancer") && Date.now() > landing)) button.click();
    await new Promise((resolve) => setTimeout(resolve, 180));
  }
}
const catalogue = (open) => {
  const shown = !!document.querySelector(".fishing-modal");
  if (open && !shown) document.querySelector(".fishing-buttons button")?.click();
  if (!open && shown) document.querySelector(".fishing-modal button")?.click();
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
      { page: "#/", target: ".welcome-hero .lead", title: "Le principe",
        text: "Chaque joueur joue à son propre jeu, mais les objets de tous les jeux sont mélangés. Vous pouvez donc trouver un objet pour un ami." },
      { page: "#/", target: ".demo", title: "Un exemple",
        text: "Quatre amis jouent ensemble. Ouvrez un coffre : l'objet est envoyé au joueur à qui il appartient.",
        task: "Ouvrez un coffre", done: has(".demo[data-opened]:not([data-opened='0'])"), show: { at: ".demo-open" } },
      { page: "#/", target: ".welcome-steps", title: "Les étapes d'une partie",
        text: "Voici ce qu'il faut faire, dans l'ordre, pour jouer une partie." },
      { page: "#/", target: ".welcome-words", title: "Le lexique",
        text: "Les mots YAML, check ou apworld sont expliqués ici, sur la page d'accueil." },
    ],
  },
  {
    id: "yaml", title: "Créer mon YAML", text: "Choisir un jeu, régler ses options, récupérer le fichier.",
    steps: [
      { page: "#/editeur", target: ".editor-home .drop", title: "Vous avez déjà un YAML ?",
        text: "Déposez-le ici pour le modifier. Sinon, passez à l'étape suivante pour en créer un." },
      { page: "#/editeur", target: ".editor-home .picker", title: "Choisissez un jeu",
        text: "Cherchez par nom ou par genre. Cliquez sur l'étoile pour mettre un jeu en favori.",
        task: "Cliquez sur un jeu", done: has(".game-tile.selected"), show: { at: gameTile } },
      { page: "#/editeur", target: ".editor-home .picker .full button", title: "Créez le fichier",
        text: "Le YAML est créé avec les réglages par défaut du jeu. Vous pouvez les garder ou les changer.",
        task: "Créez le YAML", done: has(".editor"), auto: true,
        show: { at: ".editor-home .picker .full button", act: (button, ctx) => (button.disabled ? ctx.createYaml(EXAMPLE_GAME) : button.click()) } },
      { editor: true, noBack: true, target: ".player", title: "Votre nom dans la partie",
        text: "Les autres joueurs verront ce nom, et vous en aurez besoin pour vous connecter. 16 caractères maximum." },
      { editor: true, target: ".forecast", title: "Durée et difficulté",
        text: "Ce sont des estimations d'après vos réglages. Déplacez un curseur pour voir quelles options changer." },
      { editor: true, target: ".game .group[open] .opt", title: "Les options",
        text: "Chaque option a une description. « Rétablir » remet la valeur par défaut.",
        task: "Changez ce réglage", done: has(".opt.changed"),
        show: { at: (target) => target?.querySelector(".opt-control :is(select, .segmented button:not(.active), .chip-btn:not(.active))"), act: changeOption } },
      { editor: true, target: ".toolbar .search", title: "Chercher une option",
        text: "Cherchez par mot-clé. Le bouton à côté affiche seulement les options modifiées." },
      { editor: true, target: ".toolbar-actions", title: "Téléchargez le fichier",
        text: "Donnez-le à l'hôte ou déposez-le dans une room. Voici un extrait du vôtre :",
        extra: (ctx) => html`<${YamlExtract} file=${ctx.file} />` },
    ],
  },
  {
    id: "installer", title: "Installer un jeu", text: "Installer Archipelago, puis votre jeu.",
    steps: [
      { page: "#/installer", target: ".guides > section:nth-of-type(1)", title: "Installez Archipelago",
        text: "Ce programme connecte votre jeu à la partie. Il s'installe une seule fois." },
      { page: "#/installer", target: ".guides .picker", title: "Choisissez votre jeu",
        text: "Cliquez dessus pour voir ce qu'il faut installer.",
        task: "Cliquez sur un jeu", done: has(".guide"), show: { at: gameTile } },
      { page: "#/installer", target: [".guide", ".guides .picker"], title: "Le guide du jeu",
        text: "Vous y trouvez les fichiers à télécharger et les étapes d'installation. Vous pouvez partager le lien de la page." },
    ],
  },
  ...(roomsEnabled() ? [{
    id: "rooms", title: "Organiser une partie", text: "Inviter des amis, générer et mettre en ligne, avec une room d'exemple.",
    start: exampleRoom.reset,
    steps: [
      { page: "#/rooms", target: ".home > form:nth-of-type(1)", title: "Rejoindre une room",
        text: "Entrez le code donné par l'hôte, choisissez un pseudo, puis déposez votre YAML." },
      { page: "#/rooms", target: ".home > form:nth-of-type(2)", title: "Créer une room",
        text: "Si vous organisez la partie, créez une room pour réunir les YAML. Pas besoin d'en créer une maintenant, la suite utilise un exemple." },
      { page: EXAMPLE, enter: () => exampleRoom.tab("joueurs"), target: ".ex-invite-row", title: "Invitez vos amis",
        text: "Cette room est un exemple, rien n'est envoyé. Dans une vraie room, partagez le code ou le lien d'invitation.",
        task: "Invitez vos amis", done: has(".ex-players tbody tr:nth-child(3)"), show: { at: ".ex-invite" } },
      { page: EXAMPLE, enter: () => { exampleRoom.ready(); exampleRoom.tab("joueurs"); }, target: ".ex-players", title: "Chacun dépose son YAML",
        text: "La liste montre les joueurs, leur jeu et ceux qui n'ont pas encore déposé leur YAML." },
      { page: EXAMPLE, enter: () => { exampleRoom.ready(); exampleRoom.tab("hote"); }, target: ".ex-check", title: "Vérifiez",
        text: "Dans l'onglet Hôte, le site cherche les erreurs dans tous les YAML.",
        task: "Vérifiez la room", done: has(".ex-check .notice.ok"), show: { at: ".ex-check button" } },
      { page: EXAMPLE, enter: () => { exampleRoom.checked(); exampleRoom.tab("hote"); }, target: ".ex-generate", title: "Générez",
        text: "La génération mélange les objets de tous les jeux. Elle peut se faire en ligne, sans rien installer.",
        task: "Générez la partie", done: has(".ex-generated"), show: { at: ".ex-generate button" } },
      { page: EXAMPLE, enter: () => { exampleRoom.generated(); exampleRoom.tab("hote"); }, target: ".ex-host", title: "Mettez en ligne",
        text: "La partie est hébergée sur archipelago.gg. Collez son lien ici pour que les joueurs voient l'adresse du serveur.",
        task: "Enregistrez le lien", done: has(".server-address"), show: { at: ".ex-host button" } },
    ],
  }, {
    id: "partie", title: "Suivre la partie", text: "La progression, la wishlist et les trackers.",
    start: () => { exampleRoom.reset(); exampleRoom.online("partie"); },
    steps: [
      { page: EXAMPLE, enter: () => exampleRoom.online("partie"), target: ".server-address", title: "L'adresse pour jouer",
        text: "Chaque joueur entre cette adresse et son nom dans son jeu. Elle est toujours affichée en haut de la room." },
      { page: EXAMPLE, enter: () => exampleRoom.online("partie"), target: ".ex-progress", title: "La progression de chacun",
        text: "Dans une vraie room, ces chiffres se mettent à jour tout seuls. Ici, cliquez sur le bouton pour faire avancer l'exemple.",
        task: "Jouez un moment", done: has(".ex-progress:not([data-turn='0'])"), show: { at: ".ex-progress .ex-play" } },
      { page: EXAMPLE, enter: () => exampleRoom.online("wishlist"), target: ".ex-wishes", title: "Les objets que vous attendez",
        text: "Ajoutez-les à votre wishlist. La room vous prévient quand vous les recevez.",
        task: "Jouez jusqu'à recevoir un objet", done: has(".ex-wishes .wish.got"), show: { at: ".ex-wishes .ex-play" } },
      { page: "#/tracker", target: [".tracker-page .card", ".tracker-page"], title: "Le tracker",
        text: "Connecté à votre partie, il montre les endroits où vous pouvez aller avec vos objets." },
    ],
  }] : []),
  {
    id: "menu", title: "Le menu et les réglages", text: "Les pages du site et les réglages.",
    steps: [
      { page: "#/", enter: openMenu, leave: closeMenu, target: ".site-nav", title: "Le menu",
        text: "Éditeur sert à créer un YAML, Installer un jeu à préparer votre jeu, Rooms et Trackers à suivre une partie." },
      { page: "#/", enter: () => { openMenu(); document.querySelector(".side-settings").open = true; }, leave: closeMenu, target: ".side-settings", title: "Vos réglages",
        text: "Changez le thème, la langue des descriptions ou le fond animé. Le mode avancé ajoute les valeurs aléatoires et le YAML brut." },
      { page: "#/", enter: openMenu, leave: closeMenu, target: ".side-fishing:not(.side-tour)", title: "La pêche",
        text: "Un petit jeu pour patienter quand vous êtes bloqué. Il a son propre chapitre dans la visite." },
    ],
  },
  {
    id: "peche", title: "Aller pêcher", text: "Comment pêcher, et comment ajouter des photos aux cartes.",
    start: exampleRoom.reset,
    steps: [
      { page: "#/", enter: openMenu, leave: closeMenu, target: ".side-fishing:not(.side-tour)", title: "La pêche",
        text: "Un petit jeu pour patienter quand vous êtes bloqué. Il ne donne aucun avantage dans la partie.",
        task: "Cliquez sur « Aller pêcher »", done: has(".fishing-hud"), auto: true, show: { at: ".side-fishing:not(.side-tour)" } },
      { fishing: true, sea: true, title: "Pêchez une carte",
        text: "Cliquez près d'un poisson, puis sur « Ferrer ! » quand il mord. S'il résiste, cliquez encore pour le remonter.",
        task: "Attrapez un poisson", done: has(".fishing-catch"), show: { at: ".fishing-action", act: catchFish } },
      { fishing: true, target: ".fishing-hud", title: "Les cartes",
        text: "Ici, les cartes sont des exemples. Depuis une room, ce sont les objets trouvés dans la partie. La liste permet de choisir un joueur." },
      { fishing: true, enter: () => catalogue(true), leave: () => catalogue(false), target: ".fishing-panel", title: "Le catalogue",
        text: "Il montre vos cartes et celles qui manquent. Une carte devient argentée à 3 exemplaires, puis dorée à 6." },
      ...(roomsEnabled() ? [
        { page: EXAMPLE, enter: () => exampleRoom.online("ecrans"), target: ".ex-share", title: "Des photos sur les cartes",
          text: "Une carte peut montrer votre écran de jeu. Pour cela, partagez votre écran dans l'onglet Écrans de la room. Ici, c'est un faux écran.",
          task: "Lancez le partage", done: has(".ex-screen"), show: { at: ".ex-share button" } },
        { page: EXAMPLE, enter: () => exampleRoom.sharing(), target: ".ex-shots", title: "Cochez l'option",
          text: "Elle est désactivée par défaut. La photo montre tout ce qui est à l'écran, même les notifications. Vous pouvez choisir la zone à photographier.",
          task: "Cochez la case", done: has(".ex-shots input:checked"), show: { at: ".ex-shots input" } },
        { page: EXAMPLE, enter: () => exampleRoom.sharing(true), target: ".ex-find", title: "La photo sur la carte",
          text: "Quand vous trouvez un objet important, une photo est prise et ajoutée à sa carte. Toute la room peut la voir. Vous pouvez supprimer vos photos.",
          task: "Trouvez un objet", done: has(".ex-find .tcard"), show: { at: ".ex-find button" } },
      ] : []),
    ],
  },
];

export default CHAPTERS;
