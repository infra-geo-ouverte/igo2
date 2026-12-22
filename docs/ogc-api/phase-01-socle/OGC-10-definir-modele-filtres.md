# OGC-10 — Définir le modèle des filtres pilotés

**Dépôt :** `infra-geo-ouverte/igo2-lib`, avec revue par `igo2-api`, l’application de pilotage et les responsables des applications statiques · **Phase :** 1 — Socle commun  
**Dépendances :** [OGC-01](../phase-00-cadrage/OGC-01-qualifier-pilotes.md) pour les pilotes; extrait en lecture seule des tables `layer` et `context_layer` de production, et fichiers de contexte des applications statiques, pour l’inventaire · [Vue d’ensemble](../README.md)

## Objectif

Remplacer `ogcFilters` et le `timeFilter` de WMS par un modèle versionné commun aux sources filtrables. Les deux clés restent dans `sourceOptions`, sans nouvelle colonne en base :

- `filterDefinition` décrit les contrôles et leurs valeurs par défaut. L’assembleur la fixe selon l’une des [deux variantes de pilotage](#deux-variantes-de-pilotage) d’IGO2 : dans le catalogue d’`igo2-api`, ou dans le fichier de contexte JSON d’une application statique;
- `filterState` contient les choix de l’usager. Avec l’API, il est enregistré dans `context_layer` et restauré à l’ouverture. Dans une application statique, ces choix restent en mémoire et ne sont pas sauvegardés. Le [lien partagé](OGC-03-definir-identite-partage.md) ne transporte ni la définition ni l’état des filtres.

### Deux variantes de pilotage

| Aspect                           | Pilotage par l’API                                                                                                                                                                                   | Pilotage statique                                                                                                                                                                                                                                                      |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Application**                  | Portail relié à `igo2-api` : contextes servis par l’API (`context.url`) et options de couche par `optionsApi`.                                                                                       | Application sans `igo2-api`, comme `igo2` lui-même. Ses contextes sont des fichiers : `contexts/_contexts.json`, puis `contexts/{uri}.json`, qui peut hériter de `_base.json` (`igo2-lib/packages/context/src/lib/context-manager/shared/context.service.ts:291-345`). |
| **Saisie de la définition**      | Application de pilotage ([OGC-10G](../phase-03-parcours-igo/OGC-10G-piloter-filtres.md)).                                                                                                            | Édition du fichier de contexte JSON ([OGC-10I](../phase-03-parcours-igo/OGC-10I-piloter-filtres-contextes-json.md)).                                                                                                                                                   |
| **Stockage de la définition**    | Table `layer` d’`igo2-api`, appelée ici le catalogue. Servie par `GET /layers/options` et à l’ouverture d’un contexte de l’API ([OGC-10F](../phase-03-parcours-igo/OGC-10F-stocker-filtres-api.md)). | `sourceOptions.filterDefinition` de la couche, dans le fichier déployé avec l’application.                                                                                                                                                                             |
| **Validation**                   | Par `igo2-api`, à chaque écriture du catalogue ([OGC-10F](../phase-03-parcours-igo/OGC-10F-stocker-filtres-api.md)).                                                                                 | Avec le JSON Schema avant le déploiement ([OGC-10I](../phase-03-parcours-igo/OGC-10I-piloter-filtres-contextes-json.md)), puis par la bibliothèque au chargement ([OGC-10D](../phase-03-parcours-igo/OGC-10D-construire-panneau-filtres.md)).                          |
| **Choix de l’usager**            | `filterState` dans `context_layer`, restauré à l’ouverture du contexte.                                                                                                                              | En mémoire pour la session, sans sauvegarde.                                                                                                                                                                                                                           |
| **Migration de l’ancien format** | Script d’`igo2-api` ([OGC-10H](../phase-03-parcours-igo/OGC-10H-migrer-filtres.md)).                                                                                                                 | Commande de conversion des fichiers ([OGC-10I](../phase-03-parcours-igo/OGC-10I-piloter-filtres-contextes-json.md)).                                                                                                                                                   |

Le contrat est le même dans les deux variantes : mêmes clés, même JSON Schema, même fonction de résolution. Le panneau ne dépend pas de l’origine de la définition.

Le catalogue n’est pas le service OGC API. C’est l’ensemble des couches enregistrées dans `igo2-api`, identifiées par `type`, `url` et `layers`, et servies par `GET /layers/options` ([OGC-03B](OGC-03B-cataloguer-couches-api.md)). Le service OGC API fournit seulement les champs filtrables et ses capacités (`queryables`, classes de conformité CQL2, découvertes par [OGC-02](OGC-02-decouvrir-services.md)), jamais une définition de filtres.

Le mode de pilotage est choisi pour l’application : soit par l’API, soit par les fichiers JSON. Il n’y a pas de mode hybride.

Le modèle a deux variantes d’expressions : **OWS** pour WMS et WFS, qui garde le langage envoyé aujourd’hui, et **CQL2** pour OGC API. Le panneau de filtres ([OGC-10D](../phase-03-parcours-igo/OGC-10D-construire-panneau-filtres.md)), le stockage dans l’API ([OGC-10F](../phase-03-parcours-igo/OGC-10F-stocker-filtres-api.md)), le pilotage par l’API ([OGC-10G](../phase-03-parcours-igo/OGC-10G-piloter-filtres.md)), le pilotage statique ([OGC-10I](../phase-03-parcours-igo/OGC-10I-piloter-filtres-contextes-json.md)) et la migration ([OGC-10H](../phase-03-parcours-igo/OGC-10H-migrer-filtres.md)) reposent sur ce contrat.

## Pourquoi refaire le modèle

Branche `next` d’`igo2-lib` (`9bdc6af58`, fichiers cités identiques à `ae6f1ec54`) et d’`igo2-api` (`16af5b4`).

- **Définition et état sont mélangés.** Le même objet `ogcFilters` sert de configuration du catalogue et d’état sauvegardé. L’attribut `enabled` d’un sélecteur est à la fois la valeur par défaut et le choix de l’usager (`igo2-lib/packages/geo/src/lib/filter/shared/ogc-filter.interface.ts:44-138`).
- **Le contexte copie une partie de la définition.** `getSaveableOgcParams` (`igo2-lib/packages/geo/src/lib/datasource/shared/datasources/wms-wfs.utils.ts:313-338`) enregistre les `groups` tels qu’ils sont en mémoire. Or `computeIgoSelector` (`filter/shared/ogc-filter.ts:689`) y a copié les bundles, avec les filtres de chaque sélecteur. Si la couche du catalogue n’a pas d’`ogcFilters` mais a des `sourceFields`, la copie du contexte devient la définition à la restauration (`igo2-api/src/context/layer/context-layer.utils.ts:51-60`).
- **Les choix sont retrouvés par libellé.** À la restauration, `igo2-api` rapproche les groupes par `name`, les bundles par `id` et les sélecteurs par `title` (`context-layer.utils.ts:150-218`). Corriger un libellé dans le pilotage fait donc perdre le choix de l’usager.
- **Un filtre effacé revient.** Une clé absente du contexte reprend la valeur du catalogue, côté API comme côté client (fusion profonde, `context-layer.utils.ts:62`). Constat du 21 décembre 2026, par un essai hors dépôt des fonctions de `next` : un filtre retiré du contexte est restauré avec la valeur du catalogue.
- **Le même modèle existe deux fois.** `igo2-api/src/layer/utils/filter/layer-filter.interface.ts` et `igo2-lib/…/ogc-filter.interface.ts` divergent. Par exemple, `LogicalArrayOptions.filters` accepte un objet côté API, alors que `IgoLogicalArrayOptions.filters` n’accepte qu’un tableau côté client (`ogc-filter.interface.ts:148-151`).
- **Défauts observés dans la fusion de l’API.** `searchFilter` (`igo2-api/src/layer/utils/filter/layer-filter.utils.ts:39`) retourne le nœud logique parent au lieu de la condition cherchée lorsqu’elle est imbriquée. Lorsque `filters` n’est pas un tableau, cas permis par le type de l’API, la fonction s’appelle sans fin et lève `RangeError: Maximum call stack size exceeded`. Constat du 21 décembre 2026, par un essai hors dépôt. Les valeurs par défaut d’un filtre `During` imbriqué ne seraient donc pas appliquées (déduction, non exécutée).
- **Aucune validation ni aucun test de la fusion.** Les schémas de l’API acceptent toute propriété (`additionalProperties: true`, `igo2-api/src/layer/layer.schema.ts:29-37`). La fusion des filtres compte environ 190 lignes (`context-layer.utils.ts:68-256`) et n’a aucun test unitaire. Côté client, le module `filter` compte environ 7 800 lignes TypeScript et 2 000 lignes HTML.

## Modèle proposé

La structure interne des contrôles reste à valider avec les équipes de la bibliothèque, de l’API et du pilotage. Les libellés et les infobulles sont du texte simple, sans déclinaison par langue. Les messages de l’application restent traduits en français et en anglais.

### Définition de la couche

Exemple de `sourceOptions.filterDefinition` pour une couche WFS, variante OWS :

```json
{
  "version": 1,
  "base": { "operator": "PropertyIsEqualTo", "propertyName": "actif", "expression": "1" },
  "controls": [
    {
      "id": "classe",
      "type": "choice",
      "title": "Classe de route",
      "display": "checkboxes",
      "multiple": true,
      "options": [
        { "id": "autoroute", "title": "Autoroutes", "expression": { "operator": "PropertyIsEqualTo", "propertyName": "classe", "expression": "1" } },
        { "id": "nationale", "title": "Nationales", "expression": { "operator": "PropertyIsEqualTo", "propertyName": "classe", "expression": "2" } }
      ],
      "default": ["autoroute"]
    },
    {
      "id": "municipalite",
      "type": "choice",
      "title": "Municipalité",
      "display": "autocomplete",
      "multiple": true,
      "domain": { "url": "https://exemple.qc.ca/dom/municipalites", "property": "code_mun", "operator": "PropertyIsEqualTo" }
    },
    { "id": "periode", "type": "period", "title": "Date des travaux", "property": "date_travaux", "mode": "range", "min": "2020-01-01", "step": "P1D" },
    { "id": "avance", "type": "conditions", "title": "Filtre avancé", "properties": ["nom", "classe"] }
  ]
}
```

La même couche publiée en OGC API Features utiliserait la variante CQL2. Seules les expressions changent, par exemple `{ "op": "=", "args": [{ "property": "classe" }, 1] }`.

| Élément      | Rôle                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`    | Version du contrat, pour faire évoluer le format sans ambiguïté.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `base`       | Filtre permanent, facultatif, que l’usager ne voit pas et ne peut pas retirer.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `controls`   | Filtres offerts, chacun avec un `id` stable unique dans la couche. Les expressions se combinent par ET. La dimension WMS `TIME` est traitée séparément.                                                                                                                                                                                                                                                                                                                           |
| `choice`     | Remplace les cinq types de sélecteurs actuels et leurs bundles. `display` choisit la présentation (`buttons`, `checkboxes`, `radios`, `select`, `autocomplete`); `multiple` permet plusieurs choix, combinés par OU sauf `"combine": "and"`. Les options sont listées (`options`, avec `color` et `tooltip` facultatifs) ou chargées d’un domaine de valeurs (`domain`, comme `domSelectors` aujourd’hui), jamais les deux. L’expression d’une option peut être un arbre logique. |
| `period`     | Sélection temporelle sur une propriété ou sur la dimension `TIME` de WMS. Voir [Périodes](#périodes).                                                                                                                                                                                                                                                                                                                                                                             |
| `conditions` | Conditions libres de l’usager (champ, opérateur, valeur), limitées aux propriétés et opérateurs permis. Elles se regroupent par ET/OU sur deux niveaux au plus : le groupe racine et des sous-groupes, sans sous-groupe dans un sous-groupe. Les conditions spatiales n’existent que dans la variante CQL2 ([OGC-10A](../phase-03-parcours-igo/OGC-10A-filtrer-features-cql2.md)). Remplace le mode `editable` et les filtres avancés.                                            |
| `default`    | Valeur appliquée quand l’usager n’a rien choisi. Sans `default`, le contrôle ne filtre pas.                                                                                                                                                                                                                                                                                                                                                                                       |

Les **conditions libres sont désactivées par défaut**, y compris pour WFS. Seule la présence d’un contrôle `conditions` les active. Ni les champs disponibles ni l’absence de sélecteurs ne suffisent. À la migration, convertir `editable: true` en contrôle explicite et signaler les couches WFS qui dépendaient de l’activation implicite.

Les groupes actuels (`SelectorGroup`) ne sont pas repris : aucune section des extraits de production n’en a plus d’un ([inventaire](#inventaire-de-production)). Les options d’affichage secondaires (`vertical`, `width`, `order`, `selectorType`) ne sont pas reprises non plus; l’ordre des contrôles est celui du tableau `controls`. Seuls `color` et `tooltip`, réellement utilisés, restent sur les options d’un `choice`.

### Périodes

Un même contrôle `period` sert aux deux usages. Sa cible est **soit** une `property` (par exemple `During` en OWS), **soit** `"parameter": "TIME"` (WMS uniquement, au plus un par couche). Les 31 couches qui combinent `During` et `timeFilter` gardent deux contrôles avec des identifiants distincts. Effacer l’un ne modifie pas l’autre.

Exemple de contrôle WMS pour une date unique, avec un curseur qui avance d’un jour à la fois :

```json
{
  "id": "date-image",
  "type": "period",
  "title": "Date de l’image",
  "parameter": "TIME",
  "mode": "instant",
  "display": "slider",
  "step": "P1D",
  "default": "today"
}
```

Pour éviter de maintenir deux calendriers, séparer ce que l’usager choisit de la manière de le présenter. Correspondance proposée pour le convertisseur :

| Réglage                 | Sens et migration                                                                                                                                                                                                                                                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mode`                  | `instant` pour une valeur WMS unique, `range` pour deux bornes libres, `fixed` pour une période dont la fin est calculée à partir du début et du pas. `During` avec `restrictToStep: true` donne `fixed`, sinon `range`. Pour WMS, `range: true` donne `range` sauf si `style: "slider"` est explicite; sinon utiliser `instant`. |
| `step`                  | Pas temporel, obligatoire en mode `fixed`. Reprendre le pas effectif (`stepDate` avant `During.step`) et accepter à la conversion les durées ISO 8601 et les pas WMS en millisecondes. Ne pas confondre un pas fixe avec une année civile.                                                                                        |
| `precision`             | `year` si `calendarModeYear: true`, sinon conserver la précision déduite du pas pour `During` ou celle de `timeFilter.type` pour WMS. Le choix d’une année ne force pas une durée fixe.                                                                                                                                           |
| `display`               | Calendrier ou curseur (`calendar`, `slider`). Le curseur WMS explicite sélectionne un instant, même avec `range: true` (4 couches). Conserver `timeInterval` comme cadence de lecture du curseur, distincte du pas temporel.                                                                                                      |
| `min`, `max`, `default` | Distinguer les limites autorisées de la sélection initiale. Conserver les bornes relatives comme `today` et les résoudre à l’utilisation, pas à la migration.                                                                                                                                                                     |

Exemple de migration : dans `igo2-lib/projects/demo/src/app/geo/ogc-filter/ogc-filter.component.ts:458-471`, `restrictToStep: true` avec `stepDate: "P1M"` devient `mode: "fixed"` avec `step: "P1M"`. Reprendre `minDate` et `maxDate` comme limites et `begin` comme début initial. Comparer les bornes émises avant et après conversion, notamment en fin de mois, en année bissextile et au changement d’heure.

Références dans `igo2-lib/packages/geo/src/lib/filter/` : `ogc-filter-time/ogc-filter-time.component.ts:93-100`, `:204-211` et `:231-245`; `time-filter-form/time-filter-form.component.ts:118-164`.

### État, dans le contexte

`filterState` ne contient que des identifiants et des valeurs, jamais de libellé, d’expression ni de copie de la définition. Seul le mode API le sauvegarde, dans `context_layer.sourceOptions`. En mode statique, il est utilisé uniquement en mémoire :

```json
{
  "version": 1,
  "values": {
    "classe": ["autoroute", "nationale"],
    "municipalite": null,
    "periode": { "begin": "2024-01-01", "end": "2024-12-31" },
    "avance": {
      "combine": "and",
      "rules": [
        { "property": "nom", "operator": "like", "value": "Saint%" },
        {
          "combine": "or",
          "rules": [
            { "property": "classe", "operator": "=", "value": "1" },
            { "property": "classe", "operator": "=", "value": "2" }
          ]
        }
      ]
    }
  }
}
```

Pour `conditions`, la valeur est un groupe racine (`combine` : `and` ou `or`) qui contient des conditions et des sous-groupes; un sous-groupe ne contient que des conditions. Seules les conditions complètes sont enregistrées. Les opérateurs sont des noms neutres du contrat, traduits par chaque variante. Dans la variante CQL2, la valeur d’une condition spatiale est une géométrie GeoJSON (`Polygon`) ou une emprise (`bbox`, quatre nombres), toujours en longitude et latitude WGS 84 (CRS84), quelle que soit la projection de la carte. Une condition temporelle enregistre un instant ou deux bornes ISO 8601, comme `period`.

Pour `period`, enregistrer une valeur unique en mode `instant`, les deux bornes en mode `range` et seulement le début en mode `fixed`. Par exemple, un choix pour le contrôle WMS ci-dessus donne `"date-image": "2026-01-15"` dans `values`. Comme pour les autres contrôles, `null` indique un retrait explicite.

### Deux variantes d’expressions

La variante découle du type de source. Elle n’est pas saisie, ce qui évite une incohérence entre les deux.

| Variante | Sources                                             | Expression dans la définition                                        | Champs proposés                                                                           | Utilisation                                                                                                                                                                                                                                                                                                                       |
| -------- | --------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **OWS**  | `wms`, `wfs`                                        | Objets de filtre IGO actuels (`IgoOgcFilterObject`), même sens       | `sourceFields`                                                                            | `OgcFilterWriter` les écrit en OGC Filter Encoding 1.1, envoyé dans `FILTER` (WMS) et `filter` (WFS), comme aujourd’hui ([OGC-10E](../phase-03-parcours-igo/OGC-10E-refaire-filtres-ows.md)).                                                                                                                                     |
| **CQL2** | Types OGC API Features, Maps et tuiles vectorielles | CQL2 JSON, limité aux classes de conformité annoncées par le service | `queryables` de la collection; `propertiesSchema` du tileset pour les tuiles vectorielles | `filter` et `filter-lang` pour Features et pour Maps si le service le déclare ([OGC-10A](../phase-03-parcours-igo/OGC-10A-filtrer-features-cql2.md), [OGC-10B](../phase-03-parcours-igo/OGC-10B-filtrer-maps.md)); évaluation locale pour les tuiles vectorielles ([OGC-10C](../phase-03-parcours-igo/OGC-10C-filtrer-tiles.md)). |

Le langage de la variante OWS est l’**OGC Filter Encoding 1.1**, en XML. `OgcFilterWriter` l’écrit avec le format WFS d’OpenLayers sans préciser de version, donc en 1.1.0, même lorsque la couche WFS est en 2.0.0 (`filter/shared/ogc-filter.ts:118-185`, appel à la ligne 179). Constat du 21 décembre 2026, par un essai hors dépôt avec OpenLayers 10.10.0 : le filtre produit est `<Filter xmlns="http://www.opengis.net/ogc"><PropertyIsEqualTo><PropertyName>…`, propre à la version 1.1; la version 2.0 utiliserait l’espace de noms `http://www.opengis.net/fes/2.0` et `ValueReference`. C’est aussi un langage que MapServer accepte en WMS et WFS, contrairement à CQL ([OGC-10A](../phase-03-parcours-igo/OGC-10A-filtrer-features-cql2.md#cql2-sur-wms-et-wfs)). Aucune expression n’est traduite d’une variante à l’autre à l’exécution.

### Règles de résolution

Une fonction pure calcule le filtre effectif à partir de la définition, de l’état et des champs disponibles. Pour les dates relatives, elle reçoit aussi la date de référence. Elle retourne l’expression, la valeur temporelle WMS éventuelle, les valeurs retenues et les messages à afficher.

- **Clé absente de l’état :** la valeur par défaut du contrôle s’applique.
- **Valeur `null` :** l’usager a retiré ce filtre. Le contrôle ne filtre pas, même s’il a une valeur par défaut. Cette règle corrige le cas du filtre effacé qui revient.
- **Valeur invalide ou option inconnue** (option retirée, domaine modifié, propriété absente des champs) : la valeur par défaut s’applique, avec un message FR/EN.
- **Condition libre invalide** (propriété ou opérateur non permis, opérateur non offert par le service, géométrie invalide, profondeur supérieure à deux niveaux) : tout le contrôle `conditions` revient à sa valeur par défaut, avec un message qui désigne la condition. Retirer une seule condition changerait le sens d’un groupe OU ou ET. Un groupe vide est ignoré.
- **Clé orpheline** (contrôle retiré de la définition) : elle est ignorée, avec un message, et n’est pas réécrite au prochain enregistrement.
- **Expression :** `base` ET chaque contrôle actif portant sur des propriétés. Les groupes de `conditions` gardent leur structure et leurs parenthèses dans l’expression produite. Sans `base` ni contrôle de ce type actif, aucune expression n’est envoyée.
- **Dimension WMS :** envoyer l’instant ou l’intervalle dans `TIME`, indépendamment de `FILTER`. Ne pas l’ajouter au XML ni le transmettre au WFS lié. Un retrait explicite supprime `TIME`.
- **Définition invalide** (non conforme au JSON Schema) : elle n’est pas appliquée, `base` compris, et aucun panneau n’est offert. Un message FR/EN indique la couche et le contrôle en cause. Avec l’API, ce cas ne survient pas, puisque `igo2-api` valide chaque écriture. Dans une application statique, la validation avant déploiement l’évite ([OGC-10I](../phase-03-parcours-igo/OGC-10I-piloter-filtres-contextes-json.md)).
- **La définition n’est jamais fusionnée.** Elle vient du catalogue en mode API ou du fichier de contexte en mode statique. Dans ce dernier mode, une couche qui redéfinit une couche de `_base.json` de même `id` la remplace en entier.

La fonction est écrite une seule fois. Le panneau, le chargement des données, l’export de données, les couches liées WMS et WFS, l’association Maps → Features et le filtre local des tuiles l’appellent tous. `igo2-api` valide le schéma, mais ne recalcule ni ne fusionne les filtres.

## Inventaire de production

Extraits du 22 décembre 2026 : `ogcFilters`, `sourceFields` et `timeFilter` de 265 lignes de `layer` (199 avec `ogcFilters`); export complet fourni des lignes de `context_layer` avec `ogcFilters` ou `timeFilter`, accompagné de `layer_id` (3 482 lignes, dont 3 455 avec `ogcFilters`). Ce dernier remplace l’extrait initial de 1 000 lignes, qu’il contient en entier.

**Rapprochement par `context_layer.layer_id = layer.id`.** La ligne qui référence la couche `4658`, absente de l’extrait `layer`, est exclue du rapprochement. Les 3 454 lignes retenues avec `ogcFilters` correspondent toutes à 152 couches qui ont déjà un `ogcFilters` au catalogue. Aucune ne correspond aux 30 couches de l’extrait qui ont des `sourceFields` mais pas d’`ogcFilters`. Aucun recours à la définition du contexte n’a donc été observé dans le périmètre retenu.

### Catalogue (`layer`)

| Élément actuel                         | Usage                                                                                                                                                                                                                | Décision                                                                                                                                                                   |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `groups` (`SelectorGroup`)             | 215 sections, **toujours un seul groupe**. `name` et `title` sont des valeurs génériques (`"1"`, `"Group 1 Title"`). 16 groupes pointent vers des bundles absents, dont 13 sections sans bundle.                     | Abandon. Les sections sans bundle sont ignorées à la migration.                                                                                                            |
| Types de sélecteurs                    | `pushButtons` 171 couches, `autocomplete` 26, `select` 9, `radioButtons` 7, `checkboxes` 2. Jusqu’à quatre types sur une même couche.                                                                                | `choice` + `display`.                                                                                                                                                      |
| Bundles par section                    | 1 à 4 (279 bundles).                                                                                                                                                                                                 | Un `choice` par bundle.                                                                                                                                                    |
| `logical` entre sélecteurs             | `Or` 278, `And` 1 (couche 4667, « Disponibilité »).                                                                                                                                                                  | `"combine": "and"` sur le `choice`.                                                                                                                                        |
| `multiple`                             | `true` sur 37 bundles.                                                                                                                                                                                               | `multiple`.                                                                                                                                                                |
| `unfiltered`                           | `true` sur les 29 bundles `autocomplete`, `false` ailleurs.                                                                                                                                                          | Abandon : un `choice` sans `default` ne filtre pas.                                                                                                                        |
| `domSelectors`                         | 29 bundles, tous `autocomplete`, jamais avec des sélecteurs listés.                                                                                                                                                  | `domain`, exclusif d’`options`.                                                                                                                                            |
| `enabled` d’un sélecteur               | `true` sur un seul sélecteur (couche 4531); `false` ou absent ailleurs.                                                                                                                                              | `default`.                                                                                                                                                                 |
| Expression d’un sélecteur              | 1 337 sélecteurs : condition simple, ou arbre logique pour 49 (`And` 34, `Or` 15).                                                                                                                                   | L’expression d’une option accepte un arbre logique.                                                                                                                        |
| `color`, `tooltip`                     | `color` sur 709 sélecteurs (114 valeurs distinctes), `tooltip` sur 36.                                                                                                                                               | Conservés sur l’option.                                                                                                                                                    |
| `vertical`, `width`, `order`, `type`   | `vertical` toujours `false` (149); `width` toujours `80`, seulement en `autocomplete` (29); `order` de section sur 15 couches; `type: "list"` une fois.                                                              | Abandon. L’ordre des contrôles est celui du tableau.                                                                                                                       |
| `filters` hors sélecteurs, `During`    | 70 couches, un seul `During` chacune, jamais dans un sélecteur. 49 ont `end: "today"`. Sur les 9 couches qui précisent les deux options, `restrictToStep` est toujours faux et `calendarModeYear` est vrai une fois. | `period` sur une propriété, avec `mode` et `precision`.                                                                                                                    |
| `filters` hors sélecteurs, autre       | 2 couches : `annee >= 2009`.                                                                                                                                                                                         | `base`.                                                                                                                                                                    |
| Opérateurs                             | `PropertyIsEqualTo` 1 335, `PropertyIsNotEqualTo` 115, `During` 70, `PropertyIsLessThan` 24, `PropertyIsGreaterThanOrEqualTo` 19, `PropertyIsGreaterThan` 8, `PropertyIsLike` 4.                                     | Variante OWS limitée à ces opérateurs et aux opérateurs logiques `And`, `Or`.                                                                                              |
| Filtres spatiaux                       | Aucun (`igoSpatialSelector`, `igoSNRC`, `wkt_geometry`, `Intersects`, `Within`, `Contains`, `Bbox`).                                                                                                                 | Abandon des sélecteurs spatiaux OWS. Les conditions spatiales sont introduites seulement pour CQL2 ([OGC-10A](../phase-03-parcours-igo/OGC-10A-filtrer-features-cql2.md)). |
| `editable`                             | `true` sur 31 couches, dont 14 avec des sélecteurs.                                                                                                                                                                  | `conditions`.                                                                                                                                                              |
| `allowedOperatorsType`                 | `*` 121, `all` 33, `basic` 28, `Basic` 13, `All` 3, absent 1.                                                                                                                                                        | Opérateurs permis de `conditions`, casse normalisée à la migration.                                                                                                        |
| `sourceFields[].excludeFromOgcFilters` | Renseigné sur 261 des 726 champs déclarés (`true` 140).                                                                                                                                                              | `conditions.properties`.                                                                                                                                                   |
| `timeFilter`                           | 67 couches, dont 31 ont aussi un `During`.                                                                                                                                                                           | `period` sur la dimension WMS `TIME`, distinct de `During`.                                                                                                                |

### Contexte (`context_layer`)

- **Copie de la définition.** Sur 3 635 sections de sélecteurs, 3 399 stockent leurs sélecteurs dans `groups[].computedSelectors` sans conserver les `bundles` au niveau de la section.
- **État réel.** Les choix sont enregistrés via `enabled` dans les sélecteurs et via `interfaceOgcFilters` pour les conditions. `interfaceOgcFilters` est présent sur 698 lignes, dont 166 avec un tableau vide; il contient 534 conditions `During` et 11 `PropertyIsEqualTo`. `advancedOgcFilters` vaut `true` sur 65 lignes.
- **Filtres spatiaux.** 50 occurrences d’`igoSpatialSelector`, toutes `fixedExtent` sans géométrie ni emprise renseignée. Aucun filtre spatial effectif n’a été observé.
- **Groupes.** Exactement un groupe dans chacune des 3 635 sections, comme au catalogue.
- **`timeFilter`.** 37 lignes, dont 10 avec `ogcFilters` : 18 avec une valeur choisie (`value`, `enabled`), 10 avec des bornes (`min`, `max`) seules et 9 avec des bornes et des paramètres de définition.
- **Rapprochement temporel.** Sur ces 37 lignes, 9 correspondent à une couche avec `timeFilter`, 10 à une couche sans `timeFilter` et 18 à une couche absente de l’extrait. La [simulation de migration](../phase-03-parcours-igo/OGC-10H-migrer-filtres.md) doit vérifier ces cas sur le catalogue complet, sans assimiler automatiquement `min` et `max` à une sélection.

### Contextes JSON (pilotage statique)

Les extraits ci-dessus ne couvrent que le pilotage par l’API. Dans `igo2`, six fichiers de `public/contexts/` définissent des filtres. Ce sont des démonstrations, non des données de production :

- `ogcFilters` : `ogcFilters.json` (5 couches WMS et WFS), `testExport.json` (3 WFS), `workspace.json` (2), `layerSync.json` (1) et `variousFormats.json` (1);
- `timeFilter` WMS : `timeFilter.json` (2) et `layerSync.json` (1).

`layerSync.json` synchronise aussi deux couches avec `linkedLayers.links[].properties`, dont les valeurs `ogcFilters` et `timeFilter` désignent les filtres (`igo2-lib/packages/geo/src/lib/layer/shared/layers/linked/linked-layer.interface.ts:28-38`). Aucune de ces couches n’a `optionsFromApi`.

Les applications statiques de production sont connues. Leurs responsables peuvent adapter les fichiers de contexte lorsqu’ils mettent à jour leur application vers une version IGO2 compatible.

## Travaux

1. **Inventaire.** Fait pour le pilotage par l’API ([Inventaire de production](#inventaire-de-production)). Le compléter pour le pilotage statique :
   - vérifier les éléments d’`ogcFilters` et de `timeFilter` WMS utilisés par les applications statiques de production déjà connues;
   - ajouter aux cas de migration les six contextes JSON d’`igo2` ([Contextes JSON](#contextes-json-pilotage-statique)) et les démos `ogc-filter` et `time-filter` d’`igo2-lib`.

   Le résultat fixe les contrôles à prendre en charge et sert à [OGC-10H](../phase-03-parcours-igo/OGC-10H-migrer-filtres.md) et à [OGC-10I](../phase-03-parcours-igo/OGC-10I-piloter-filtres-contextes-json.md).

2. **Distribution du contrat.** Trancher le [mode de distribution](#distribution-du-contrat) avant de développer les consommateurs. Vérifier qu’un projet Node sans Angular ni OpenLayers peut importer les schémas, types, fonctions et outils.
3. **Contrat.** Publier un JSON Schema versionné pour la définition et pour l’état, avec des exemples dans les deux variantes et les types TypeScript correspondants. Le schéma doit pouvoir valider un fichier de contexte sans application, pour le pilotage statique.
4. **Correspondance avec l’ancien modèle.** Compléter la correspondance de chaque élément d’`ogcFilters` et de `timeFilter` WMS vers le nouveau modèle, ou préciser la raison de son abandon. Y inclure les valeurs `ogcFilters` et `timeFilter` de `linkedLayers.links[].properties`. Elle guide le convertisseur partagé et la lecture de l’ancien format pendant la transition ([OGC-10E](../phase-03-parcours-igo/OGC-10E-refaire-filtres-ows.md)).
5. **Résolution et conversion.** Implémenter et tester la fonction de résolution ainsi que le convertisseur pur de l’ancien format vers le nouveau contrat. Le convertisseur produit des identifiants déterministes et peut être importé sous Node sans dépendre d’`igo2-api`, d’Angular ou d’OpenLayers. Il est utilisé par [OGC-10E](../phase-03-parcours-igo/OGC-10E-refaire-filtres-ows.md), [OGC-10H](../phase-03-parcours-igo/OGC-10H-migrer-filtres.md) et [OGC-10I](../phase-03-parcours-igo/OGC-10I-piloter-filtres-contextes-json.md).
6. **Revue.** Faire relire le contrat par les responsables d’`igo2-api` ([OGC-10F](../phase-03-parcours-igo/OGC-10F-stocker-filtres-api.md)), de l’application de pilotage ([OGC-10G](../phase-03-parcours-igo/OGC-10G-piloter-filtres.md)), du panneau ([OGC-10D](../phase-03-parcours-igo/OGC-10D-construire-panneau-filtres.md)) et des applications statiques ([OGC-10I](../phase-03-parcours-igo/OGC-10I-piloter-filtres-contextes-json.md)).

## Critères d’acceptation

- [ ] Le JSON Schema de la définition et de l’état est publié et versionné. Il est accompagné d’exemples valides dans les deux variantes, vérifiés par des tests.
- [ ] L’inventaire est consigné pour les deux variantes de pilotage. Chaque élément utilisé en production, au catalogue comme dans les fichiers des applications statiques, a une correspondance dans le nouveau modèle, ou son abandon est accepté explicitement.
- [ ] Les tests de la résolution couvrent la clé absente, `null`, la valeur invalide, l’option inconnue, la clé orpheline, la définition invalide, `base` combiné aux contrôles, ainsi que les deux variantes.
- [ ] Le convertisseur partagé est déterministe, testé sur l’inventaire et exécutable sous Node sans `igo2-api`, Angular ni OpenLayers.
- [ ] Corriger le libellé d’une option dans la définition ne change pas le choix restauré de l’usager.
- [ ] L’état ne contient ni libellé, ni expression, ni copie de la définition.
- [ ] Sans `conditions`, aucune condition libre n’est offerte, même pour WFS.
- [ ] Les tests couvrent les sous-groupes ET/OU, le refus d’un troisième niveau, une condition invalide dans un groupe et le retour à la valeur par défaut, ainsi que le refus d’une condition spatiale dans la variante OWS.
- [ ] Les tests couvrent les trois modes de `period`, la précision annuelle, `today` et la coexistence de `FILTER` et `TIME`, y compris le retrait indépendant de chaque filtre.
- [ ] Les responsables de la bibliothèque, de l’API, du pilotage et des applications statiques ont relu le contrat.

## Distribution du contrat

Le choix du paquet est un prérequis à trancher avant l’implémentation d’OGC-03B et des consommateurs de filtres. Les schémas, types, fonctions de résolution et convertisseur doivent être utilisables par `igo2-api` sous Node, le pilotage, la bibliothèque et les commandes de validation et de conversion des applications statiques, sans dépendre d’Angular, d’OpenLayers ni du navigateur.

- **Point d’entrée secondaire de `@igo2/geo`** : `@igo2/geo/filter` pour les filtres seuls ou `@igo2/geo/core` pour plusieurs contrats géographiques. Le paquet a déjà un point d’entrée `@igo2/geo/offline`, mais ses dépendances homologues incluent Angular et OpenLayers (`igo2-lib/packages/geo/package.json`).
- **Paquet autonome `@igo2/shared`** : isoler les contrats partagés entre applications des dépendances de la bibliothèque cartographique.

Pour trancher, installer le paquet publié à titre d’essai dans un projet Node sans Angular ni OpenLayers. Vérifier les dépendances installées, l’import des schémas et l’exécution du convertisseur et de la résolution avec les mêmes exemples que dans le client. Si le point d’entrée impose les dépendances de `geo` à l’API, privilégier `@igo2/shared`.

## Transition

À la première publication de la bibliothèque qui prend en charge le nouveau modèle, marquer `ogcFilters` et le `timeFilter` WMS `@deprecated` et publier le guide de migration. Lire les anciens formats avec le convertisseur partagé pendant au moins un an à compter de cette publication; les écritures de configuration utilisent le nouveau format. Retirer la lecture de compatibilité dans une version majeure, annoncée dans le guide ([OGC-10E](../phase-03-parcours-igo/OGC-10E-refaire-filtres-ows.md)). Le retrait de l’ancienne fusion côté API dépend de la migration des données ([OGC-10H](../phase-03-parcours-igo/OGC-10H-migrer-filtres.md)). Les responsables des applications statiques convertissent leurs fichiers de contexte avant d’adopter la version majeure qui retire l’ancien format, selon leur calendrier de mise à jour ([OGC-10I](../phase-03-parcours-igo/OGC-10I-piloter-filtres-contextes-json.md), [OGC-12](../phase-04-mise-en-service/OGC-12-valider-coexistence.md)).
