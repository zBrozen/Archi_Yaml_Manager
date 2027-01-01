# Archipelago YAML Manager

Un site pour ouvrir, lire et modifier les fichiers YAML de joueur d'[Archipelago](https://archipelago.gg)
sans éditer le code à la main.

- **Déposer un YAML** : chaque option s'affiche avec son explication et un réglage adapté
  (oui/non, liste de choix, curseur, liste d'objets…). Les options communes à tous les jeux sont expliquées en français.
- **Descriptions en français (facultatif)** : les descriptions des options sont affichées en anglais, comme dans
  Archipelago. Le menu « Descriptions FR » en haut de page affiche à la place une traduction automatique
  (voir ci-dessous), approximative. Un jeu lu depuis un apworld déposé par le joueur n'a que l'original anglais.
- **Mode simple (par défaut)** : une valeur par option, uniquement des valeurs valides. Les lignes à poids 0
  des modèles (`random: 0`, `random-low: 0`…) sont masquées : l'option apparaît avec sa seule valeur active.
- **Mode avancé** (interrupteur en haut de page) : tirages au sort, tables de poids avec le pourcentage de chance
  de chaque valeur, options de plando et YAML brut.
- **Repérer les problèmes** : option inconnue ou supprimée, valeur hors limites, nom d'objet invalide,
  YAML écrit pour une ancienne version d'Archipelago.
- **Prévision avant génération** : une estimation de la difficulté et de la durée de la partie par rapport aux
  réglages par défaut du jeu (logique plus exigeante, glitchs, pièges, entrées mélangées, objectif plus long,
  aides au départ…), recalculée à chaque changement, et les réglages qui risquent de bloquer : glitchs ou absence
  de logique (les objets des autres joueurs peuvent devenir inaccessibles), trop de lieux exclus (la génération
  échoue), objectif qui demande plus qu'il n'en existe, options contradictoires. Rien n'est simulé : l'estimation
  se lit dans les noms et valeurs des options (`site/js/forecast.js`), seule la génération dit si la partie est possible.
  Les deux jauges sont des curseurs : en visant un autre niveau, le site propose les options à changer (logique,
  pièges, objectif, lieux mélangés…), à appliquer d'un clic. Il ne touche jamais aux réglages qui engagent les autres
  joueurs (glitchs, DeathLink, équilibrage, objets envoyés aux autres) et écarte toute proposition qui créerait un risque.
- **Exporter** : le fichier contient toutes les options du jeu, comme les modèles d'Archipelago ; celles qui
  manquaient sont ajoutées à leur valeur par défaut, avec leur description en commentaire. Le reste du fichier
  (commentaires, mise en forme) est conservé, et une table de poids garde sa forme (la valeur choisie prend
  le poids, les autres passent à 0).
- **Partir de zéro** : créer un YAML vide pour n'importe quel jeu de la base.
- **Jeux non officiels** : le fichier `.apworld` du jeu est obligatoire. Le joueur le dépose avec son YAML
  (ou dans l'encadré qui le demande) et le site le lit avec Archipelago lui-même, exécuté dans le navigateur
  par [Pyodide](https://pyodide.org) : options, descriptions, noms d'objets et règles sont alors exactement
  ceux du jeu. Tant que l'apworld manque, le téléchargement est bloqué. L'apworld est ensuite mémorisé
  dans le navigateur du joueur (on peut l'oublier depuis l'accueil).
- **Apworld plus récent que celui du serveur** : un apworld déposé passe toujours avant celui de la base du site
  (souvent en retard sur le tableur ou sur la dernière release), y compris pour un jeu officiel. La page du jeu le
  signale et propose de revenir à celui du serveur ; un YAML qui demande une version plus récente que celle du
  serveur propose de déposer l'apworld. L'apworld mémorisé est oublié de lui-même quand le serveur passe à une
  version au moins aussi récente. Le fichier lui-même est gardé dans le navigateur (IndexedDB) pour partir dans
  les rooms avec les YAML de son jeu (voir « Génération en ligne »).

- **Rooms** : un hôte crée une room, les joueurs la rejoignent avec un code court et leur pseudo, et y déposent
  leurs YAML (un fichier par jeu). L'hôte vérifie la room, télécharge tous les YAML pour générer la partie avec
  son Archipelago, puis l'héberge sur archipelago.gg : chaque joueur retrouve l'adresse, le tracker et ses fichiers
  sur la page de la room. Voir la section « Rooms ».
- **Installer un jeu** (page `#/installer`) : pour chaque jeu de la base, ce qu'il faut pour y jouer sans
  chercher sur GitHub : Archipelago (version du site), le lien direct de l'apworld des jeux non officiels et
  comment l'installer, les liens de l'auteur (tableur), le tracker s'il existe, et de quoi préparer le jeu (mod,
  client, patch…) : les guides d'archipelago.gg (dossier `docs/` du monde), et pour les jeux non officiels le
  README de leur dépôt et les notes de leur release. L'éditeur et les rooms y renvoient.
- **Trackers** : les packs [PopTracker](https://github.com/black-sliver/PopTracker) des jeux s'ouvrent
  directement dans le site (objets, cartes, lieux accessibles), et la logique du jeu donne les lieux en logique,
  comme Universal Tracker, pour tous les jeux. Le tout suit la partie en direct. Voir la section « Trackers ».
- **Visite guidée** (bouton « Visite guidée » du menu, `site/js/tour.js`) : sept chapitres courts qui éclairent chaque
  élément et disent quoi en faire, avec « Montre-moi » pour voir le geste. On la met en pause ou on la quitte quand on
  veut. Une **room d'exemple** (`#/rooms/exemple`) montre une partie fictive, de l'invitation aux objets reçus,
  avec un écran de jeu fictif pour voir les photos des cartes de la pêche.
- **Pêche au large** (bouton « Aller pêcher » du menu, `site/js/fishing.js`) : un petit jeu d'attente pour un joueur
  bloqué. La feuille se roule et laisse la mer. Chaque poisson porte une carte : un check de la room ouverte (sinon
  d'une partie de démonstration, avec des cartes fictives). Son espèce et son étiquette disent la rareté de l'objet
  (sardine : ordinaire ; rouget ou poisson-lanterne : utile ; raie, espadon ou kraken : progression ; murène : piège ;
  poisson doré : objet d'une wishlist) ; plus la carte est précieuse, plus le poisson est rusé (méfiant, caché,
  rapide, nocturne) et plus il résiste à la remontée. On lance la ligne près de celui qu'on veut, on ferre quand il
  mord, on le remonte : il saute jusqu'au compteur et sa carte rejoint le catalogue (un onglet par joueur de la room,
  cartes face visible ou de dos pour celles à pêcher). Les doubles donnent des doublons, qui achètent des cartes au
  trésor (le prochain poisson porte une carte manquante de l'île choisie). On pêche dans toute la partie ou au large
  d'une île (le monde d'un joueur) pour la compléter : changer de lieu, c'est une traversée, et chaque île a son
  paysage (tropical, forêt, rochers et phare, volcan, glaces, ruines), tiré du nom du joueur et de son jeu. Les cartes
  nouvelles sont rares exprès (8 % de chance, un peu plus à chaque double d'affilée, certaine après 25 doubles ; carte
  au trésor à 200 doublons, soit environ une demi-heure de pêche) : environ une prise sur cinq ou six, soit un bon
  quart d'heure pour une île d'une douzaine de cartes. Une carte repêchée s'améliore : argentée au 3ᵉ exemplaire,
  dorée au 6ᵉ. L'adresse paie en chance : un « Parfait ! » et les prises enchaînées rendent les cartes rares,
  nouvelles et brillantes plus fréquentes. Chaque nouveau check de la partie amène un banc, qui porte ces checks tout
  frais. Quand un objet de progression ou de wishlist arrive pour l'un de vos joueurs, le jeu vous renvoie jouer. La
  collection est sauvegardée dans le navigateur ; celle d'un joueur inscrit (ou de l'hôte) est aussi envoyée à la room
  (`PUT /api/rooms/CODE/fishing`, table `fishing`) : la page de la room montre la collection commune (checks pêchés
  par quelqu'un), ses paliers (25, 50, 75 %, toute la partie) et le classement des pêcheurs. Aucun spoiler : les
  cartes sont des objets déjà envoyés dans la partie. Jamais sur l'overlay.

Hors rooms, tout se passe dans le navigateur : les fichiers des joueurs ne sont envoyés nulle part.

## Comment le site reste à jour

Les options ne sont pas recopiées à la main. Le workflow GitHub
[`update-data.yml`](.github/workflows/update-data.yml) tourne chaque jour :

1. il recopie dans `apworlds.json` la liste des jeux du tableur du Discord d'Archipelago
   ([`tools/sync_sheet.py`](tools/sync_sheet.py)) ;
2. il télécharge la dernière release d'Archipelago et y ajoute les apworlds de ces jeux (voir ci-dessous) ;
3. il charge tous les jeux avec Archipelago et exporte leurs options en JSON dans `site/data/`
   ([`tools/extract_options.py`](tools/extract_options.py)), ainsi que leurs guides (`site/data/guides/`) ;
4. il traduit en français les descriptions nouvelles ou modifiées
   ([`tools/translate_docs.py`](tools/translate_docs.py)) ;
5. il construit `site/data/ap-core.zip`, la copie d'Archipelago utilisée par le navigateur pour lire
   les apworlds des joueurs ([`tools/build_ap_core.py`](tools/build_ap_core.py)) ;
6. si quelque chose a changé, il enregistre les données et republie le site.

Le genre des jeux (filtre « Genre » du choix du jeu) vient de [Wikidata](https://www.wikidata.org)
([`tools/fetch_genres.py`](tools/fetch_genres.py), dans `site/data/genres.json`) : un jeu n'y est retenu que si
son nom ou un alias est exactement celui du jeu, et ses genres sont ramenés à une vingtaine de genres du site.
Wikidata limitant fort les requêtes, chaque passage ne cherche que les jeux nouveaux (un jeu non trouvé est
recherché de nouveau un mois plus tard), pendant dix minutes au plus. Les jeux faits pour Archipelago n'y sont
souvent pas : on corrige à la main dans `apworlds.json`, clé `"genres"`, par nom de jeu, avec une liste de genres
du site (`"APQuest": ["puzzle"]`) ou l'élément Wikidata du jeu (`"Nom du jeu": "Q…"`). Les favoris
(étoile sur un jeu) restent dans le navigateur.

On peut aussi le lancer à la main depuis l'onglet **Actions** de GitHub (« Mettre à jour les options »),
éventuellement en indiquant une version précise d'Archipelago.

## Traduction des descriptions

Les descriptions sont traduites par [Argos Translate](https://github.com/argosopentech/argos-translate),
un traducteur libre qui fonctionne hors ligne : pas de compte, pas de clé, pas de quota.
Les traductions sont gardées dans [`translations/fr.json`](translations/fr.json) (texte anglais → texte français) :
une description déjà traduite ne l'est plus jamais, seules les nouvelles passent par Argos.

Le code entre backticks (` ``!hint`` `), les liens et les étiquettes en début de ligne (`None:`, `**Fast:**`, souvent des
valeurs d'option) ne sont pas traduits.

**Corriger une traduction** : modifier le texte français dans `translations/fr.json` puis pousser sur `main`.
La mise à jour reprend la correction dans les données du site.

## Jeux non officiels

Tous les jeux de la [liste des jeux du Discord d'Archipelago](https://docs.google.com/spreadsheets/d/1iuzDTOAvdoNe8Ne8i461qGNucg5OuEoF-Ikqs8aUQZw)
(feuille « Playable Worlds ») sont ajoutés à la base du site, sans rien faire à la main :

1. [`tools/sync_sheet.py`](tools/sync_sheet.py) réécrit la clé `"games"` de [`apworlds.json`](apworlds.json) :
   un jeu par ligne du tableur, avec sa stabilité (`Stable`, `Unstable`, `Broken on Main`), son statut
   d'intégration (`In Review`, `Not PRing`) et l'indication 18+. Les jeux déjà officiels (`Core`) et ceux
   sans lien GitHub ou GitLab (apworld publié sur Discord, itch.io…) sont laissés de côté.
   La [liste des apworlds de johatrot](https://docs.google.com/spreadsheets/d/11rQWNdF4dAuVq-bfsECvZnONyJujcp5O6Q_2Strish0)
   (feuille « APWorlds », tenue sur le serveur non officiel, qui rassemble plusieurs listes dont ce tableur)
   complète la liste :
   - pour un jeu du tableur, l'endroit où il se joue s'il est banni du serveur principal (`playable` :
     `after_dark` pour le serveur 18+, `unofficial` pour le serveur non officiel), sa plateforme
     (`platform`) et la remarque de la liste (`note`) ;
   - ses jeux absents du tableur, s'ils ont un lien GitHub ou GitLab et ne sont pas inclus à Archipelago, sont
     ajoutés avec `"list": "index"`, leur dépôt et leur lien recopiés. Leur stabilité vient de cette liste
     (`Yes`/`Fairly` → `Stable`, `No`/`Probably Not` → `Unstable`, `Broken` → `Broken on Main`, rien pour
     `Unknown`), qui ne la donne qu'à titre indicatif. Les autres versions d'un jeu (« (Alternate - …) »)
     et un jeu dont le dépôt ne publie que lui, déjà dans le tableur sous un autre nom, sont laissés de côté.
   Si cette liste est illisible, ce qu'elle avait apporté à la dernière synchronisation est gardé.
2. [`tools/fetch_apworlds.py`](tools/fetch_apworlds.py) trouve le dépôt de chaque jeu dans la colonne
   « Links & Downloads » et télécharge l'apworld de sa dernière release. Si le dépôt publie plusieurs jeux,
   il prend le fichier qui porte le nom du jeu, et refuse un apworld d'un autre jeu. Les jeux de la seule liste
   de johatrot passent en dernier : celui dont l'apworld (nom de fichier ou jeu de son `archipelago.json`) est
   déjà fourni par un autre jeu est écarté.
3. Sur le site, ces jeux apparaissent dans la liste de choix, rangés par stabilité, avec une mention 18+,
   et leur page affiche les mêmes badges, ainsi que « After Dark » ou « Serveur non officiel ». La page
   « Installer un jeu » montre aussi la plateforme et la remarque de la liste de johatrot, et la vérification
   d'une room signale les jeux interdits sur le Discord d'Archipelago.

Un jeu sans release avec un `.apworld` est simplement ignoré (résumé à la fin du journal du workflow).
Les apworlds téléchargés et les réponses de l'API GitHub sont gardés en cache d'une exécution à l'autre :
un téléchargement qui échoue reprend la dernière version connue, et la limite de requêtes de GitHub
n'est pas dépassée.

**Réglages à la main** dans `apworlds.json` (conservés par la synchronisation) :

```json
{
  "options": {
    "Shadow the Hedgehog": { "prereleases": true },
    "Un jeu": { "asset": "^monjeu.*\.apworld$" },
    "Autre jeu": { "repo": "auteur/AutreDepot", "tag": "v1.2.0" }
  },
  "exclude": ["Jeu à ne pas proposer"],
  "github": [
    { "repo": "auteur/JeuAbsentDuTableur" }
  ],
  "games": ["… réécrit automatiquement, ne pas modifier …"]
}
```

- `options` règle un jeu par son nom dans le tableur : `prereleases: true` accepte les préversions (utile
  quand l'auteur ne publie que des préversions récentes), `asset` est une expression régulière du nom du
  fichier, `tag` fixe une version, `repo` (GitHub) ou `gitlab` remplace le dépôt du tableur.
- `exclude` écarte des jeux du tableur.
- `github` ajoute un dépôt GitHub pour un jeu absent du tableur (mêmes réglages possibles).
- En dernier recours, un `.apworld` peut être déposé dans [`apworlds/`](apworlds/), seulement si sa licence
  en autorise la redistribution.

**Crédits et licences.** Pour chaque apworld, `site/data/apworld-credits.json` relève le jeu, sa version et
ses auteurs (`archipelago.json` de l'apworld), son dépôt, sa licence (celle incluse dans l'apworld, sinon
celle du dépôt, avec les lignes de copyright) et ses infos du tableur. Le site les affiche via le lien
« Jeux non officiels : auteurs et licences » du pied de page. Il y relève aussi de quoi installer le jeu, pour la
page « Installer un jeu » : `download` (lien direct du fichier de la release, ou du dossier `apworlds/` du dépôt),
`release` (page de la release) et `links` (liens de la colonne « Links & Downloads » du tableur).

**Guides.** `extract_options.py` lit les guides de chaque monde comme archipelago.gg : la page du jeu
(`docs/en_<jeu>.md`, `fr_…`) et les tutoriels de `web.tutorials` (anglais et français seulement, sinon toutes
les langues), écrits dans `site/data/guides/<jeu>.json` (`guides` dans `index.json`). Pour les jeux non
officiels, le guide de modding est souvent ailleurs : `fetch_apworlds.py --guides` relève aussi le README du
dépôt GitHub (sauf celui d'un fork d'Archipelago, qui ne parle pas du jeu) et les notes de la release, ajoutés
au même fichier (`readme`, `notes`). Le site les affiche avec
son propre lecteur Markdown (`site/js/markdown.js`), qui ne produit jamais de HTML brut : balises ignorées, liens
http(s) seulement, images d'archipelago.gg et de GitHub seulement.

Un apworld qui ne se charge pas (par exemple incompatible avec la version d'Archipelago) n'empêche pas
la mise à jour des autres jeux. Il apparaît sur la page d'accueil du site et dans les avertissements du workflow.

> Le code de chaque apworld (plusieurs centaines, écrits par la communauté) est exécuté pendant
> l'extraction. Ce job n'a qu'un accès en lecture au dépôt et ne reçoit pas de jeton d'écriture ;
> `exclude` permet d'écarter un jeu douteux.

## Rooms

Une room rassemble les YAML de tous les joueurs d'une partie, en ligne. Le site reste statique : les rooms
sont gardées par un petit service gratuit sur Cloudflare (dossier [`worker/`](worker/) : un Worker et une
base D1), toujours disponible sans laisser de PC allumé.

À la création, l'hôte choisit entre **rassembler les YAML** (déroulement ci-dessous) et suivre une **partie
déjà hébergée** : il colle alors le lien de la room archipelago.gg, et la room passe directement à l'étape 5
(adresse, fichiers, progression, client texte, écrans), sans dépôt ni génération. Les joueurs la rejoignent avec
leur nom dans la partie, qui sert à retrouver leurs fichiers.

**Déroulement**

1. L'hôte crée la room (onglet « Rooms ») : nom, type de partie (sync ou async), nombre de YAML par joueur,
   date de fin des dépôts. Il reçoit un code de 6 caractères et un lien d'hôte, à garder pour lui.
2. Les joueurs entrent le code et leur pseudo, puis déposent leurs YAML ou les créent avec l'éditeur. Chaque
   YAML est un joueur de la partie, avec un nom fixe (sans `{number}`), unique dans la room et d'au plus
   16 caractères. Un fichier à plusieurs documents (`---`) est découpé en un YAML par document.
   Un lien personnel permet de reprendre depuis un autre appareil.
   L'hôte peut aussi ajouter des joueurs lui-même (onglet « Joueurs ») et déposer des YAML pour n'importe quel
   joueur de la room (« Déposer pour » dans « Vos YAML », même onglet, ou « Déposer un YAML » sur la ligne du joueur) ; il
   obtient le lien personnel du joueur à lui transmettre (un nouveau lien remplace l'ancien).
3. L'hôte ferme les dépôts (à la date prévue ou à la main) et clique sur « Vérifier la room ». Chaque YAML est
   contrôlé dans son navigateur avec les règles de l'éditeur. Sont aussi signalés : les joueurs sans YAML, le
   DeathLink en async, les jeux instables ou cassés, et les apworlds non officiels à installer (avec leur dépôt).
   La vérification donne aussi la prévision de chaque joueur (difficulté, durée, risques) et celle de la room :
   réglages d'un joueur qui peuvent bloquer les autres ou faire échouer la génération, durées très inégales en
   sync, équilibrage de la progression à 0, item links sans partenaire.
4. L'hôte clique sur **Générer en ligne** (voir « Génération en ligne » ci-dessous), ou télécharge le zip des
   YAML, le décompresse dans le dossier `Players` de son Archipelago et lance **Generate**. Il envoie la partie
   générée sur [archipelago.gg/uploads](https://archipelago.gg/uploads) lui-même : seul celui qui envoie la
   partie a accès à la console de la room.
5. L'hôte colle le lien de la room archipelago.gg sur la page de la room. Tout le monde y voit alors l'adresse
   du serveur (dans l'en-tête, depuis tous les onglets) et ses propres fichiers (patchs), lus avec l'API publique `room_status` d'archipelago.gg
   et sur la page de la room (lue par le service : les liens de l'API ne marchent pas pour les jeux non officiels).
6. Pendant la partie, la page de la room montre la progression de chaque joueur (checks, état, dernière
   activité, signalée en async au-delà de 2 jours ; API publique du tracker d'archipelago.gg) et les **objets
   reçus** par les joueurs cochés, avec une recherche commune (regroupés par importance, puis les derniers
   arrivés avec qui les a envoyés et d'où ; noms
   lus dans le « datapackage » de chaque jeu, `/api/datapackage/<checksum>`), avec leur **inventaire de départ**
   (sphère 0). L'API du tracker ne le donne pas : le service lit l'inventaire du tracker générique du joueur
   (`/generic_tracker/…`, qui le compte avec les objets reçus) et le site en retire les objets reçus de l'API,
   seulement quand les deux lectures sont du même moment. Elle propose aussi un
   **client texte** : chat et commandes (`!hint`, `!remaining`…) depuis le navigateur, avec
   [archipelago.js](https://github.com/ThePhar/archipelago.js) (`site/vendor/archipelago.js`). Pendant la saisie de
   `!hint` ou `!hint_location`, il propose les noms exacts (objets du jeu du joueur connecté, lieux de son monde dans
   la partie), en signalant les objets déjà reçus, les lieux déjà faits et les indices déjà obtenus, et il affiche
   les points d'indice du joueur et le coût d'un indice (`CommandInput` dans `room-live.js`). Les objets reçus ou
   envoyés par vos joueurs (et le joueur connecté) y sont surlignés, sauf les objets sans importance, et un aperçu
   épuré de l'inventaire du joueur choisi (progression, utiles, pièges, indices à trouver, inventaire de départ
   replié) s'affiche à côté. Des cases (gardées dans le navigateur) masquent le lieu des objets envoyés, ajoutent
   l'heure des messages, masquent les messages de console (connexions, tracking, tags, tutoriel), ou résument les objets sans importance (envoyés, ou indiqués par un indice) en une ligne qui cumule ceux qui se suivent
   (`displayLines`, commun avec l'overlay). Les **indices** de chaque joueur (API du tracker : objet, lieu, monde où il se trouve,
   pour qui, trouvé ou non, priorité choisie) sont aussi listés avec ses objets reçus dans « Progression » (une case masque ceux sur des objets sans importance).
   Chaque joueur remplit aussi sa **wishlist** (onglet « Wishlist ») parmi les objets de son jeu : en rouge tant
   qu'ils manquent, en vert une fois reçus (un bouton retire les objets reçus). Un objet déjà reçu (progressif,
   cumulable…) peut être attendu une fois de plus : il passe au vert quand son nombre augmente. Quand l'un
   d'eux arrive, la room le prévient par un bandeau, et le client texte comme l'overlay mettent la ligne en avant
   (♥ Wishlist). Les wishlists sont gardées par le service (table `wishlists`), par nom de joueur dans la partie.
   L'hôte a en plus l'onglet **Avancement** : le spoiler de la partie (celui de la génération en ligne, ou le
   fichier `…_Spoiler.txt` ou le `.zip` d'une partie générée chez lui, déposé dans la page) croisé avec le tracker.
   Il montre le chemin de victoire calculé par Archipelago, sphère par sphère, avec les checks requis déjà faits ;
   la première sphère pas finie est entièrement accessible, et ses checks restants disent qui peut faire avancer la
   partie (joueur inactif, ou au but sans avoir libéré ses objets : `/release` à faire dans la console de la room).
   Pour chaque joueur : ses checks requis restants, les objets requis qu'il attend et de qui, ou s'il a déjà tout
   reçu pour finir. Le spoiler reste dans le navigateur de l'hôte (IndexedDB) ; un spoiler d'une autre génération
   est repéré en comparant les objets déjà reçus. Une case masque objets et lieux pour un stream.
   En tête de l'onglet, la carte repliable **Équilibre entre les joueurs** (aussi dans l'onglet Hôte dès la génération) lit la
   partie générée elle-même (fichier `.archipelago` du `.zip`) : sphère par sphère, la part du monde de chaque joueur
   accessible si chacun fait ce qu'il peut. Un joueur qui démarre avec bien moins que les autres est signalé avant
   même de jouer, avec les réglages qui l'aident (`progression_balancing`, `early_items`, `start_inventory`). Pendant
   la partie, croisée avec le tracker : les checks sûrs qui restent à chacun, ce qui lui ouvre la suite (objets chez
   qui, trouvables maintenant ou non) et les objets clés qu'il peut donner aux autres. Aucun objet n'est nommé.
   L'hôte peut ouvrir l'onglet à des joueurs (« Ouvrir l'onglet à des joueurs », une case par joueur) : son
   navigateur envoie alors au service une copie du spoiler (KV, clé `CODE/shared-spoiler`, renvoyée quand l'hôte
   change de spoiler), lisible par ces joueurs seulement, et retirée quand il décoche le dernier. Ces joueurs
   reçoivent tout le spoiler ; l'onglet leur masque d'abord objets et lieux. Le résumé de la partie pour
   l'équilibre entre les joueurs part avec (clé `CODE/shared-balance`) : ils voient le même dépliable.
7. Pour un stream, les joueurs peuvent partager la fenêtre de leur jeu, et l'hôte l'afficher dans OBS
   (voir « Écrans des joueurs » ci-dessous).

Les YAML déposés dans une room sont visibles par leur auteur et par l'hôte. Une room sans activité depuis
90 jours est supprimée automatiquement.

**Mise en place (une seule fois)**

1. Créer un compte gratuit sur [Cloudflare](https://dash.cloudflare.com). Ouvrir une fois **Workers & Pages**
   pour choisir le sous-domaine `workers.dev` du compte.
2. **Storage & Databases → D1 → Create** : base nommée `archi-rooms`. Noter son identifiant (Database ID).
3. **My Profile → API Tokens → Create Token**, modèle « Edit Cloudflare Workers », en ajoutant la permission
   *Account → D1 → Edit*. Noter le jeton, ainsi que l'identifiant du compte (Account ID, visible sur la page
   d'accueil de Workers & Pages).
4. Dans le dépôt GitHub, **Settings → Secrets and variables → Actions** :
   secrets `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID`, variable `D1_DATABASE_ID`.
5. Lancer le workflow « Publier le service des rooms » (onglet **Actions**). Il crée les tables et publie le
   service ; son adresse (`https://archi-rooms.<sous-domaine>.workers.dev`) apparaît dans le journal.
   Il se relance seul à chaque modification de `worker/`.
6. Indiquer cette adresse dans `DEPLOYED` de [`site/js/config.js`](site/js/config.js) et pousser sur `main`.
   Tant qu'elle est vide, l'onglet « Rooms » n'apparaît pas sur le site en ligne.

### Écrans des joueurs (overlay de stream)

Onglet « Écrans » de la room, en trois vues : « Partager mon jeu », « Espaces de partage » (liste commune des
overlays, que chacun crée et que tous les inscrits peuvent copier, avec « Copier le lien pour OBS ») et « Overlay »
(ce que montre un espace, et l'écran en vedette en direct).
L'overlay est une page web : il marche dans tout logiciel de stream qui a une source « Navigateur » (OBS,
Streamlabs, XSplit…).

- **Joueurs** : « Partager la fenêtre de mon jeu » ouvre le choix de fenêtre du navigateur (Chrome, Edge ou
  Firefox sur ordinateur, rien à installer). L'image part directement vers l'overlay, sans son, et n'est
  enregistrée nulle part. Un jeu en plein écran exclusif donne une image noire ou figée, car le navigateur ne le
  voit pas : le passer en fenêtré (certains, comme Jak avec OpenGOAL, restent figés même sans bordure), ou
  partager la **caméra virtuelle d'OBS** à la place de la fenêtre. Dans OBS, une source « Capture de jeu » voit
  aussi les jeux en plein écran ; « Démarrer la caméra virtuelle » la rend disponible comme une webcam, que le
  site choisit d'office parmi les caméras (avec la définition et les images par seconde de la qualité choisie).

  Chaque joueur règle sa **qualité**, y compris pendant le partage : légère (720p, 30 images/s, 1,5 Mb/s),
  normale (720p, 3 Mb/s, par défaut), haute (1080p, 6 Mb/s) ou maximale (1080p, 60 images/s, 12 Mb/s), et ce
  qu'il faut garder si le débit manque (netteté, fluidité ou un équilibre des deux). Le débit est envoyé à
  chaque overlay qui affiche le jeu, et le streamer reçoit celui de tous les écrans affichés. Le 1080p ne sert
  que si l'overlay affiche peu d'écrans.

  Le navigateur estime lui-même le débit qu'il peut envoyer vers l'overlay : sans aide, Chrome part de
  0,3 Mb/s et met des dizaines de secondes à monter. Le site lui impose donc un débit de départ (et, en qualité
  haute ou maximale, un minimum), avec les paramètres `x-google-*` ajoutés à la réponse de l'overlay. Il
  propose aussi en premier le codec que la carte graphique sait encoder (AV1, VP9 ou H.264, détecté avec
  `navigator.mediaCapabilities`), plutôt que le VP8 encodé par le processeur. La page montre ce qui part
  réellement (définition, images par seconde, débit, codec et encodeur), le débit que le navigateur
  s'autorise, la latence et les pertes, et explique ce qui réduit l'image : débit de la qualité choisie,
  estimation encore en train de monter, réseau qui perd des paquets ou encodage trop lourd.
- **Photos des cartes** (`site/js/card-shots.js`, case à cocher de « Partager mon jeu », décochée par défaut) :
  pendant le partage, le navigateur du joueur écoute la partie (connexion « TextOnly », comme l'overlay) ; quand il
  trouve un objet important (progression, utile ou piège), il prend une image de son propre partage, la recadre (tout
  l'écran, ou un cadre au format de la carte qu'il place et zoome sur l'aperçu, réglé pour chacun de ses jeux), la
  réduit à 320 × 240 (WebP, ou JPEG, moins de 40 Ko) et l'envoie à la room (`PUT /api/rooms/CODE/shots/JOUEUR-LIEU`,
  table `card_shots`, migration 0016, fichier dans le KV). La carte de ce check, dans la pêche, montre alors l'écran de
  celui qui l'a trouvé. Seul l'inscrit qui joue ce joueur de la partie (ou l'hôte) l'envoie ; une photo par check,
  jamais remplacée, 600 par room ; chacun supprime les siennes (« Supprimer mes photos de cette room »), et elles
  partent avec le joueur ou la room. Une capture peut montrer plus que le jeu (notification, autre fenêtre) : d'où la
  case à cocher, le cadre et le bouton « Essayer », qui montre la photo sans l'envoyer.
- **Streamers** : « Créer un espace » donne une adresse secrète (`#/overlay/CODE/CLÉ`) à mettre en source
  **Navigateur** du logiciel de stream (1920 × 1080, fond transparent). L'hôte et chaque joueur créent leurs
  espaces (3 au plus par joueur). Tous les inscrits voient la liste et peuvent copier n'importe quel espace ;
  seuls son créateur et l'hôte le renomment ou le suppriment, et ceux d'un joueur partent avec lui s'il quitte la
  room (colonne `player_id`, migration 0012 ; la case « donner aux joueurs » de la migration 0010 n'existe plus).
  L'hôte peut en créer plusieurs (10 au maximum), nommés, par exemple un par streamer ou par ordinateur : ils restent dans la liste de l'onglet « Écrans », à recopier depuis
  tout appareil où il est hôte, sans en recréer (table `overlay_links`, migration 0007). Supprimer un lien ne coupe
  que les overlays ouverts avec lui. Un lien créé avant cette liste (une seule clé par room) la rejoint quand
  l'hôte rouvre la room dans le navigateur qui l'avait créé.

  Les réglages de l'overlay de chaque espace sont gardés par le service (colonne `config`, validée par
  `spaceConfig` dans [`worker/src/index.js`](worker/src/index.js)) : le lien est le même pour tous, et les
  overlays ouverts suivent chaque enregistrement sans recharger. Seuls le créateur de l'espace et l'hôte les
  modifient. On y choisit les **joueurs montrés** (tous ceux qui partagent, ou seulement certains : les autres
  n'apparaissent jamais sur cet overlay), puis :
  - **Automatique** : écrans en grille (aussi grands que possible, 6 au plus, redécoupés à chaque partage qui
    commence ou s'arrête) ou **un écran en vedette** en grand avec les autres en petit à côté, ou pas d'écran ;
    **messages de la partie** (objets envoyés, indices obtenus, objectifs atteints, release et collect) à droite,
    en bas ou masqués, tous les objets, les objets sans importance résumés en une ligne cumulée (indices compris), ou les importants (indices compris),
    avec ou sans le lieu des objets envoyés, l'heure des messages et le chat des joueurs (sans les commandes `!…`) ;
    le fil défile pour remonter les 300 derniers messages (retour seul aux derniers après 20 s) ; **progression** masquée, affichée, ou affichée avec le
    **goal** de chaque joueur en petit. Tout se place seul, sans qu'un écran en recouvre un autre.
  - **À la main** : une disposition par nombre d'écrans affichés (aucun à 6), faite avec l'éditeur ci-dessous ;
    l'overlay prend celle qui correspond au nombre de joueurs montrés qui partagent (sinon celle du nombre
    inférieur le plus proche) et change dès qu'un joueur commence ou arrête de partager.

  **Écran en vedette** : celui que le créateur de l'espace ou l'hôte choisit en direct dans la vue « Overlay »
  (colonne `featured`, envoyée aussitôt aux overlays ouverts), sinon le premier qui partage ; avec un
  **roulement** (toutes les 15 s à 2 min), l'overlay passe de lui-même au joueur suivant, et un choix en direct
  repart de ce joueur. Le goal est lu dans le YAML de chaque joueur (`slotGoal` : option `goal` ou proche, ou
  celle qui a le plus de poids), donc absent dans une room de partie déjà hébergée.

  **Son** : chaque joueur peut envoyer avec son image le son du jeu seul, tout le son de l'ordinateur (case de la
  fenêtre de choix du navigateur, ou une capture de l'écran à part avec la caméra d'OBS) et/ou son micro, mélangés avec
  un volume chacun (Opus stéréo, 128 kbit/s). Le navigateur ne sait pas isoler le son d'une fenêtre : pour le jeu seul,
  un guide fait installer un câble audio virtuel (VB-Cable) et y envoyer le jeu depuis le mélangeur de volume de
  Windows ; le site trouve le câble parmi les entrées audio, rejoue le son du jeu sur le casque du joueur (choisi, ou
  trouvé seul quand Windows a pris le câble comme sortie par défaut) et vérifie que le son arrive. Il signale un câble
  devenu haut-parleur ou micro par défaut (fréquent à l'installation) et explique comment tout remettre comme avant.
  Le son du jeu et la voix partent sur deux pistes séparées : au survol d'un écran de l'overlay (dans OBS :
  « Interagir »), chacune se coupe et se règle à part (réglages gardés par la source, par joueur). L'overlay ne fait entendre qu'un joueur
  à la fois : celui choisi en direct dans la vue « Overlay » (colonne `sound` : un joueur, `vedette` ou aucun), ou
  d'un clic sur le haut-parleur d'un écran (dans OBS : « Interagir »), jusqu'au prochain choix depuis la room. Pour
  régler le volume dans OBS, cocher « Contrôler l'audio via OBS » dans la source Navigateur.

  Les objets de progression et les pièges sont marqués ★ et ⚠, en plus de leur couleur. Dans les messages, les objets
  reçus ou envoyés par les joueurs montrés de l'espace (sinon par son créateur) sont surlignés, sauf les objets sans
  importance. Chaque joueur envoie son
  image à 3 overlays au plus. Les anciens liens gardent leurs réglages dans l'adresse (`max`, `console`, `objets`,
  `joueurs`) ou une disposition de l'hôte (`?disposition=ID`, colonne `overlay_layouts`).

Les messages viennent du serveur de la partie sur archipelago.gg, une fois son lien collé dans la room : l'overlay
s'y connecte comme client texte du premier joueur (comme le client texte de la room, avec
[archipelago.js](https://github.com/ThePhar/archipelago.js)), qui apparaît donc connecté une fois de plus.
Le serveur n'envoie le message d'un indice qu'aux deux joueurs concernés : l'overlay lit donc les indices de tous
les joueurs dans le stockage de la partie (clés `_read_hints_<équipe>_<joueur>`, avec notification) et affiche
chaque nouvel indice une fois, au format du serveur (`[Hint]: … is at … in …'s World.`). Les indices obtenus
avant l'ouverture de l'overlay ne sont pas affichés.

**Dispositions à la main.** Dans la vue « Overlay », mode « À la main », on ajoute une disposition par nombre
d'écrans (40 éléments chacune), en partant de la plus proche ou d'un modèle (page vide, écrans en grille, écrans avec
messages et progression, un écran en vedette et les autres à côté). Sur une page 16/9 qui représente la source du
logiciel de stream, on ajoute, déplace et redimensionne à la souris ou au clavier. Chaque écran y est dessiné en
16/9, à la place qu'il aurait avec le nombre d'écrans de la disposition (« Écran 1 »…, « ★ Vedette », ou le joueur
choisi), y compris dans les zones d'écrans. Des écrans qui se recouvrent sont permis (incrustation…) : l'éditeur les
encadre en rouge et en avertit :

- des **zones d'écrans**, qui placent en grille les joueurs qui partagent, autant qu'il y en a (jusqu'au maximum
  choisi) : un seul prend toute la zone, plusieurs se la partagent. Une zone prend tous les joueurs qui ne sont
  pas montrés ailleurs, ou seulement ceux qu'on coche (une équipe) ;
- des **écrans** seuls : en vedette, automatiques (remplis dans l'ordre des partages, par numéro) ou réservés à un joueur ;
  écrans et zones montrent ou non le nom du joueur et son jeu, et restent transparents sans joueur qui partage ;
- les **messages de la partie** (tous les objets ou les importants) ;
- la **progression** des joueurs (checks faits et totaux, joueurs qui ont fini ; API du tracker d'archipelago.gg),
  avec ou sans le goal de chacun ;
- des **textes** (noms d'équipes, titre…).

Taille du texte, fond sombre ou texte ombré directement sur la scène, et ordre de superposition se règlent pour
chaque élément. Enregistrer met à jour tout de suite les overlays ouverts de l'espace, sans toucher au logiciel de stream.

Fonctionnement : les navigateurs se transmettent l'image en pair à pair (WebRTC). Le service ne fait que les
mettre en relation, par WebSocket, avec un Durable Object par room (`ScreenRoom` dans
[`worker/src/index.js`](worker/src/index.js)), inclus dans l'offre gratuite de Cloudflare et publié par le même
workflow, sans réglage de plus. Les connexions passent par des serveurs STUN publics, sans relais TURN :
certains réseaux (NAT strict, 4G, réseaux d'entreprise) peuvent ne pas passer, et l'overlay l'indique sur
l'écran du joueur concerné.

### Génération en ligne

L'hôte choisit les réglages du serveur (release, collect, `!remaining`, coût des indices) et s'il veut un
spoiler, puis clique sur **Générer en ligne**. Le service lance le workflow
[`generate-room.yml`](.github/workflows/generate-room.yml) ([`tools/room_generate.py`](tools/room_generate.py)) :

1. il lit les YAML de la room ;
2. il installe la version d'Archipelago des données du site, et seulement les apworlds des jeux de la room,
   pris dans le cache de la mise à jour quotidienne (les mêmes versions que celles vérifiées par le site), sauf
   ceux que l'hôte a déposés (voir ci-dessous) ;
3. il génère la partie en quelques minutes, avec les réglages de l'hôte, dans un conteneur Docker sans réseau ;
4. il renvoie la partie au service, et le spoiler à part. La page de la room propose alors à l'hôte (et à lui
   seul) de télécharger la partie, à envoyer sur archipelago.gg, et le spoiler.

**Apworlds de la room.** Un joueur qui a un apworld à lui (plus récent que celui du site, ou jeu absent du site)
l'envoie à la room avec ses YAML : le site le fait de lui-même pour un apworld mémorisé dans son navigateur, y compris
pour des YAML déjà déposés, et il peut aussi déposer le fichier `.apworld` avec ses YAML (un apworld mémorisé avant
l'ajout de cette fonction n'a gardé que ses options : la room demande alors le fichier). L'hôte peut en ajouter ou en
retirer sous « Générer en ligne ». Un par jeu, 20 au plus, 25 Mo chacun ; un joueur ne remplace ni ne retire que les
siens, tant que les dépôts sont ouverts. Le site lit le fichier avec Archipelago pour connaître son jeu et ses
options, envoyés avec lui (table `room_apworlds`, fichier et options dans le KV, supprimés avec la room ou le joueur).
Sur la page de la room, ces options passent avant celles du site et de l'apworld du navigateur : l'hôte vérifie la
room avec, sans avoir l'apworld lui-même, et peut le télécharger pour générer chez lui. Le générateur l'installe à
la place de celui du site ; pour un jeu officiel, il retire le monde intégré, sans quoi Archipelago ignorerait l'apworld.

**Isolement.** N'importe quel hôte peut ainsi faire exécuter du code par le workflow. Archipelago et tous les
apworlds tournent donc dans un conteneur Docker sans réseau, qui ne voit que le dossier d'Archipelago, les YAML
et le dossier de sortie : ni le secret `ROOMS_GENERATOR_SECRET`, ni le jeton du workflow, ni le cache des
apworlds. Les dépendances sont installées dans l'image du conteneur avant l'ajout du moindre apworld.

**Spoilers.** Le zip à héberger ne contient jamais de spoiler : il ne peut donc pas apparaître sur
archipelago.gg. Le journal du workflow est public (dépôt public) : il montre les noms des joueurs et leurs
jeux, mais ni le contenu des YAML ni l'emplacement des objets. Les fichiers générés sont gardés 30 jours.

**Limites.** Les jeux qui ont besoin de leur ROM pour générer (A Link to the Past, Ocarina of Time…), les jeux
absents de la base du site dont l'hôte n'a pas déposé l'apworld, ceux dont la génération a besoin du réseau, et les parties de plus de 25 minutes de génération se génèrent sur l'ordinateur
de l'hôte ; la page de la room l'indique en cas d'échec. Les deux premiers cas sont repérés avant : la vérification
les signale et « Générer en ligne » refuse de démarrer. Le site ne reçoit jamais de ROM (ce serait faire circuler le
jeu par le service et GitHub, et le code d'un apworld déposé par l'hôte pourrait la recopier dans la partie).

**ROM exigée.** `site/py/ap_extract.py` appelle le `stage_assert_generate` de chaque monde, la vérification
qu'Archipelago fait au début d'une génération, sans aucun fichier disponible (dossier utilisateur vide, `host.yaml`
par défaut, pas de fenêtre). Un `FileNotFoundError` signale un fichier exigé : il est noté dans `rom` (section et
réglage de `host.yaml`, nom du fichier) du JSON du jeu et d'`index.json`. Les mondes qui ne lisent leur ROM qu'au
moment où le joueur applique son patch ne sont pas concernés.

**Coût.** Rien : les GitHub Actions sont gratuites et sans limite de minutes pour un dépôt public, et une
génération n'utilise que quelques requêtes et une ou deux écritures du stockage KV de Cloudflare (limite
gratuite : 1 000 écritures par jour).

**Mise en place (une seule fois)**

1. Cloudflare, **Storage & Databases → KV → Create** : espace nommé `archi-rooms-files`. Noter son identifiant.
   Le jeton d'API Cloudflare doit avoir la permission *Account → Workers KV Storage → Edit* (incluse dans le
   modèle « Edit Cloudflare Workers »).
2. GitHub, **photo de profil → Settings → Developer settings → Personal access tokens → Fine-grained tokens →
   Generate new token** : accès au seul dépôt `Archi_Yaml_Manager`, permission *Repository permissions →
   Actions → Read and write*. Ce jeton permet au service de lancer le workflow.
3. Dans le dépôt, **Settings → Secrets and variables → Actions** :
   - secret `ROOMS_DISPATCH_TOKEN` : le jeton GitHub de l'étape 2 ;
   - secret `ROOMS_GENERATOR_SECRET` : une longue suite de caractères au hasard, inventée pour l'occasion
     (elle protège les échanges entre le workflow et le service) ;
   - variable `KV_NAMESPACE_ID` : l'identifiant de l'étape 1.
4. Relancer le workflow « Publier le service des rooms ». Le bouton **Générer en ligne** apparaît alors dans
   l'espace de l'hôte.

Le jeton GitHub expire à la date choisie à sa création : il suffit alors d'en créer un nouveau et de remplacer
le secret, puis de relancer « Publier le service des rooms ».

## Trackers

Page `#/tracker` : suivi en direct de la partie d'un joueur, avec deux outils qui partagent la même connexion
(`site/js/tracker-ap.js`) : le pack PopTracker du jeu, lu par le navigateur sans installer PopTracker, et la
logique du jeu, à la manière d'Universal Tracker. On y arrive par le bouton « Se connecter » de chaque joueur
dans la progression d'une room (jeu, serveur et nom du joueur déjà remplis, connexion dès l'ouverture), ou directement.

### Packs PopTracker

- **Packs.** `tools/fetch_trackers.py` (job `sync` de `update-data.yml`) relève les liens « Poptracker » du
  tableur des jeux. Il lit la page HTML du tableur : l'export xlsx ne garde que le premier lien de chaque
  cellule. Pour chaque pack GitHub, la release visée (sinon la dernière) donne l'archive `.zip`, notée dans
  `site/data/trackers.json`. Le navigateur la télécharge par le relais `/api/packs` du service des rooms
  (GitHub n'autorise pas sa lecture directe depuis une autre adresse) ; rien n'est stocké, la réponse reste
  une journée dans le cache de Cloudflare.
- **Moteur** (`site/js/tracker-engine.js`) : objets, lieux, cartes et dispositions du pack, règles d'accès
  (`[facultatif]`, `{visible}`, `$fonction`, `^$niveau`, `@lieu`, `code:nombre`), comme décrit dans
  la documentation des packs de PopTracker (`doc/PACKS.md`). Aucun code de PopTracker n'est repris (GPL-3.0).
- **Lua** : les scripts des packs tournent dans Lua 5.4 compilé en WebAssembly (`site/vendor/wasmoon.*`).
  L'interface PopTracker (`Tracker`, `ScriptHost`, `Archipelago`…) est écrite en Lua dans
  `site/js/tracker-lua.js`. Les scripts ne reçoivent aucun objet JavaScript : un objet exposé à Lua laisserait
  remonter jusqu'au constructeur `Function` de la page, et donc à ses jetons. Pas de fichiers, de processus
  ni de bytecode non plus.
- **Suivi de la partie** (`site/js/tracker-ap.js`) : connexion au serveur comme simple tracker (tag
  `Tracker`) sur le slot du joueur. Le pack reçoit ce que PopTracker lui transmettrait : slot_data, lieux
  faits, objets reçus, stockage. Rien n'est envoyé au serveur.
- **Limites.** Lecture de la mémoire d'un émulateur (packs sans suivi Archipelago), `recentpins` et une partie
  des options de mise en page ne sont pas gérés ; l'état coché à la main n'est pas gardé d'une visite à l'autre.

### Logique du jeu (à la manière d'Universal Tracker)

Les lieux restants **en logique** avec les objets reçus, calculés par Archipelago lui-même, pour tous les jeux.
Comme [Universal Tracker](https://github.com/FarisTheAncient/Archipelago/releases), la génération du jeu du joueur
est refaite sans remplir les objets (YAML du joueur, puis données de la partie passées au monde), et chaque
mise à jour collecte les objets reçus et demande à Archipelago les lieux atteignables. Le code est propre au site
(`site/py/ut_core.py`), mais respecte l'interface que les apworlds exposent à Universal Tracker :
`disable_ut`, `ut_can_gen_without_yaml`, `interpret_slot_data` et `re_gen_passthrough`,
`multiworld.generation_is_fake`, `glitches_item_name` (lieux « hors logique »), `location_id_to_alias`.

- **Où ça tourne** : Archipelago dans Pyodide, dans un worker (`site/js/ut-worker.js`), avec la même archive du
  cœur que la lecture des apworlds (`site/data/ap-core.zip`). Activée par le joueur (environ 15 Mo la première fois).
- **Code du jeu** (`site/js/ut.js`) : l'apworld déposé dans le navigateur, sinon pour un jeu officiel l'archive
  `site/data/worlds/<dossier>.zip`, sinon la release de l'auteur relevée dans les crédits, par le relais
  `/api/packs`. Les archives des jeux officiels (sans tests, guides, images ni sons, environ 8,5 Mo en tout) ne
  sont pas commitées : `deploy.yml` les fabrique à chaque publication avec `tools/build_ap_core.py --worlds`, à
  la version d'Archipelago de la base.
- **YAML** : celui du joueur dans sa room s'il en est le propriétaire ou l'hôte, sinon un YAML déposé sur la page.
  Sans YAML, seuls les jeux qui le permettent (`ut_can_gen_without_yaml`) sont calculés. Une option tirée au
  hasard dans le YAML peut donner une logique différente de la partie, comme avec Universal Tracker.
- **Limites** : jeux dont le monde demande un module natif absent de Pyodide ; cartes d'Universal Tracker
  (intégration aux packs PopTracker) et entrées découvertes en cours de partie non gérées.

## Mise en ligne (GitHub Pages et Cloudflare)

1. Dans le dépôt GitHub : **Settings → Pages → Build and deployment → Source : GitHub Actions**.
2. Poussez sur `main` : le workflow « Publier le site » met en ligne le dossier `site/`.

L'adresse est `https://<utilisateur>.github.io/<dépôt>/`.

Le même workflow publie aussi le site sur Cloudflare (fichiers statiques, [`hosting/wrangler.toml`](hosting/wrangler.toml)),
à l'adresse <https://archi.brozen.fr>. Le domaine n'est pas sur le même compte Cloudflare que le service des rooms : le
site a donc ses propres secrets, `SITE_CLOUDFLARE_API_TOKEN` (modèle « Edit Cloudflare Workers », avec la zone
`brozen.fr`) et `SITE_CLOUDFLARE_ACCOUNT_ID`. Sans eux, seul GitHub Pages est publié.
Cloudflare crée l'enregistrement DNS et le certificat.

Les deux adresses ne partagent pas ce que le navigateur garde (YAML, favoris, pêche, accès aux rooms) : ne pas
rediriger l'ancienne vers la nouvelle sans prévoir la reprise de ces données.

## Travailler en local

Le site est fait de fichiers statiques, sans étape de compilation :

```bash
py -3 -m http.server 8765 --directory site
```

puis ouvrir <http://localhost:8765>.

Pour régénérer les données à partir d'un clone d'Archipelago (avec ses dépendances Python installées) :

```bash
python tools/extract_options.py --ap ../Archipelago --out site/data
```

puis traduire les descriptions (avec `pip install argostranslate docutils`) :

```bash
python tools/translate_docs.py --data site/data --cache translations/fr.json
```

et l'archive utilisée pour lire les apworlds dans le navigateur :

```bash
python tools/build_ap_core.py --ap ../Archipelago --out site/data/ap-core.zip
```

et, pour la logique des trackers, le code des jeux officiels (non commité) :

```bash
python tools/build_ap_core.py --ap ../Archipelago --worlds site/data/worlds
```

Les apworlds à tester localement se copient dans `../Archipelago/custom_worlds/`, ou avec
`python tools/fetch_apworlds.py --dest ../Archipelago/custom_worlds`.

Pour les rooms, le site ouvert sur `localhost` utilise le service lancé en local sur le port 8787
(avec [Node.js](https://nodejs.org), sans compte Cloudflare, base D1 simulée sur le disque) :

```bash
cd worker
npx wrangler d1 migrations apply archi-rooms --local
npx wrangler dev
```

## Organisation

| Chemin | Rôle |
| --- | --- |
| `site/` | Le site (HTML, CSS, JavaScript) |
| `site/js/yaml-model.js` | Lecture et export des YAML (comme PyYAML, en YAML 1.1) |
| `site/js/options.js` | Règles de chaque type d'option Archipelago |
| `site/js/apworld.js`, `site/js/apworld-worker.js` | Lecture d'un apworld déposé, avec Pyodide |
| `site/py/` | Code Python exécuté dans le navigateur (`ap_extract.py` est aussi utilisé par la mise à jour) |
| `site/js/editors.js` | Champs d'édition de chaque type d'option |
| `site/js/rooms.js`, `site/js/rooms-api.js` | Pages des rooms et appels au service des rooms |
| `site/js/room-live.js` | Partie en cours : progression des joueurs et client texte |
| `site/js/wishlist.js` | Wishlists des joueurs et bandeau des objets attendus reçus |
| `site/js/spoiler.js` | Onglet « Avancement » de l'hôte : spoiler (sphères du chemin de victoire) croisé avec le tracker |
| `site/js/balance.js` | Équilibre entre les joueurs : sphères de la partie générée (`.archipelago`), croisées avec le tracker |
| `site/js/pickle.js` | Lecture des données d'une partie `.archipelago` (pickle Python lu comme données, rien n'est exécuté) |
| `site/js/tracker-*.js`, `site/js/trackers.js`, `site/js/unzip.js` | Trackers des packs PopTracker (voir « Trackers ») |
| `site/js/ut.js`, `site/js/ut-worker.js`, `site/py/ut_core.py` | Logique du jeu à la manière d'Universal Tracker (voir « Trackers ») |
| `site/js/guides.js`, `site/js/markdown.js` | Page « Installer un jeu » et affichage des guides |
| `site/js/check.js` | Vérification d'un YAML hors de l'éditeur (dépôt dans une room, contrôle par l'hôte) |
| `site/js/forecast.js` | Prévision avant génération : difficulté, durée et risques d'un YAML ou d'une room |
| `site/js/config.js` | Adresse du service des rooms |
| `worker/` | Service des rooms (Cloudflare Worker, base D1 : `migrations/`) |
| `tools/room_generate.py` | Génération en ligne d'une room (workflow `generate-room.yml`) |
| `site/data/` | Options des jeux, générées automatiquement |
| `site/vendor/` | Bibliothèques [Preact/htm](https://github.com/developit/htm), [yaml](https://github.com/eemeli/yaml), [archipelago.js](https://github.com/ThePhar/archipelago.js) et [wasmoon](https://github.com/ceifa/wasmoon) (Lua) |
| `tools/` | Scripts d'extraction et de traduction des options, et de récupération des apworlds |
| `translations/fr.json` | Traductions des descriptions (modifiables à la main) |
| `apworlds.json`, `apworlds/` | Jeux non officiels de la base (voir « Jeux non officiels ») |

## Licence et mentions

Outil non officiel, non affilié à Archipelago ni aux éditeurs des jeux cités. Le code du projet est sous
licence MIT ([`LICENSE`](LICENSE)). Archipelago (MIT), les bibliothèques intégrées et les apworlds non
officiels, avec leurs auteurs et leurs sources, sont crédités dans [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md).
