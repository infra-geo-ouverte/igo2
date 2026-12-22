# OGC-10E — Refaire les filtres WMS et WFS sur le nouveau modèle

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md) pour démarrer (contrat et convertisseur); développer et livrer avec [OGC-10D](OGC-10D-construire-panneau-filtres.md). Intégrer les changements communs aux workspaces après la fusion d’[OGC-09A](OGC-09A-creer-tableau-features.md) · [Vue d’ensemble](../README.md)

## Objectif

Faire passer les couches WMS et WFS au nouveau modèle de filtres, dans la variante OWS, sans changer ce que reçoit le serveur : le même OGC Filter Encoding 1.1 et, pour WMS, le même paramètre `TIME`. Pendant la transition, `ogcFilters` et `timeFilter` restent lisibles.

## Fonctionnement actuel

Chemins relatifs à `igo2-lib/packages/geo/src/lib/`, branche `next` (`9bdc6af58`).

- **Initialisation.** Les sources WMS (`datasource/shared/datasources/wms-datasource.ts:151-226`) et WFS (`wfs-datasource.ts:86-141`) déduisent le type de chaque sélecteur, activent le mode avancé s’il n’y a aucun sélecteur et, pour WMS, chargent les champs depuis WFS si le mode `editable` est actif.
- **Écriture du filtre.** `OgcFilterWriter.handleOgcFiltersAppliedValue` (`filter/shared/ogc-filter.ts:736`) produit le XML. Quatre appelants :
  - `FILTER` de WMS, répété pour chaque couche de `LAYERS` (`wms-datasource.ts:220`);
  - `filter` de WFS (`wms-wfs.utils.ts:77`);
  - export WFS (`download/shared/download.service.ts:66`). Si aucun filtre n’est actif, l’export envoie un filtre d’emprise pour ne pas télécharger toute la couche;
  - couches liées WMS ↔ WFS (`map/shared/linkedLayers.utils.ts:330`).
- **Synchronisation.** `setOgcFilters` émet l’événement `ogcFilters` (`wfs-datasource.ts:138-141`), que `linkedLayers.utils.ts:256-330` propage à la couche liée.
- **Tableau.** `workspace/shared/wms-workspace.service.ts:90-95` et `:172-173`, `edition-workspace.service.ts:136-141` et `:202-203`, ainsi que `workspace-selector.directive.ts:207-209` et `workspace-updator.directive.ts:166`, lisent `ogcFilters.enabled`.
- **Sauvegarde.** `getSaveableOgcParams` (`wms-wfs.utils.ts:313-338`) enregistre une partie de la définition dans le contexte ([OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md#pourquoi-refaire-le-modèle)).

## Travaux

- **Variante OWS.** Implémenter le contrat de variante d’[OGC-10D](OGC-10D-construire-panneau-filtres.md) pour WMS et WFS :
  - champs depuis `sourceFields`, avec le chargement actuel des valeurs depuis WFS;
  - opérateurs déjà écrits par `OgcFilterWriter`;
  - application de l’expression résolue par un seul point d’entrée, qui remplace `handleOgcFiltersAppliedValue` pour les quatre appelants.
- **Requêtes identiques.** Garder `FILTER` par couche de `LAYERS`, `filter` pour WFS, le filtre d’emprise de l’export, l’avertissement sur les couches WMS multiples et l’application du filtre à `GetFeatureInfo`.
- **Dimension temporelle WMS.** Appliquer le contrôle `period` ciblant `TIME` indépendamment de `FILTER` dans `GetMap` et `GetFeatureInfo`. Conserver le format existant : une valeur pour un instant ou deux bornes identiques, `début/fin` pour un intervalle. Effacer `TIME` sans toucher à `FILTER`, et inversement.
- **Couches liées.** Synchroniser les valeurs des contrôles communs de `filterState` entre WMS et WFS au lieu de copier `ogcFilters`. La dimension `TIME` reste propre à WMS : une mise à jour depuis WFS ne doit ni l’écraser ni l’effacer. Conserver sa synchronisation entre deux couches WMS liées par `timeFilter`.
- **Tableau.** Remplacer les lectures d’`ogcFilters.enabled` par la présence d’une définition.
- **Lecture de l’ancien format.** Conserver `ogcFilters` et `timeFilter` WMS avec la mention `@deprecated` jusqu’à la [version majeure de retrait](../phase-01-socle/OGC-10-definir-modele-filtres.md#transition), au moins un an après la publication du nouveau modèle. Sans `filterDefinition`, convertir en mémoire les deux options, seules ou ensemble, avec le convertisseur partagé d’[OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md). En mode API, convertir aussi les états anciens; les identifiants déterministes permettent de les restaurer après la migration du catalogue. En mode statique, les responsables convertissent les fichiers avant de passer à la version majeure de retrait ([OGC-10I](OGC-10I-piloter-filtres-contextes-json.md)).
- **Sauvegarde.** Ne plus appeler `getSaveableOgcParams`; transmettre l’état produit par le panneau. L’écriture de `filterState` dans `saveableOptions` est possédée par [OGC-10D](OGC-10D-construire-panneau-filtres.md).
- **Compatibilité publique.** OGC-10D remplace les points d’entrée de l’interface. Marquer les anciennes API publiques `@deprecated` sans les retirer de ce lot. Leur retrait et celui de la lecture de compatibilité relèvent de la version majeure prévue par [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md#transition). Conserver les sérialisations OGC Filter Encoding 1.1 et `TIME`.
- **Comparaison.** Pour chaque configuration de l’inventaire d’[OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md), y compris les six contextes JSON d’`igo2` et la démo, produire les requêtes WMS, WFS et d’export avant et après, et vérifier qu’elles sont équivalentes. Conserver ces cas comme tests de non-régression.

## Critères d’acceptation

- [ ] Pour chaque configuration de l’inventaire, la valeur par défaut et chaque choix possible produisent un filtre OGC Filter Encoding 1.1 équivalent à celui d’avant, dans `GetMap`, `GetFeatureInfo`, `GetFeature` et l’export.
- [ ] Pendant la transition, une couche configurée avec `ogcFilters`, `timeFilter` WMS ou les deux reste utilisable sans modification. Les paramètres `TIME` et `FILTER` restent équivalents avant et après conversion.
- [ ] Une couche WMS et sa couche WFS liée restent synchronisées dans les deux sens.
- [ ] Le client charge un jeu de données de contexte au format historique et restaure les mêmes filtres actifs. La réouverture via l’API est vérifiée lors de la recette conjointe d’OGC-12.
- [ ] Le guide de migration liste les composants et les options dépréciés de l’API publique de `@igo2/geo`.

## Hors périmètre

CQL2 sur WMS et WFS ([OGC-10A](OGC-10A-filtrer-features-cql2.md#cql2-sur-wms-et-wfs)); migration des données du catalogue et des contextes ([OGC-10H](OGC-10H-migrer-filtres.md)) et conversion des fichiers de contexte JSON ([OGC-10I](OGC-10I-piloter-filtres-contextes-json.md)).
