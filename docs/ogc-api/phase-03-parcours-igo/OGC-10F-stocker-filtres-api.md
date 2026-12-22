# OGC-10F — Valider et servir les filtres pilotés dans igo2-api

**Dépôt :** `infra-geo-ouverte/igo2-api` · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md), [OGC-08C](OGC-08C-restaurer-contextes-api.md); [OGC-03B](../phase-01-socle/OGC-03B-cataloguer-couches-api.md) est requis pour valider les variantes CQL2. Avant le développement, confirmer le comportement `PATCH` de la branche cible : sur `next` vérifiée, les options sont remplacées; RFC 7396 n’est présent que dans la branche de travail dédiée · [Vue d’ensemble](../README.md)

## Objectif

Stocker la définition des filtres avec la couche du catalogue et l’état de l’usager avec la couche du contexte, en validant les deux. L’API transmet ces données sans les fusionner : le calcul du filtre effectif appartient à la fonction de résolution d’[OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md). Ce ticket couvre le pilotage par l’API. Les applications statiques n’utilisent pas `igo2-api` : leurs fichiers de contexte sont validés avant le déploiement ([OGC-10I](OGC-10I-piloter-filtres-contextes-json.md)) et au chargement ([OGC-10D](OGC-10D-construire-panneau-filtres.md)).

## Fonctionnement actuel

Chemins relatifs à `igo2-api/src/`, branche `next` (`16af5b4`).

- **Aucune validation.** `SourceOptionsSchema` (`layer/layer.schema.ts:29-37`) accepte toute propriété (`additionalProperties: true`). Les couches de contexte reprennent ce schéma (`context/layer/context-layer.schema.ts:9-20`). `ogcFilters` est donc stocké tel quel, sans contrôle.
- **Écriture.**
  - Catalogue : `POST /layers`, `PATCH /layers/:id`, `POST /layers/migrate/batch` et `POST /layers/migrate/layer` (`layer/layer.route.ts`). `sanitizeLayerSourceOptions` (`layer/utils/layer.utils.ts:117`) retire seulement `type`, `url` et le nom de couche.
  - Contexte : `POST /contexts` et `PATCH /contexts/:contextId` avec leurs couches, `POST` et `PATCH /contexts/:contextId/layers` (`context/layer/context-layer.route.ts`), et le clonage.
- **Lecture.** `GET /layers/options` sert les options de la couche du catalogue (`layer/layer.service.ts:345`). À l’ouverture d’un contexte, `mergeLayerContext` fusionne catalogue et contexte; pour `ogcFilters`, il appelle `mergeOgcFilterOptions` (`context/layer/context-layer.utils.ts:51-60` et `:68-256`). Les défauts de cette fusion sont décrits dans [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md#pourquoi-refaire-le-modèle).

## Travaux

- **Schémas.** Ajouter `sourceOptions.filterDefinition` et `sourceOptions.filterState`, facultatifs, sans créer de colonne. Utiliser les schémas du [contrat partagé](../phase-01-socle/OGC-10-definir-modele-filtres.md#distribution-du-contrat). Fastify valide déjà les requêtes de ces routes avec les schémas TypeBox.
- **Validation du catalogue.** Sur chaque route d’écriture du catalogue :
  - refuser une `version` inconnue, un identifiant de contrôle ou d’option en double, et un `default` qui ne correspond à aucune option;
  - refuser une définition qui coexiste avec `ogcFilters` ou, pour WMS, `timeFilter`;
  - pour `period`, exiger une seule cible (`property` ou `parameter: "TIME"`), limiter `TIME` à un contrôle par couche WMS et exiger un pas en mode `fixed`;
  - vérifier que la variante correspond au type de la couche : OWS pour `wms` et `wfs`, CQL2 pour les types OGC API.

  `PATCH` suit RFC 7396 lorsque cette sémantique est intégrée : un tableau est remplacé en entier. Le pilotage envoie donc toujours la définition complète. Ce contrat ne doit pas être supposé tant que le comportement de la branche cible n’est pas harmonisé.

- **Validation du contexte.** Valider la forme de `filterState` à l’enregistrement. Ne pas rejeter un état qui désigne un contrôle absent : la résolution l’ignore avec un message ([OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md#règles-de-résolution)).
- **Séparation.** Dans `parseLayerToContextLayer` (`context/layer/context-layer.ts:7`), retirer `filterDefinition` de `context_layer` : en mode API, la définition reste dans le catalogue. Les définitions dans les fichiers JSON relèvent uniquement du pilotage statique ([OGC-10I](OGC-10I-piloter-filtres-contextes-json.md)).
- **Restauration.** Dans `mergeLayerContext`, reprendre la définition du catalogue et l’état du contexte tels quels, sans fusion de l’un dans l’autre. Conserver les valeurs `null` de l’état.
- **Mises à jour partielles et `null`.** `filterState.values` utilise `null` comme effacement explicite, tandis qu’une clé omise signifie « conserver l’état précédent » ou « utiliser le défaut » selon le contexte. Ne pas appliquer RFC 7396 récursivement aux valeurs de `filterState` : remplacer atomiquement cet objet (ou adopter une représentation équivalente) et tester les deux cas. Vérifier également que les `null` de contexte requis par OGC-08C ne sont pas supprimés par une fusion générique.
- **Lecture.** Vérifier que `GET /layers/options` et l’ouverture d’un contexte renvoient `filterDefinition`. Le parcours client OGC API qui demande ces options est ajouté par [OGC-08A](OGC-08A-integrer-catalogue-contextes.md); vérifier qu’il les lit après livraison d’OGC-10F.
- **Compatibilité des données.** Conserver `mergeOgcFilterOptions` pour les couches et contextes encore dans l’ancien format. Ce ticket livre l’API avant la migration; il ne retire ni l’ancienne fusion ni `layer/utils/filter/`.
- **Tests.** Couvrir les refus de validation, `PATCH` d’une définition complète, l’enregistrement et la restauration d’un état avec `null` explicite et une clé omise, et un contexte dont la couche du catalogue a changé de définition.

## Critères d’acceptation

- [ ] Une définition invalide est refusée par chaque route d’écriture du catalogue, avec un message qui indique le contrôle en cause.
- [ ] Un contexte enregistré ne contient pas `filterDefinition`, et sa restauration renvoie la définition du catalogue avec l’état de l’usager inchangé.
- [ ] Sur des jeux de test des deux formats, les couches et contextes anciens se restaurent comme avant, et les nouveaux se restaurent avec leur définition et leur état séparés. La fermeture du ticket n’attend ni la migration en production ni le retrait de l’ancienne fusion.

## Relais

L’édition de la définition relève d’[OGC-10G](OGC-10G-piloter-filtres.md), la conversion des données existantes d’[OGC-10H](OGC-10H-migrer-filtres.md). Le retrait de `mergeOgcFilterOptions` et de `layer/utils/filter/` fera l’objet d’un ticket distinct après la migration et sa validation en production. Le pilotage statique relève d’[OGC-10I](OGC-10I-piloter-filtres-contextes-json.md).
