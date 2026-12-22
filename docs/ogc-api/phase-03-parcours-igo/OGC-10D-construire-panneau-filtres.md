# OGC-10D — Construire le panneau de filtres commun

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md) pour démarrer; développer avec [OGC-10E](OGC-10E-refaire-filtres-ows.md) dans une branche d’intégration commune. Intégrer les changements aux workspaces après la fusion d’[OGC-09A](OGC-09A-creer-tableau-features.md), puis fusionner OGC-10D et OGC-10E ensemble · [Vue d’ensemble](../README.md)

## Objectif

Construire un seul panneau de filtres qui accueille les variantes OWS et CQL2. Le premier lot, fusionné avec OGC-10E, remplace le parcours existant WMS/WFS; les tickets OGC-10A, 10B et 10C raccordent ensuite Features, Maps et les tuiles vectorielles. Le panneau se construit à partir de la définition pilotée ([OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md)) et ne contient aucune logique propre à une variante.

## Fonctionnement actuel

Chemins relatifs à `igo2-lib/packages/`, branche `next` (`9bdc6af58`).

- **Points d’entrée.**
  - Bouton de couche `geo/src/lib/filter/ogc-filter-button/`, placé dans les trois outils de carte d’`@igo2/integration` : `map/map-tools/map-tools.component.html:28`, `map/map-tool/map-tool.component.html:12` et `map/map-details-tool/map-details-tool.component.html:12`.
  - Outils `ogcFilter` (liste des couches filtrables) et `activeOgcFilter` (couche sélectionnée) dans `integration/src/lib/filter/`. `igo2` les déclare dans `src/app/pages/portal/sidenav/sidenav-import.ts`.
  - Action `ogcFilter` du tableau (`integration/src/lib/workspace/shared/workspace.utils.ts:135-155`), qui ouvre le widget `geo/src/lib/workspace/widgets/ogc-filter/`.
- **Composants.** Le module `geo/src/lib/filter/` compte environ 7 800 lignes TypeScript et 2 000 lignes HTML. L’interface se répartit entre `ogc-filter-selection` (sélecteurs prédéfinis), `ogc-filter-form` (conditions libres), `ogc-filter-time` (période) et `ogc-filterable-form`, `-item` et `-list` (assemblage).
- **Domaines de valeurs.** `ogc-filter-selection.component.ts:510` et `:593` chargent les `domSelectors` avec `DOMService` (`@igo2/common/dom`).
- **Visibilité.** Le bouton et `filter/shared/filterable-datasource.pipe.ts` exigent `ogcFilters.enabled` et un sélecteur, ou le mode `editable`.
- **Enregistrement.** En mode API, enregistrer un contexte passe par `saveableOptions` (`context/src/lib/context-manager/shared/context.service.ts:443`). En mode statique, l’usager ne peut pas sauvegarder ses choix.

## Travaux

- **Contrat de variante.** Définir l’interface qu’une source filtrable implémente :
  - lire les champs filtrables et les classer dans un type normalisé : texte, nombre, booléen, liste de valeurs (`enum`), date ou date-heure, géométrie. Sources : `sourceFields` pour OWS, `queryables` ou `propertiesSchema` pour CQL2. Seule la variante CQL2 expose des géométries, et pas pour les tuiles vectorielles ([OGC-10C](OGC-10C-filtrer-tiles.md));
  - lire les opérateurs permis pour chaque type, à l’intersection de la définition et des capacités du service;
  - appliquer le résultat de la résolution (expression et valeur temporelle éventuelle), effacer le filtre et lire le filtre actif;
  - fournir, si la variante le permet, un aperçu lisible de l’expression appliquée (CQL2 Text pour CQL2) et le nombre d’entités qui correspondent au filtre appliqué, lorsque le service le renvoie.

  Ce contrat remplace le « contrat commun » d’[OGC-10A](OGC-10A-filtrer-features-cql2.md).

- **Rendu.** Construire chaque contrôle de la définition à partir du résultat de la fonction de résolution d’[OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md) :
  - `choice` selon `display` (`buttons`, `checkboxes`, `radios`, `select`, `autocomplete`) et `multiple`;
  - `period` : un seul composant pour `During` et `TIME`, avec calendrier ou curseur, précision et pas. Selon le [mode](../phase-01-socle/OGC-10-definir-modele-filtres.md#périodes), saisir un instant, deux bornes ou un début avec fin calculée;
  - `conditions` : uniquement si le contrôle est déclaré, y compris pour WFS. Voir le [constructeur de conditions](#constructeur-de-conditions).

  Le panneau transmet l’état à la résolution, puis le résultat à la source. Il ne sérialise ni l’expression ni `TIME`.

- **Actions du panneau.**
  - `choice` et `period` s’appliquent dès la modification, avec un délai, comme aujourd’hui.
  - Les conditions libres s’appliquent par le bouton « Appliquer », désactivé tant qu’une condition est incomplète.
  - « Réinitialiser » rétablit les valeurs par défaut de la définition en retirant les clés de l’état. « Effacer », sur un contrôle, retire son filtre en écrivant `null`, même s’il a une valeur par défaut ([OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md#règles-de-résolution)).
  - Après application, afficher le nombre d’entités si la variante le fournit, dans le panneau et sur le badge. Ne pas lancer de requête de décompte à chaque modification.
- **Aperçu de l’expression.** Si la variante fournit un aperçu, l’afficher en lecture seule, en police à chasse fixe, avec un bouton « Copier » et l’état « valide » ou « incomplet ». L’aperçu se met à jour pendant la saisie, mais ne se modifie pas : l’éditeur de texte libre est hors périmètre ([OGC-10A](OGC-10A-filtrer-features-cql2.md#hors-périmètre)). Aucun aperçu XML n’est exigé pour la variante OWS.
- **Domaines de valeurs.** Charger les options `domain` avec `DOMService`, une seule fois par couche et par session, avec un état de chargement et un message si le domaine est inaccessible. La valeur restaurée reste affichée même si le domaine ne répond pas.
- **Points d’entrée.** Remplacer le bouton, les deux outils et l’action du tableau par le nouveau panneau. Intégrer le filtre temporel WMS sans afficher un deuxième bouton `igo-time-filter-button`. Conserver ce bouton pour les sources hors périmètre, notamment ArcGIS.
  - Conserver les noms d’outils `ogcFilter` et `activeOgcFilter` et l’identifiant d’action `ogcFilter`, pour ne pas casser la configuration des applications. Sinon, documenter les nouveaux noms dans le guide de migration.
  - Afficher le bouton lorsque la couche a une définition qui offre au moins un contrôle et que sa variante est disponible (par exemple, CQL2 confirmé par le service).
  - Indiquer le filtre actif par un badge, sur la couche et dans le tableau.
- **Chargement de la définition.** Le panneau sert aux [deux variantes de pilotage](../phase-01-socle/OGC-10-definir-modele-filtres.md#deux-variantes-de-pilotage) : la définition vient du catalogue d’`igo2-api` ou du fichier de contexte.
  - Valider la définition avec le JSON Schema du contrat avant de l’appliquer. Une définition invalide suit la [règle de résolution](../phase-01-socle/OGC-10-definir-modele-filtres.md#règles-de-résolution) : aucun filtre ni panneau, et un message qui indique la couche et le contrôle.
- **Sauvegarde.**
  - Enregistrement dans l’API : faire écrire `filterState` par `saveableOptions` de chaque source filtrable, sans la définition. Effacer un filtre écrit `null` pour ce contrôle ([OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md#règles-de-résolution)); valider le parcours complet avec OGC-08C et OGC-10F.
  - En mode statique : conserver les choix en mémoire uniquement, sans sauvegarde dans un fichier ni dans le navigateur.
- **Messages.** Afficher en FR/EN, dans `geo/src/locale/fr.geo.json` et `en.geo.json`, les messages de la résolution : valeur restaurée invalide, option retirée, champ indisponible, définition invalide, variante non offerte par le service. Conserver la saisie lors d’une erreur d’application.
- **Présentation.** Les [maquettes](#maquettes) sont indicatives. Retenir :
  - un en-tête et une barre d’actions fixes, avec un contenu qui défile entre les deux;
  - chaque condition dans une carte, avec son bouton de suppression aligné à droite;
  - l’opérateur du groupe rappelé en texte entre deux éléments, et un sous-groupe en retrait délimité par une bordure gauche épaisse;
  - des champs Angular Material compacts (`appearance="outline"`, `subscriptSizing="dynamic"`), adaptés à la largeur du panneau latéral de l’application.

  Utiliser les couleurs du thème IGO (couleur primaire, surfaces), sans couleur codée en dur, et ne jamais transmettre une information par la seule couleur.

- **Accessibilité.** Navigation au clavier, libellés associés aux contrôles, annonce du nombre de filtres actifs et des erreurs, contraste du badge. Chaque groupe a `role="group"` et un libellé qui annonce son opérateur. Le menu d’ajout est utilisable au clavier, et l’option « Emprise de la carte » permet de créer une condition spatiale sans dessiner.
- **Démo et documentation.** Adapter `projects/demo/src/app/geo/ogc-filter/` à la variante OWS. La démo CQL2 relève d’[OGC-10A](OGC-10A-filtrer-features-cql2.md). Ajouter un guide dans `docs/migrations/`, comme ceux de `docs/migrations/v21/`, avec les changements de points d’entrée et les API dépréciées.

### Constructeur de conditions

Rendu du contrôle `conditions`, identique pour toutes les variantes. Les types, champs et opérateurs offerts proviennent du contrat de variante.

- **Ajout.** Le bouton « Ajouter une condition » ouvre un menu de trois types : attributaire, temporelle et spatiale. Un type n’est proposé que si la variante offre au moins un champ de ce type et un opérateur applicable; sinon il n’est pas affiché, et une infobulle du menu en donne la raison. Le type spatial n’existe que dans la variante CQL2 ([OGC-10A](OGC-10A-filtrer-features-cql2.md)).
- **Champ.** Choisi dans une liste filtrée selon le type de la condition, jamais saisi à la main. Les libellés de la définition ou des `queryables` sont affichés lorsqu’ils existent.
- **Opérateur.** Seulement ceux qui s’appliquent au type du champ et que la définition et le service permettent.
- **Valeur.** La saisie dépend du type et de l’opérateur : texte, nombre, liste à choix multiple pour `IN` ou pour un champ avec `enum`, date ou intervalle de dates pour une condition temporelle, géométrie pour une condition spatiale.
- **Géométrie.**
  - Les boutons « Emprise » et « Polygone » activent l’outil de dessin d’`@igo2/geo` (`geo/src/lib/draw/`); « Emprise de la carte » reprend l’étendue visible. Une condition porte une seule géométrie.
  - La géométrie reste affichée et modifiable sur la carte pendant l’édition, avec un style distinct de celui de l’outil de filtre spatial existant. La modifier met à jour la condition et l’aperçu.
  - Sous les boutons, une puce en lecture seule résume l’emprise avec des coordonnées arrondies. Supprimer la condition retire sa géométrie de la carte.
- **Groupes.** Le groupe racine a son opérateur ET/OU. « Ajouter un groupe » crée un sous-groupe qui prend l’opérateur inverse de son parent. Un sous-groupe a son propre opérateur, son bouton d’ajout de condition et son bouton de suppression, mais ne peut pas contenir de groupe. Les types de conditions se combinent librement dans un même groupe, par exemple une condition spatiale OU une condition attributaire. Supprimer un groupe supprime aussi ses conditions.
- **Validation.** Une condition sans champ, opérateur ou valeur est signalée sur place et bloque « Appliquer », avec un message qui la désigne. Elle n’est ni ignorée en silence, ni enregistrée dans l’état.

## Critères d’acceptation

- [ ] Les contrôles OWS sont construits selon la définition et leur état par défaut est rendu correctement.
- [ ] Le panneau commun et ses points d’entrée remplacent le parcours WMS/WFS, sans changer les requêtes OWS. L’intégration des variantes OGC API est acceptée par OGC-10A, 10B et 10C.
- [ ] Le client sérialise `filterState` sans la définition et conserve `null` pour un filtre effacé. La sauvegarde et la réouverture réelles sont testées avec OGC-10F lors de la recette API, sans bloquer la livraison du panneau.
- [ ] En mode statique, après modification d’un filtre puis rechargement de l’application, le panneau reprend les valeurs par défaut du fichier de contexte.
- [ ] Une définition invalide dans un fichier de contexte n’offre aucun panneau et affiche un message qui indique la couche et le contrôle.
- [ ] Une couche WMS avec `TIME` seul ouvre le panneau. Si elle offre aussi `During`, les deux périodes se règlent, s’effacent et se restaurent indépendamment.
- [ ] Un domaine inaccessible, une valeur restaurée invalide et une erreur d’application affichent un message FR/EN sans perdre la saisie.
- [ ] Le constructeur de conditions crée des conditions et des sous-groupes ET/OU; il refuse un groupe dans un sous-groupe, et un nouveau sous-groupe prend l’opérateur inverse de son parent.
- [ ] Le menu d’ajout ne propose que les types de conditions offerts par la variante. Aucun type spatial n’est proposé pour une couche WMS, WFS ou de tuiles vectorielles.
- [ ] Une condition incomplète bloque « Appliquer » et est signalée. « Réinitialiser » rétablit les valeurs par défaut, et « Effacer » retire le filtre même s’il a une valeur par défaut.
- [ ] Le panneau utilise les couleurs du thème IGO et reste lisible sans perception des couleurs.
- [ ] Le panneau passe une vérification d’accessibilité au clavier et au lecteur d’écran, y compris la création d’une condition spatiale par l’emprise de la carte.

## Maquettes

Des maquettes du constructeur ont été produites en décembre 2026. Elles servent de référence visuelle, pas de spécification; les règles retenues sont intégrées ci-dessus, à [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md) et à [OGC-10A](OGC-10A-filtrer-features-cql2.md). Les éléments suivants ne sont pas retenus :

| Élément des maquettes                                             | Décision                                                                                                                                                |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Titre « Filtres OGC API - CQL2 » et badge « CQL2-Text & JSON »    | Le panneau est commun aux variantes OWS et CQL2. Le titre est celui de la couche; l’aperçu indique le langage.                                          |
| Couleurs fixes (`#1976D2`, `#F8FAFC`, `#1E293B`)                  | Couleurs du thème IGO.                                                                                                                                  |
| Requête `POST /search` avec CQL2 JSON                             | `GET` sur le lien `items` avec `filter` et `filter-lang` ([OGC-10A](OGC-10A-filtrer-features-cql2.md)). `/search` n’est pas défini par Features Part 3. |
| Nombre de résultats sur le bouton, avant application              | Nombre affiché après application, lorsque le service le renvoie, sans requête de décompte à chaque modification.                                        |
| Moteurs MapLibre ou Leaflet                                       | IGO utilise OpenLayers et l’outil de dessin d’`@igo2/geo`.                                                                                              |
| Application du filtre à chaque modification valide des conditions | Les conditions libres s’appliquent par « Appliquer »; seul l’aperçu se met à jour pendant la saisie.                                                    |

## Hors périmètre

L’outil de filtre spatial existant (`geo/src/lib/filter/spatial-filter/`) reste distinct : le constructeur ne le remplace pas. L’envoi des filtres au serveur relève des tickets de chaque variante. L’export de données ne change pas.
