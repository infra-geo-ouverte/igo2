# OGC-10A — Filtrer une couche Features avec CQL2

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-04](../phase-02-connecteurs/OGC-04-afficher-features.md), [OGC-08A](OGC-08A-integrer-catalogue-contextes.md) et [OGC-10F](OGC-10F-stocker-filtres-api.md) en mode API, [OGC-09A](OGC-09A-creer-tableau-features.md), [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md), [OGC-10D](OGC-10D-construire-panneau-filtres.md), pilote compatible avec Features Part 3; recette conjointe avec [OGC-09B](OGC-09B-integrer-tableau-portail.md) · [Vue d’ensemble](../README.md)

## Objectif

Permettre de filtrer une collection OGC API Features compatible avec la variante CQL2 du modèle de filtres ([OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md)). L’usager utilise le panneau commun ([OGC-10D](OGC-10D-construire-panneau-filtres.md)), depuis la couche ou le tableau, comme pour WMS et WFS. Le serveur applique le filtre; la carte, le tableau et l’export utilisent la même requête.

Ce ticket établit la variante CQL2 : lecture des capacités, sérialisation et envoi. Maps ([OGC-10B](OGC-10B-filtrer-maps.md)) et Tiles ([OGC-10C](OGC-10C-filtrer-tiles.md)) la réutilisent. Les couches WMS et WFS passent au même modèle dans la variante OWS ([OGC-10E](OGC-10E-refaire-filtres-ows.md)), sans changer les filtres envoyés au serveur.

## Fonctionnement actuel des filtres

Sauf mention contraire, les chemins sont relatifs à `igo2-lib/packages/geo/src/lib/`.

- **Bouton de couche.** `filter/ogc-filter-button/` est placé dans les outils de carte d’`@igo2/integration` (`map/map-tools`, `map/map-tool` et `map/map-details-tool`). Il s’affiche si `ogcFilters.enabled` est vrai et qu’un sélecteur (`pushButtons`, `checkboxes`, `radioButtons`, `select`, `autocomplete`) ou le mode `editable` est configuré. Le pipe `filter/shared/filterable-datasource.pipe.ts` applique les mêmes conditions.
- **Sources concernées.** Seules les sources WMS et WFS ont `ogcFilters` (`datasource/shared/datasources/wms-datasource.ts:151-226`, `wfs-datasource.ts:90-138`). Par défaut, le filtre est activé et modifiable pour WFS, pas pour WMS (`filter/shared/ogc-filter.ts:85-117`).
- **Encodage.** `OgcFilterWriter.buildFilter` construit des filtres `ol/format/filter` et les sérialise en OGC Filter Encoding 1.1 (`filter/shared/ogc-filter.ts:118-185`).
- **Envoi.** Le filtre est envoyé dans le paramètre `FILTER` de WMS, répété pour chaque couche de `LAYERS` (`formatProcessedOgcFilter`, `filter/shared/ogc-filter.ts:939-963`), et dans `filter` de WFS (`datasource/shared/datasources/wms-wfs.utils.ts:52-110`). OpenLayers reprend les paramètres de la source dans `GetFeatureInfo`; le filtre WMS s’applique donc aussi au clic.
- **Couches liées.** Une couche WMS et sa couche WFS synchronisent leurs `ogcFilters` (`map/shared/linkedLayers.utils.ts:256-330`).
- **Aucun filtre local.** Aucun filtre n’évalue les données en mémoire, sauf les filtres d’affichage du tableau (emprise, sélection).

## Travaux

- **Expressions.** Écrire les expressions de la variante CQL2 en CQL2 JSON, avec la structure normative `{"op": ..., "args": [...]}` illustrée dans [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md). Limiter opérateurs et fonctions aux classes de conformité annoncées par le service; ne pas ajouter de champ IGO tel que `clientSideOnly` à l’expression sérialisée. La même expression résolue sert à la carte, au tableau, à l’export, à l’interrogation d’une couche Maps associée et au filtre d’affichage des tuiles vectorielles.
- **Capacités.** À partir du profil d’[OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md), considérer une collection filtrable si les classes de conformité Features Part 3 et un encodage CQL2 sont annoncés.
  - Encodages : prendre ceux de l’`enum` du paramètre `filter-lang` dans la définition d’API. Le `default` de cet `enum` est l’encodage utilisé lorsque `filter-lang` est omis; selon Part 3, c’est `cql2-text` par défaut.
  - Champs et types : les lire dans `queryables` et les classer selon les types normalisés du [contrat de variante](OGC-10D-construire-panneau-filtres.md#travaux) :
    - attributaires : `string`, `number`, `integer`, `boolean`, et liste de valeurs si la propriété a un `enum`;
    - temporels : `string` avec `format` `date` ou `date-time`;
    - géométriques : propriété spatiale déclarée par le schéma, par un `format` `geometry-*` ou une référence à un schéma GeoJSON. Vérifier sur le pilote la forme publiée ([OGC-01](../phase-00-cadrage/OGC-01-qualifier-pilotes.md)).

    Une propriété dont le type n’est pas reconnu n’est pas offerte, et le panneau l’indique.

  - Opérateurs : n’offrir que ceux des classes CQL2 annoncées.
    - Basic CQL2 : opérateurs logiques, comparaisons et `IS NULL`. Advanced Comparison Operators ajoute `LIKE`, `BETWEEN` et `IN`.
    - Temporal Functions : `T_BEFORE`, `T_AFTER` et `T_DURING`. Sans cette classe, aucune condition temporelle n’est offerte avec ces opérateurs.
    - Basic Spatial Functions : `S_INTERSECTS` avec une emprise (`BBOX`). Basic Spatial Functions with additional Spatial Literals ajoute le polygone. Spatial Functions ajoute `S_WITHIN`, `S_CONTAINS` et `S_DISJOINT`. Sans classe spatiale, le type de condition spatial n’est pas offert.
- **Conditions spatiales.** Le panneau saisit la géométrie ([OGC-10D](OGC-10D-construire-panneau-filtres.md#constructeur-de-conditions)); la variante la convertit et la sérialise.
  - Transformer l’emprise ou le polygone de la projection de la carte vers CRS84 (longitude, latitude), le système par défaut de CQL2. Ne pas utiliser `filter-crs` dans ce ticket.
  - Écrire l’emprise dans l’ordre `minX, minY, maxX, maxY`. Fermer l’anneau du polygone et refuser un polygone invalide, par exemple qui se recoupe.
  - Arrondir les coordonnées à six décimales pour limiter la longueur de l’URL. Ne pas simplifier un polygone sans en informer l’usager : si l’URL reste trop longue, appliquer la règle de la [requête](#travaux).
- **Sérialisation.** Écrire CQL2 Text et CQL2 JSON à partir du modèle, sans analyseur de texte dans ce ticket. Valider l’encodage retenu sur le pilote.
  - CQL2 Text : parenthèses explicites autour de chaque sous-groupe; dates en ISO 8601 (`DATE('…')`, `TIMESTAMP('…')`, `INTERVAL('début','fin')`); géométries en `BBOX(…)` ou `POLYGON((…))`, par exemple `S_INTERSECTS(geom, BBOX(-71.3,46.7,-71.1,46.9))`.
  - CQL2 JSON : structure `{"op": "and", "args": [...]}`, avec un nœud par sous-groupe et des géométries GeoJSON.
  - Les deux encodages d’un même état sont équivalents, ce qui est vérifié par des tests.
- **Aperçu et décompte.** Fournir au panneau l’aperçu en CQL2 Text de l’expression, même si la requête utilise CQL2 JSON. Fournir le nombre d’entités à partir de `numberMatched` de la réponse, s’il est présent. Sinon, ne pas afficher de nombre, sans parcourir les pages pour le calculer.
- **Panneau et points d’entrée.** Utiliser le panneau, le bouton, les outils et l’action du tableau d’[OGC-10D](OGC-10D-construire-panneau-filtres.md) pour la couche Features et son workspace ([OGC-09A](OGC-09A-creer-tableau-features.md)), sans bouton ni action propre à OGC API. Fournir les messages FR/EN qui expliquent pourquoi un champ ou un opérateur n’est pas offert.
- **Requête.** Utiliser `GET` sur le lien `items` avec les paramètres encodés `filter` et `filter-lang`. Traiter la limite de longueur d’URL, notamment avec un polygone : refuser un filtre trop long avec un message, sans le tronquer. Ne pas inventer de `POST` ni de filtre local de repli.
- **Application.** Appliquer ou effacer le filtre en rechargeant la couche et le tableau à partir de la requête mise à jour, sans mélanger les pages d’anciennes requêtes.
- **Contrat de variante.** Implémenter pour Features le contrat de variante d’[OGC-10D](OGC-10D-construire-panneau-filtres.md) : champs issus de `queryables`, opérateurs des classes annoncées, application, effacement et lecture du filtre actif. [OGC-10B](OGC-10B-filtrer-maps.md) et [OGC-10C](OGC-10C-filtrer-tiles.md) l’implémentent pour Maps et pour les tuiles vectorielles.
- **Conservation.** En mode API, le panneau enregistre `filterState` dans le contexte ([OGC-10D](OGC-10D-construire-panneau-filtres.md)). En mode statique, les choix restent en mémoire uniquement. Le lien partagé ne contient ni cet état ni l’expression CQL2 calculée.
- **Démo et pilotage statique.** Ajouter un exemple CQL2 à la démo OWS et fournir, pour la recette portail, un contexte JSON d’exemple utilisant une collection Features pilote. Documenter cet exemple séparément des contextes OWS convertis par OGC-10I, sans attendre leur conversion.
- **Erreurs.** Conserver la saisie lors d’une erreur et expliquer en FR/EN pourquoi le filtre n’est pas disponible ou n’a pas pu être appliqué.

## CQL2 sur WMS et WFS

Offrir des expressions CQL2 aussi sur les couches WMS et WFS a été évalué. Ce n’est pas prévu dans le premier périmètre : les couches OWS utilisent le panneau commun avec la variante OWS, qui envoie toujours de l’OGC Filter Encoding 1.1 ([OGC-10E](OGC-10E-refaire-filtres-ows.md)).

- **MapServer n’accepte ni CQL2 ni CQL en WMS et WFS.** Le paramètre `FILTER` de WMS est une extension MapServer qui n’accepte que du OGC Filter Encoding en XML. Il s’applique à `GetMap`, à `GetFeatureInfo` et à la légende qui dépend du contenu, avec un filtre par couche de `LAYERS`, et il est incompatible avec `SLD` et `SLD_BODY`. En WFS, `FILTER_LANGUAGE` n’accepte que le langage OGC FES. Dans le code de MapServer, CQL2 n’existe que dans le module OGC API (`src/mapogcapi.cpp`). Une cible CQL n’est donc pas possible en WMS et WFS : il faudrait traduire CQL2 en OGC Filter Encoding 1.1, le langage qu’IGO envoie aujourd’hui.
- **La traduction est possible, mais pour un sous-ensemble seulement.** Ce serait le même encodage qu’IGO produit aujourd’hui avec `ol/format/filter`.
  - Correspondances possibles : `and`, `or` et `not`; comparaisons vers `PropertyIs*`; `isNull`; `between`; `in` traduit en `Or` d’égalités; `like`, en réécrivant les jokers `%` et `_` vers ceux qu’IGO utilise déjà; `CASEI` vers `matchCase="false"`; opérateurs spatiaux, en transformant les géométries dans la projection de la couche.
  - Opérateurs sans équivalent : `ACCENTI`, comparaisons entre propriétés, arithmétique, fonctions, tableaux et la plupart des relations temporelles. La sémantique de `t_during` par rapport à `During` resterait à valider.
- **Le panneau commun réduit le coût restant.** L’interface est la même pour toutes les couches ([OGC-10D](OGC-10D-construire-panneau-filtres.md)), et les couches liées, l’export et les contextes passent au nouveau modèle ([OGC-10E](OGC-10E-refaire-filtres-ows.md)). Il resterait à écrire la traduction CQL2 → OGC Filter Encoding 1.1, à limiter les opérateurs au sous-ensemble traduisible et à revalider les couches en production.
- Si un langage d’expression unique devient prioritaire, ouvrir un ticket distinct à partir de ce constat.

Sources : [Filter Encoding dans MapServer](https://mapserver.org/ogc/filter_encoding.html) et code de MapServer, branche `main` consultée le 21 décembre 2026 : `src/mapwms.cpp`, analyse et application de `FILTER` (`:1494-1497`, `:355-445`, `:2183-2197`); `src/mapwfs.cpp`, contrôle de `FILTER_LANGUAGE` (`:2383-2392`); `src/mapogcfilter.cpp`, `PropertyIsLike` (`:1331-1355`).

## Critères d’acceptation

- [ ] Sur le pilote, depuis le bouton de la couche comme depuis le tableau, une expression valide réduit les résultats côté serveur. La carte et le tableau affichent le même sous-ensemble chargé, et le badge indique le filtre actif. Effacer le filtre rétablit la requête sans filtre.
- [ ] Les caractères spéciaux, champs indisponibles, expressions incompatibles, URL trop longues et erreurs du serveur sont couverts par des tests. Un échec ne déclenche pas automatiquement un chargement non filtré présenté comme filtré.
- [ ] Un service sans Filtering ou sans schéma `queryables` exploitable reste consultable; le bouton de filtre n’est pas offert ou indique la raison, et le constructeur n’offre aucun opérateur non confirmé.
- [ ] En mode API, une définition pilotée dans la variante CQL2 s’affiche dans le panneau commun, et l’état restauré d’un contexte produit la même requête qu’avant l’enregistrement.
- [ ] Sur le pilote, un sous-groupe OU qui combine une condition spatiale (emprise ou polygone) et une condition attributaire ou temporelle produit le filtre attendu, en CQL2 Text et en CQL2 JSON, et réduit les résultats côté serveur.
- [ ] Modifier ou redessiner la géométrie met à jour la condition et l’aperçu. La géométrie envoyée est en CRS84, quelle que soit la projection de la carte.
- [ ] Les types de conditions et les opérateurs temporels et spatiaux ne sont offerts que si les classes de conformité correspondantes sont annoncées.
- [ ] Le nombre d’entités affiché provient de `numberMatched`; sans cette valeur, aucun nombre n’est affiché.
- [ ] En mode statique, le contexte d’exemple CQL2 fonctionne sans API; le rechargement reprend les valeurs par défaut du JSON et non les choix de l’usager.

## Hors périmètre

Éditeur texte brut; requête `POST`, y compris `/search`; opérateurs au-delà de ceux listés ci-dessus (par exemple `S_CROSSES`, `S_OVERLAPS`, `S_TOUCHES`, fonctions de tableaux); géométries autres que l’emprise et le polygone, ou reprises d’une couche ou d’une sélection; `filter-crs`; CQL2 sur WMS et WFS (section précédente), filtre temporel par `datetime`. Ce paramètre est l’équivalent normalisé du `TIME` de WMS dans Features, Maps et Tiles; il fera l’objet d’un ticket distinct au besoin. Maps et Tiles sont couverts par [OGC-10B](OGC-10B-filtrer-maps.md) et [OGC-10C](OGC-10C-filtrer-tiles.md), l’export du résultat filtré par [OGC-11](OGC-11-exporter-features.md).
