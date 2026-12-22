# OGC-03B — Cataloguer les couches OGC API dans igo2-api

**Dépôt :** `infra-geo-ouverte/igo2-api` · **Phase :** 1 — Socle commun  
**Dépendances :** [OGC-03](OGC-03-definir-identite-partage.md) pour les types et l’emplacement de l’identifiant de collection · [Vue d’ensemble](../README.md)

## Objectif

Permettre à `igo2-api` de stocker, retrouver, rechercher et servir les options d’une couche OGC API, comme pour WMS et WFS. Sans ce ticket, une couche OGC API ne peut pas être ajoutée au catalogue ni enregistrée dans un contexte de l’API.

## Fonctionnement actuel

Chemins relatifs à `igo2-api/src/`, branche `next` (`16af5b4`).

- **Type de couche.** La colonne `type` de la table `layer` est une énumération PostgreSQL `enum_layer_type` (`layer/layer.model.ts:12`). Elle est construite à partir de `LayerType` (`layer/layer.interface.ts:65`), qui compte 15 valeurs, aucune pour OGC API. Les schémas des routes utilisent la même liste (`Type.Enum(LayerType)`, `layer/layer.schema.ts:29-37` et `:66-70`).
- **Clé de la couche.** L’index unique `uq_layer_type_url_layers` porte sur `type`, `url` et `layers` (`layer/layer.model.ts:27-30`). Ce triplet est aussi la clé utilisée par la synchronisation entre environnements. `layers` est un `varchar(128)`.
- **Nom de couche.** `getParamsLayers` (`layer/utils/layer.utils.ts:108`) et `getBySource` (`layer/layer.service.ts:290`) lisent le nom dans `params.layers` ou `params.LAYERS`. `sanitizeLayerSourceOptions` (`layer/utils/layer.utils.ts:117`) retire ces valeurs avant d’écrire `sourceOptions`. À l’inverse, `convertLayerToOptions` (`:37`) remet `layers` dans `params.layers` et force `optionsFromCapabilities: true`.
- **Création implicite.** Enregistrer un contexte appelle `getLayerOrCreate` (`layer/layer.service.ts:321`, depuis `context/layer/context-layer.service.ts:357`). Si aucune ligne ne correspond, elle en crée une avec le type, l’URL et le nom seulement.
- **Routes** (`layer/layer.route.ts`) :
  - `GET /layers/options` est public. Il reçoit `type`, `layers` et `url`, et renvoie les options de la couche du catalogue. C’est l’« API d’options » du client (`optionsApi` dans la configuration d’`igo2`);
  - `GET /layers/admin/options`, `PATCH /layers/:id`, `DELETE /layers/:id`, `POST /layers/migrate/batch` et `POST /layers/migrate/layer` sont réservés aux administrateurs;
  - `POST /layers` est ouvert aux utilisateurs authentifiés;
  - `GET /layers/search` est une recherche plein texte. Chaque résultat porte `format: row.type` et un identifiant MD5 de `type + url + layers` (`layer/layer.service.ts:492-494` et `:511`).

Constats du 21 décembre 2026, par un essai hors dépôt des fonctions de `next` :

- `SourceOptionsSchema` refuse une source de type `ogcapifeatures`;
- `getParamsLayers` retourne `null` pour une source OGC API dont la collection est hors de `params`. Deux collections du même service auraient alors la même clé (`type`, `url`, `null`), et `getBySource` pourrait retourner la mauvaise ligne;
- le schéma du corps d’un contexte accepte la couche. L’écriture serait donc refusée plus tard, par l’énumération de la base (déduction, non exécutée).

## Travaux

- **Types.** Ajouter à `LayerType` les types retenus par [OGC-03](OGC-03-definir-identite-partage.md) (proposés : `ogcapifeatures`, `ogcapirastertiles`, `ogcapivectortiles`, `ogcapimaps`). Générer la migration de l’énumération avec `npm run migration:generate`, la relire, puis l’appliquer avec `npm run migration:apply`. Documenter le retour arrière : PostgreSQL ne permet pas de retirer simplement une valeur d’énumération.
- **Clé.** Appliquer le choix d’[OGC-03](OGC-03-definir-identite-partage.md) pour l’identifiant de collection :
  - s’il est placé dans `params.layers`, la clé actuelle fonctionne sans changement;
  - s’il est dans une propriété dédiée, adapter de façon symétrique `getParamsLayers`, `getBySource`, `sanitizeLayerSourceOptions` et `convertLayerToOptions`.

  Vérifier que la longueur de 128 caractères suffit pour les identifiants des pilotes. Si la clé doit distinguer d’autres variantes (grille, style), consigner l’écart avec l’index unique.

- **Options servies.** `GET /layers/options` et `GET /layers/admin/options` doivent renvoyer des options conformes au contrat d’[OGC-03](OGC-03-definir-identite-partage.md). Définir le sens d’`optionsFromCapabilities` pour OGC API : redécouvrir par les liens ([OGC-02](OGC-02-decouvrir-services.md)) ou ne pas l’envoyer.
- **Recherche.** Vérifier que `GET /layers/search` retourne les couches OGC API avec un `format` exploitable par le client. Le type client `ILayerDataSource.format` n’accepte aujourd’hui que `'wms' | 'wfs'` (`igo2-lib/packages/geo/src/lib/search/shared/sources/ilayer.interfaces.ts:25`). L’adaptation côté client relève d’[OGC-08A](../phase-03-parcours-igo/OGC-08A-integrer-catalogue-contextes.md).
- **Synchronisation entre environnements.** Vérifier que `POST /layers/migrate/batch` et `POST /layers/migrate/layer` acceptent les nouveaux types et conservent la clé.
- **Tests.** Couvrir création, modification, recherche, options et migration pour chaque nouveau type. Inclure deux collections du même service et une couche WMS de référence.

## Critères d’acceptation

- [ ] Une couche de chaque type OGC API retenu peut être créée, modifiée, recherchée et obtenue par `GET /layers/options`, avec des options que la bibliothèque sait reconstruire.
- [ ] Deux collections du même service donnent deux lignes distinctes, retrouvées chacune par sa clé.
- [ ] La migration s’applique sur une copie de la base de production; sa procédure de retour arrière est documentée.
- [ ] Les couches WMS, WFS et des autres types existants gardent la même clé, les mêmes options et les mêmes résultats de recherche.

## Relais

L’enregistrement et la restauration des couches OGC API dans les contextes de l’API relèvent d’[OGC-08C](../phase-03-parcours-igo/OGC-08C-restaurer-contextes-api.md); la définition des filtres stockée avec la couche, d’[OGC-10F](../phase-03-parcours-igo/OGC-10F-stocker-filtres-api.md). L’application de pilotage devra offrir les nouveaux types; ouvrir le ticket dans son dépôt une fois celui-ci identifié ([OGC-10G](../phase-03-parcours-igo/OGC-10G-piloter-filtres.md)).
