# OGC-03 — Définir l’identité et le format partagé des couches OGC API

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 1 — Socle commun  
**Dépendances :** [OGC-01](../phase-00-cadrage/OGC-01-qualifier-pilotes.md), décisions d’identité et de synchronisation consignées · [Vue d’ensemble](../README.md)

## Objectif

Fixer un contrat commun pour identifier, dédupliquer, stocker et reconstruire une couche sans altérer la compatibilité des couches existantes.

## Travaux

- Valider et documenter les types canoniques proposés : `ogcapifeatures`, `ogcapirastertiles`, `ogcapivectortiles`, `ogcapimaps`.
- Distinguer l’identifiant généré par la bibliothèque, l’identifiant explicite du contexte, la clé de synchronisation éventuelle et la représentation dans l’URL partagée. Inventorier les consommateurs, y compris hors d’IGO si le cadrage en identifie.
- Définir comment l’URL du service et l’identifiant de collection sont représentés, ainsi que l’identifiant de tileset, la grille ou le style si ces valeurs distinguent des variantes. Éviter qu’un lien d’accès temporaire, un filtre ou un jeton change l’identité; documenter les exceptions décidées.
- Enregistrer le style choisi par son identifiant OGC (`styleId`), jamais par l’URL de sa feuille, de sa carte ou de sa légende : ces URL dépendent du fournisseur et de la grille. À la restauration, la liste des styles est redécouverte ([OGC-02](OGC-02-decouvrir-services.md)). Un `styleId` qui n’y figure plus est signalé, puis la règle du style par défaut s’applique.
- Pour Maps, prévoir la représentation des collections Features associées à une couche, qui servent à son interrogation (voir [OGC-07B](../phase-02-connecteurs/OGC-07B-interroger-maps.md)). Cette association est conservée dans le contexte et le lien partagé, mais ne fait pas partie de l’identité de la couche.
- Tenir compte d’`igo2-api`, qui enregistre la plupart des contextes ([OGC-03B](OGC-03B-cataloguer-couches-api.md), [OGC-08C](../phase-03-parcours-igo/OGC-08C-restaurer-contextes-api.md)).
  - La couche du catalogue est identifiée par le triplet `type`, `url`, `layers` (index unique `uq_layer_type_url_layers`, `igo2-api/src/layer/layer.model.ts:27-30`, branche `next`). La correspondance entre ce triplet et l’identité OGC API est fixée avec [OGC-03B](OGC-03B-cataloguer-couches-api.md).
  - À l’enregistrement d’un contexte, `parseLayerToContextLayer` (`igo2-api/src/context/layer/context-layer.ts:7`) retire `type`, `url` et `params`, sauf `params.STYLES`. Une valeur nécessaire à la reconstruction doit donc être dans la clé, ou hors de `params`.
- Définir les `saveableOptions` de chaque nouvelle source. La classe de base n’écrit que `id`, `type` et `url` (`igo2-lib/packages/geo/src/lib/datasource/shared/datasources/datasource.ts:26-32`). Y ajouter collection, `styleId`, grille et association Maps → Features. Le stockage de `filterState` relève du panneau commun d’[OGC-10D](../phase-03-parcours-igo/OGC-10D-construire-panneau-filtres.md), pas du contrat d’identité. L’encodeur de lien exclut la définition, l’état et les paramètres de filtre calculés ([OGC-10](OGC-10-definir-modele-filtres.md)).
- Enregistrer à `null` une valeur que l’usager a retirée alors que le catalogue la fournit, par exemple un style ou une association. Le client (`igo2-lib/packages/geo/src/lib/datasource/shared/datasource.service.ts:218-222`) et `igo2-api` (`context/layer/context-layer.utils.ts:62`) fusionnent les options en profondeur : une clé absente du contexte reprend la valeur du catalogue, alors que `null` est conservé.
- Implémenter le contrat et les cas de sérialisation/désérialisation dans la bibliothèque. Définir ce qui est partagé, ce qui doit être redécouvert et ce qui doit rester local. Réserver la validation complète avec de vraies couches à [OGC-08A](../phase-03-parcours-igo/OGC-08A-integrer-catalogue-contextes.md).

## Critères d’acceptation

- [ ] À configuration équivalente, les nouvelles sources reçoivent un identifiant déterministe; deux variantes que le produit permet d’ajouter séparément ne se confondent pas.
- [ ] Un aller-retour du format partagé avec des options de test restitue les propriétés nécessaires à la reconstruction selon le contrat, dont le `styleId`, sans jeton ni clé d’accès. La synchronisation entre environnements est vérifiée avec les consommateurs concernés si elle est exigée pour le jalon.
- [ ] Les tests couvrent les identifiants des configurations WMS/WFS existantes et la lecture des anciens liens déjà pris en charge. La restauration ne dépend pas d’une migration de ces identifiants.
- [ ] Sur des jeux de test, la sérialisation préserve une valeur explicitement retirée (`null`) et la distingue d’une clé absente. La sauvegarde et la réouverture réelles dans `igo2-api` sont vérifiées par [OGC-08C](../phase-03-parcours-igo/OGC-08C-restaurer-contextes-api.md).
- [ ] Sur des options de test, ni la définition, ni l’état, ni les paramètres de filtre calculés ne sont inclus dans le lien partagé.

## Points de départ

Générateur `generateIdFromSourceOptions`, utilitaires d’identification des couches et encodeur/décodeur du module `context/share-map`. Tester les contrats séparément pour localiser une éventuelle incompatibilité.
