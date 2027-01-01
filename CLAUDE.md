# Notes pour les assistants IA

- Jeux non officiels : la clé `"games"` de `apworlds.json` est **réécrite automatiquement** par
  `tools/sync_sheet.py` (job `sync` du workflow `update-data.yml`) à partir de la feuille
  « Playable Worlds » du tableur des jeux du Discord d'Archipelago. Ne pas la modifier à la main : les
  réglages vont dans `"options"` (par nom de jeu du tableur), `"exclude"` et `"github"`. Seconde source : la liste
  des apworlds de johatrot (`INDEX_SHEET`, `read_index` dans `fetch_apworlds.py`, feuille « APWorlds ») apporte
  `playable` (`after_dark`, `unofficial`), `platform` et `note` aux jeux du tableur, et ajoute ses jeux absents du
  tableur avec un dépôt (`"list": "index"`, téléchargés en dernier, écartés si leur apworld est déjà fourni). Sa
  stabilité est indicative ; le tableur principal reste prioritaire. multiworld.gg (fork MultiworldGG, ses propres
  versions des mondes) n'est pas une source : il ne liste qu'un sous-ensemble des jeux déjà suivis.
- `tools/fetch_apworlds.py` trouve le dépôt de chaque jeu (colonne « Links & Downloads »), télécharge
  l'apworld de la dernière release (avec cache ETag et repli sur la dernière version connue), et écrit
  `site/data/apworld-credits.json` (auteurs, source, licence, infos du tableur). `extract_options.py`
  recopie les infos du tableur (stabilité, PR, 18+) dans `index.json` (`sheet`), que le site affiche.
  Détails dans la section « Jeux non officiels » du README.
- Choix du jeu (`GamePicker` dans `ui.js`) : favoris (étoile, `localStorage` `favoriteGames`, partagés entre les
  choix ouverts) et filtre par genre. Genres dans `site/data/genres.json`, relevés sur Wikidata par
  `tools/fetch_genres.py` (job `sync`, nom exact exigé, quelques minutes par passage) ; corrections dans
  `apworlds.json`, clé `"genres"`. Pas de source d'avis des joueurs sur les apworlds : ne pas inventer de note.
- Compteurs (`OptionCounter`) : le cœur n'accepte que des entiers, mais certains apworlds le sous-classent pour
  accepter `random`, `random-range-1-500`… par clé (Super Mario Galaxy). `ap_extract.py` l'essaie sur la classe et
  note `random_values` ; l'éditeur (`CounterValue` dans `editors.js`) propose alors ces tirages en mode avancé.
- Navigation : menu latéral (`Sidebar` dans `main.js`, barre « Menu » en haut sous 900 px, réglages repliés en bas).
  Accueil `#/` (`welcome.js`) : ce qu'est Archipelago, pour qui n'y a jamais joué ; l'éditeur est sur `#/editeur`.
  Son exemple animé (`demo.js`, bouton « Ouvrir un coffre ») est fictif.
- Visite guidée (`tour.js`, chapitres dans `tour-steps.js`, bouton « Visite guidée » du menu) : voile sombre percé autour
  d'un élément de la vraie page, bulle, et « Montre-moi » qui fait le geste. Toujours facultative : jamais lancée d'office
  (invitation à la première visite de l'accueil seulement), pause par Échap, reprise (`localStorage` `tour`). Les étapes visent
  des classes CSS : si un élément visé est renommé ou déplacé, mettre à jour `tour-steps.js`. Les chapitres sur les rooms
  (et les photos des cartes, onglet Écrans) utilisent la room d'exemple (`#/rooms/exemple`, `guide-room.js`), fictive et sans aucun appel au service : si la vraie
  page change de textes ou d'étapes, la suivre. Chapitre « Aller pêcher » : étapes `fishing: true`, seules affichées pendant la
  pêche ; « Montre-moi » y joue une vraie prise en lisant le libellé du bouton de la ligne (`catchFish`).
- DA « Carte de l'Archipel » (`styles.css`) : pages sur une feuille de parchemin (`.sheet`, `--bg`), cartes en feuillets
  (`--surface`), menu en planche de bois (`--wood*`), titres en Grenze Gotisch, texte en Lexend. Jour = clair, nuit =
  sombre (parchemin à la lanterne). Fond : la mer en canvas (`sea.js`, îles dans les marges libres autour de `.sheet`,
  réglage « Fond animé », figée si mouvement réduit), jamais sur l'overlay OBS. Dessins communs dans `art.js`.
- Pêche au large (`fishing.js`, bouton « Aller pêcher » du menu) : jeu d'attente sur la mer, la feuille roulée
  (`app-shell.fishing`, `.app-main` inerte, page gardée dessous). Chaque poisson porte une carte (`nextCard`, espèce
  par rareté : `speciesFor`) : les checks de la room ouverte (`useFishingFeed` dans `RoomPage`, tracker et datapackages
  déjà lus), sinon la démo (`DEMO_FEED`, `DEMO_CARDS`, catalogue « DEMO »). Pas de pièces ni de score : la seule
  récompense est la carte ; l'adresse (« Parfait ! », combo) donne de la chance au tirage (`luckOf`, `drawCard`). Geste :
  lancer, touches, ferrer (`createPond`) ; remontée sans échec possible (`REEL`), saut jusqu'au compteur (`jump`). La
  pêche doit se voir et se sentir (canne, gerbes, secousse, sillage, paillettes aux couleurs de la carte, ondes de choc,
  arrêt sur image au « Parfait ! », fête au compteur selon la prise : `celebrate`, éclair doux et feu d'artifice pour un
  événement, bords d'écran selon la situation : `edgeLayers`) ; mouvement réduit : ni gouttes, ni paillettes, ni éclair,
  ni secousse, ni saut, rien ne nage. Décor dans `fishing-scene.js` : île du lieu de pêche (paysage tiré du nom et du jeu
  du joueur, `biomeOf`), traversée quand on change de lieu (le monde glisse, les poissons suivent, rien n'apparaît ;
  fondu si mouvement réduit), courants, objets à la dérive, ombres des nuages ; l'île prend la droite de la mer (`cut`). Nouveaux checks : un banc (`banc`) les amène en premier. Jamais de spoiler, rien d'envoyé au
  serveur, aucun avantage en jeu. Catalogue en cartes (`.tcard`, un onglet par joueur) ; modificateur `is-wish`, pas
  `.wish` (pris par l'onglet Wishlist des rooms). Sauvegarde en `localStorage` (`fishing` : doublons ; `fishingAlbums` :
  5 rooms au plus). Lieu de pêche : toute la partie ou une île (monde d'un joueur, `spot`) ; paliers argent (3 exemplaires)
  et or (6) : `TIERS`. Cartes nouvelles rares exprès pour faire durer (`NEW_CHANCE`, `NEW_STEP`, `PITY`,
  `TREASURE_PRICE`) : nouvelle ou double tiré d'abord, puis le type, pour qu'aucun poisson visible ne trahisse une carte
  nouvelle. Collection partagée : `PUT /fishing` du Worker (table `fishing`, migration 0015, clés des cartes
  seulement, une ligne par inscrit ou `host`), renvoyée par `GET` de la room (`fishing` : `fishingSummary`), affichée par
  `FishingRoomCard` (collection commune, paliers de la room, classement) ; son bouton ouvre la pêche par l'événement
  `fishing:open`. Photos des cartes (`card-shots.js`, réglage `cardShots`, décoché par défaut) : pendant le partage
  d'écran, connexion « TextOnly » à la partie (`setShotWatch`, arrêtée par `stopSharing`) ; à un `itemSent` important
  trouvé par l'un des joueurs de l'inscrit, image du partage recadrée (`shotRect`, cadres par jeu dans
  `cardShotFrames`), 320 × 240 en WebP/JPEG < 40 Ko, envoyée par `PUT /shots/JOUEUR-LIEU` (table `card_shots`,
  migration 0016, KV `CODE/shot/…`, liste `shots` avec la room) ; la carte (`shot` dans `roomCards`) la montre dans
  `Art`. Une photo par check, jamais remplacée ; supprimées avec le joueur ou la room. Jamais sur l'overlay OBS.
- Page « Installer un jeu » (`#/installer?game=…`, `guides.js`) : liens d'installation des crédits (`download`,
  `release`, `links`, relevés par `fetch_apworlds.py`) et guides du jeu (`site/data/guides/`, relevés par
  `extract_options.py` dans `docs/` du monde, plus README du dépôt et notes de release passés par
  `fetch_apworlds.py --guides`). Les guides sont écrits par les auteurs des apworlds : `markdown.js`
  les rend en nœuds Preact, jamais en HTML brut (ne pas passer à `innerHTML` / `dangerouslySetInnerHTML`).
- Dans le navigateur, un apworld déposé (`data.js`, `local`) passe avant le jeu de la base : `gameEntry` renvoie
  d'abord l'entrée de la room (`source: "room"`, page d'une room), puis l'entrée locale (`source: "apworld"`), dont
  `server` décrit le jeu de la base remplacé (sa source, `core` ou non, est là).
- Ne pas recommiter de `.apworld` tiers dans `apworlds/` si l'auteur publie des releases : le dépôt ne
  doit pas redistribuer ce qu'il peut télécharger. Mentions légales : `LICENSE`, `THIRD_PARTY_LICENSES.md`,
  pied de page du site (`Footer` dans `site/js/main.js`).
- Tester les scripts en local sous Windows : `py -3`, et si erreur SSL, `SSL_CERT_FILE` vers le
  `ca-bundle.crt` de Git. Sans jeton GitHub, l'API limite à 60 requêtes par heure : tester sur un
  extrait de `apworlds.json`.
- `extract_options.py` charge les apworlds par lots, chacun dans son propre processus (temps et
  mémoire limités) ; un lot qui plante est coupé en deux jusqu'à isoler le fautif, signalé dans
  `index.json` (`errors`). `fetch_apworlds.py` écarte en amont les apworlds dont le manifeste ferait
  planter Archipelago pour tous les mondes (version mal formée, zip invalide).
- Rooms : le site appelle le service `worker/` (Cloudflare Worker + D1, publié par `deploy-worker.yml`),
  dont l'adresse est dans `site/js/config.js` (en local : `http://localhost:8787`, `npx wrangler dev`).
  L'hébergement passe par archipelago.gg (envoi par l'hôte). La génération se fait chez l'hôte ou en ligne :
  le service lance `generate-room.yml` (`tools/room_generate.py`), qui lit les YAML et renvoie la partie avec le
  secret partagé `GENERATOR_SECRET` ; fichiers dans le KV `FILES`. Le spoiler est toujours séparé de la partie.
  Apworlds de la room (table `room_apworlds`, KV `CODE/apworld/fichier` et ses options `CODE/apworld-data/fichier`) :
  envoyés par les joueurs avec leurs YAML (`shareApworlds`, fichier gardé en IndexedDB par `data.js`) ou par l'hôte ;
  ils passent avant ceux du site, pour la vérification (`setRoomGames`, page de la room seulement) et la génération. Comme n'importe quel hôte peut ainsi faire exécuter du code, Archipelago ne tourne que dans un conteneur
  Docker sans réseau (`--image`) : ne jamais lui passer le secret ni monter autre chose que AP, YAML et sortie.
  Toute nouvelle table ou colonne passe par une migration dans `worker/migrations/`.
  Jeux qui exigent leur ROM pour générer (champ `rom`, relevé par `ap_extract.py` via `stage_assert_generate`) :
  signalés par la vérification, génération en ligne refusée. Ne pas ajouter de dépôt de ROM (droits d'auteur, et
  le code d'un apworld de l'hôte pourrait la recopier dans la partie).
  Écrans des joueurs (overlay de stream, page `#/overlay/CODE/CLÉ`) : WebRTC entre navigateurs, mise en relation par le
  Durable Object `ScreenRoom` du Worker (une instance par room). `screens.js` : partage du joueur et liens des streamers ;
  `overlay.js` : la page de l'overlay ; `overlay-layout.js` : modèle des dispositions (mêmes limites que le Worker) ;
  `overlay-editor.js` : éditeur ; `screens-net.js` : WebSocket commun. Liens de l'overlay : table `overlay_links`
  (« espaces de partage », clé gardée en clair, liste visible et copiable par l'hôte et tous les inscrits ; `player_id`
  NULL pour l'hôte, sinon le joueur créateur, seul avec l'hôte à pouvoir renommer, régler ou supprimer ; `shared`
  inutilisée). Réglages de l'overlay d'un espace dans `config` (`spaceConfig` du Worker et `DEFAULT_SPACE` de
  `overlay-layout.js`, mêmes valeurs : mode auto ou dispositions par nombre d'écrans ; écrans superposés permis, signalés par l'éditeur),
  écran en vedette dans `featured`, son entendu dans `sound` (un seul joueur ; `AudioMix` de `screens.js` côté joueur,
  deux pistes audio toujours négociées, jeu puis voix dans l'ordre d'`AUDIO_CHANNELS` de `screens-net.js`, drapeau
  `audio` `{ jeu, voix }` du joueur relayé par le Durable Object), poussés aux overlays ouverts par le Durable Object (message `space`) ; `rooms.overlay_hash` n'est plus que l'ancienne clé unique, reprise
  dans la liste à la réouverture par l'hôte.
  Wishlists (`wishlist.js`, table `wishlists`, par nom de joueur dans la partie) : objets reçus d'après le tracker
  d'archipelago.gg, noms lus dans les datapackages ; le tracker est lu une fois par `RoomPage` pour tous les onglets.
  Inventaire de départ (sphère 0) : absent de l'API du tracker (`player_items_received` ne lit que les objets reçus) ;
  `GET /ap-inventory/<slot>` du Worker lit le tableau `received-table` du tracker générique d'archipelago.gg
  (inventaire avec le départ), `startingFrom` (`room-live.js`) en retire les objets reçus si les deux lectures concordent.
  Avancement (`spoiler.js`, onglet de l'hôte) : lecture du spoiler au format de `Spoiler.to_file` (BaseClasses.py,
  niveau 2 au moins pour le « Playthrough »), lieux reliés aux checks du tracker par les datapackages (un lieu sans
  numéro est un événement, non suivi). Le spoiler reste dans le navigateur de l'hôte (IndexedDB `room-spoilers`), sauf
  s'il ouvre l'onglet à des joueurs (`players.spoiler_access`) : copie dans le KV (`CODE/shared-spoiler`,
  `rooms.shared_spoiler`), lue par `GET /spoiler` (hôte ou joueur autorisé), supprimée au dernier joueur décoché.
  Équilibre entre les joueurs (`balance.js` : repliable en tête de l'onglet Avancement, et onglet Hôte avant l'hébergement) :
  lit le `.archipelago` (sortie de la génération en ligne, ou `.zip` déposé) avec `pickle.js`, qui lit le pickle comme
  des données (classes en `PyObject` inertes, jamais appelées : ne pas y ajouter d'exécution). Sphères `spheres` de
  la multidata (`get_sendable_spheres`, Archipelago 0.5+), résumé gardé en IndexedDB `room-balance`. Il dit où sont
  tous les objets : comme le spoiler, il ne quitte le navigateur de l'hôte que pour les joueurs à qui il ouvre l'onglet
  (envoyé avec le spoiler par `SpoilerSharing` : `PUT /balance`, KV `CODE/shared-balance`, `rooms.shared_balance`,
  migration 0017 ; retiré avec le spoiler) ; la vue ne nomme aucun objet. Un tel joueur voit toujours le dépliable : sans
  copie de l'hôte, il explique pourquoi et accepte le `.zip` du joueur (`useBalance(room, { download: false })`).
  « En ce moment » montre ce que seule la room sait, pas des comptes de checks (le tracker du site, UT, les donne
  exactement ; des chiffres approchés à côté embrouillaient) : qui attend qui (`helpers` : objets clés manquants d'un
  joueur à la portée de chacun) et qui peut aider (`gives`), plus un niveau en toutes lettres par joueur. Portée et
  niveau sont estimés (`reach`/`likely` : sphères faites au moins à moitié depuis la première, puis au prorata de ce
  qui est fait dans les suivantes) ; la mesure sûre (`limit`, première sphère où manque un objet clé) s'effondre en async.
- Trackers (`#/tracker`, section « Trackers » du README) : packs PopTracker relevés par `tools/fetch_trackers.py`
  (`site/data/trackers.json`, page HTML du tableur car l'export xlsx perd les liens multiples d'une cellule),
  téléchargés par le relais `/api/packs` du Worker. `tracker-engine.js` reproduit le format des packs d'après la
  documentation de PopTracker, sans reprendre son code (GPL-3.0). Lua (wasmoon) n'a accès à aucun objet JS :
  `enableProxy: false`, une seule passerelle `__js(op, …)` qui n'échange que des valeurs simples, l'interface
  PopTracker écrite en Lua (`tracker-lua.js`). Ne jamais exposer un objet JS à Lua (remontée jusqu'à `Function`).
  Connexion à la partie partagée (`openSession` dans `tracker-ap.js`, état rejoué à chaque abonné) entre le pack
  (`attachPack`) et la logique du jeu à la manière d'Universal Tracker (`ut.js`, `ut-worker.js`, `py/ut_core.py` :
  génération sans remplissage dans Pyodide, interface UT des apworlds respectée, code propre au site). Code des
  jeux officiels : `site/data/worlds/` fabriqué par `deploy.yml` (`build_ap_core.py --worlds`), jamais commité.
- Prévision avant génération (`forecast.js`, carte de l'éditeur et vérification de la room) : heuristiques sur les
  noms et valeurs des options, notées par rapport à la valeur par défaut (un YAML aux réglages par défaut donne
  toujours « Standard / Normale »). Après un changement des règles, relancer sur tous les jeux de `index.json` :
  aucune erreur, aucun écart aux réglages par défaut, et relire les options classées par catégorie (faux positifs).
  Les curseurs de la carte (`suggestSettings`) changent une option à la fois vers le niveau visé : vérifier aussi que
  le niveau annoncé est celui obtenu et qu'aucune proposition ne crée de risque.
- Lisibilité, y compris en stream : le site (pages des rooms surtout) doit rester lisible quand il est filmé
  ou intégré comme overlay dans un stream (source navigateur OBS) : textes assez grands et aérés, contrastes
  élevés en clair comme en sombre (pas de noir pur sous du blanc pur), information jamais portée par la
  seule couleur, mise en page qui tient dans une fenêtre étroite. À vérifier à chaque changement d'interface.
