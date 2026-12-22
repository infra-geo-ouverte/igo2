# OGC-10C — Filtrer l’affichage des tuiles vectorielles

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-10A](OGC-10A-filtrer-features-cql2.md), [OGC-10D](OGC-10D-construire-panneau-filtres.md), [OGC-06](../phase-02-connecteurs/OGC-06-afficher-tiles-vectorielles.md) · [Vue d’ensemble](../README.md)

## Objectif

Filtrer une couche OGC API Tiles vectorielle avec le panneau commun ([OGC-10D](OGC-10D-construire-panneau-filtres.md)) et la variante CQL2 d’[OGC-10A](OGC-10A-filtrer-features-cql2.md), par un filtre d’affichage évalué localement sur les objets des tuiles déjà chargées. C’est le seul mode de filtre prévu pour Tiles. Les tuiles raster ne sont pas filtrables.

## Ce que prévoit la norme

[Tiles 1.0](https://docs.ogc.org/is/20-057/20-057.html) ne définit aucun filtre par attribut, seulement `datetime` (classe DateTime) et la sélection de collections. Comme pour Maps ([OGC-10B](OGC-10B-filtrer-maps.md)), un serveur pourrait déclarer `filter` sur la ressource de tuiles dans sa définition d’API. Ce mode n’est pas prévu : il est rarement publié, et chaque filtre produit des tuiles distinctes, peu ou pas mises en cache par le serveur.

## Portée

- **Tuiles vectorielles :** filtre d’affichage local, décrit ci-dessous. C’est le premier filtre d’IGO évalué sur des données en mémoire : les filtres actuels sont tous appliqués par le serveur.
- **Tuiles raster :** non filtrables. Le bouton de filtre n’est pas offert, ou il indique la raison. Si une couche Maps ou Features de la même collection existe, l’utilisateur peut l’ajouter pour filtrer.

## Limites à présenter à l’utilisateur

- Seules les propriétés présentes dans les tuiles sont filtrables, et elles varient souvent selon le niveau de zoom.
- Les objets sont généralisés et découpés aux limites des tuiles : le filtre s’applique aux fragments affichés.
- Le filtre ne réduit pas les données téléchargées. Il ne donne ni décompte, ni tableau, ni export.
- Les opérateurs spatiaux ne sont pas offerts.

## Mise en œuvre

- **Champs proposés.** Utiliser `layers[].propertiesSchema` des métadonnées du tileset, s’il est publié : il décrit les propriétés présentes dans chaque couche des tuiles. Sinon, utiliser les `queryables` de la collection, en indiquant que certaines propriétés peuvent manquer dans les tuiles.
- **Évaluation.** Évaluer l’expression CQL2 d’[OGC-10A](OGC-10A-filtrer-features-cql2.md) sur les propriétés de chaque objet, avec un évaluateur limité aux opérateurs offerts. Suivre CQL2 : une propriété absente vaut NULL (exigence 2 de Basic CQL2), et un objet pour lequel l’expression vaut faux ou NULL est exclu.
- **Rendu.** Envelopper la fonction de style de la couche : appeler la fonction existante seulement pour les objets retenus, et retourner `undefined` pour les autres. OpenLayers n’affiche pas un objet dont la fonction de style retourne `undefined` (`ol/style/Style.js`, type `StyleFunction`). Appeler ensuite `changed()` sur la couche pour redessiner, sans recharger les tuiles.
  - Cette enveloppe vaut pour un style IGO comme pour une feuille Mapbox GL. Modifier les expressions `filter` de la feuille ne couvrirait que ce format.
  - `stylefunction` d’ol-mapbox-style applique déjà son style à la couche (`ol-mapbox-style/src/stylefunction.js:1864`), puis IGO l’applique de nouveau (`igo2-lib/packages/geo/src/lib/layer/shared/layers/vectortile-layer.ts:92-101`). Appliquer l’enveloppe après ces appels et la rétablir après chaque changement de style ([OGC-06](../phase-02-connecteurs/OGC-06-afficher-tiles-vectorielles.md)).
- **Présentation.** Réutiliser le bouton et le badge du panneau commun ([OGC-10D](OGC-10D-construire-panneau-filtres.md)). Indiquer dans l’interface qu’il s’agit d’un filtre d’affichage, avec ses limites.
- **Conservation.** L’état est enregistré dans `filterState`, comme pour les autres couches ([OGC-10D](OGC-10D-construire-panneau-filtres.md)).

## Critères d’acceptation

- [ ] Sur le pilote, appliquer un filtre masque les objets exclus, et les autres gardent leur style. Effacer le filtre rétablit l’affichage sans recharger les tuiles. Changer de style conserve le filtre.
- [ ] Des tests de l’évaluateur couvrent chaque opérateur offert, les propriétés absentes et les valeurs nulles, y compris avec `IS NULL` et `NOT`.
- [ ] L’interface indique qu’il s’agit d’un filtre d’affichage et en présente les limites.
- [ ] Une couche de tuiles raster n’offre aucun filtre.
- [ ] Les couches MVT, XYZ et WMTS existantes sont inchangées.

## Hors périmètre

Filtre serveur sur les tuiles, même déclaré dans la définition d’API; filtre des tuiles raster; filtre temporel par `datetime`, ticket distinct au besoin; interrogation des tuiles; filtre spatial local.
