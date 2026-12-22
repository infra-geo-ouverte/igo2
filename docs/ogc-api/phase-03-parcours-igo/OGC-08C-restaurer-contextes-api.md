# OGC-08C — Sauvegarder et restaurer les couches OGC API dans les contextes d’igo2-api

**Dépôt :** `infra-geo-ouverte/igo2-api` · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-03B](../phase-01-socle/OGC-03B-cataloguer-couches-api.md), [OGC-03](../phase-01-socle/OGC-03-definir-identite-partage.md); recette conjointe avec [OGC-08A](OGC-08A-integrer-catalogue-contextes.md) · [Vue d’ensemble](../README.md)

## Objectif

Un contexte enregistré dans `igo2-api` qui contient des couches OGC API se rouvre avec la même collection, la même variante, le même style et, pour Maps, la même association avec la collection Features interrogée. Les filtres pilotés sont traités par [OGC-10F](OGC-10F-stocker-filtres-api.md).

## Fonctionnement actuel

Chemins relatifs à `igo2-api/src/`, branche `next` (`16af5b4`).

- **Enregistrement.** Pour chaque couche, `createLayerContext` (`context/layer/context-layer.service.ts:352-373`) appelle `getLayerOrCreate`, puis `parseLayerToContextLayer` (`context/layer/context-layer.ts:7`). Cette fonction :
  - retire `type`, `url` et `params` des options de source (`LayerSourceKeys`, `layer/layer.service.ts:38`), et ne garde de `params` que `STYLES`;
  - retire `title` des options de couche;
  - garde tout le reste dans `context_layer.sourceOptions` et `context_layer.layerOptions`.

  Une couche globale invisible n’est pas enregistrée (`context-layer.service.ts:362`).

- **Restauration.** `formatLayersToOptions` (`context-layer.service.ts:206`) appelle `mergeLayerContext` (`context/layer/context-layer.utils.ts:28`). Celle-ci part des options de la couche du catalogue, puis y fusionne en profondeur celles du contexte (`:62`). Le seul traitement propre à un type d’options concerne `ogcFilters` (`:51-60`).
- **Fusion profonde.** Un tableau du contexte remplace celui du catalogue. Une clé absente du contexte garde la valeur du catalogue, et `null` est repris tel quel.

Constats du 21 décembre 2026, par un essai hors dépôt des fonctions de `next`, avec une couche OGC API fictive :

- les propriétés hors de `params` (`collectionId`, `styleId`, filtre) sont conservées dans `context_layer`, alors que `params.limit` est perdu;
- un filtre CQL2 qui porte sur une propriété inexistante est restauré sans contrôle;
- un filtre retiré par l’usager, donc absent du contexte, revient avec la valeur du catalogue.

## Travaux

- **Enregistrement.** Vérifier que `parseLayerToContextLayer` conserve tout ce que le contrat d’[OGC-03](../phase-01-socle/OGC-03-definir-identite-partage.md) déclare comme partagé : identifiant de collection s’il n’est pas dans la clé, `styleId`, grille, association Maps → Features. Ne rien laisser dans `params` qui doive survivre, sauf ce qui est dans la clé.
- **Restauration.** Vérifier que `mergeLayerContext` reconstruit une couche OGC API complète à partir de la ligne `layer` et de la ligne `context_layer`. Ne pas ajouter de fusion propre aux options OGC API : un tableau d’association est remplacé en entier, ce qui correspond au comportement attendu.
- **Effacement explicite.** Lorsque l’usager retire une valeur que le catalogue fournit (style, association), le client l’enregistre à `null` ([OGC-03](../phase-01-socle/OGC-03-definir-identite-partage.md)). L’API doit conserver ce `null` à l’enregistrement et le transmettre à la restauration. Une fusion RFC 7396 traite `null` comme suppression de clé : pour les options concernées, le point d’écriture doit donc préserver explicitement ces valeurs (ou définir une représentation équivalente) plutôt que leur appliquer une fusion récursive standard.
- **Permissions.** Vérifier que `validateLayerPermissions` et `urlAllowed` s’appliquent aux URL OGC API comme aux autres. Une collection dont l’URL n’est pas permise est exclue comme une couche WMS.
- **Tests.** Ajouter des tests unitaires de `mergeLayerContext` et de `parseLayerToContextLayer`. Aucun test ne les appelle directement aujourd’hui : `context/layer/test/context-layer.e2e.ts` porte sur les routes, et `layer/utils/test/layer.utils.test.ts:86` vérifie seulement que `sanitizeLayerSourceOptions` garde `ogcFilters`. Couvrir les quatre types OGC API, une couche WMS de référence, l’effacement par `null` et une couche du catalogue modifiée après l’enregistrement du contexte.

## Critères d’acceptation

- [ ] Un contexte qui mêle des couches WMS, WFS et OGC API est enregistré, puis rouvert dans une session neuve avec les mêmes couches, styles, ordre et visibilité.
- [ ] Une couche Maps rouverte garde son association avec la collection Features interrogée.
- [ ] Une valeur retirée par l’usager ne revient pas à la restauration, y compris après une mise à jour partielle; les tests distinguent `null` explicite d’une clé omise.
- [ ] Les contextes existants se rouvrent avec les mêmes options qu’avant ce ticket.

## Relais

Le client qui construit et restaure ces options est couvert par [OGC-08A](OGC-08A-integrer-catalogue-contextes.md), les filtres par [OGC-10F](OGC-10F-stocker-filtres-api.md).
