# OGC-10G — Piloter les filtres d’une couche

**Dépôt :** application de pilotage (dépôt à préciser) · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md), [OGC-10F](OGC-10F-stocker-filtres-api.md); [OGC-03B](../phase-01-socle/OGC-03B-cataloguer-couches-api.md) pour les couches OGC API · [Vue d’ensemble](../README.md)

## Objectif

Permettre à l’assembleur de définir, dans l’application de pilotage, les filtres offerts sur une couche du catalogue et leurs valeurs par défaut, pour les deux variantes : OWS pour WMS et WFS, CQL2 pour OGC API. L’assembleur ne saisit pas de XML ni de CQL2 à la main dans le cas courant. Ce ticket couvre le pilotage par l’API. Le pilotage statique, par l’édition des fichiers de contexte JSON, relève d’[OGC-10I](OGC-10I-piloter-filtres-contextes-json.md).

## Contexte

L’application de pilotage n’est pas dans les dépôts consultés (`base-api`, `igo2`, `igo2-api`, `igo2-lib`, `infra`, `sdg`). Son écran actuel de saisie des `ogcFilters` n’a donc pas été analysé. Côté `igo2-api`, les routes d’administration des couches sont :

- `GET /layers/admin/options`, qui retrouve une couche par `type`, `url` et `layers`;
- `PATCH /layers/:id`, `POST /layers`, `POST /layers/migrate/batch` et `POST /layers/migrate/layer` (`igo2-api/src/layer/layer.route.ts`, branche `next`).

## Travaux

- **Analyse de l’existant.** Décrire l’écran actuel des filtres, ses utilisateurs et les configurations qu’il produit. Compléter l’inventaire d’[OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md).
- **Champs proposés.** Proposer les propriétés filtrables et leurs types à partir de la couche :
  - OWS : `sourceFields` de la couche, ou `DescribeFeatureType` du service WFS associé;
  - CQL2 : `queryables` de la collection, ou `propertiesSchema` du tileset pour les tuiles vectorielles ([OGC-10C](OGC-10C-filtrer-tiles.md)).

  Si le service ne déclare pas le filtrage CQL2, l’indiquer et ne pas offrir l’édition.

- **Édition des contrôles.** Créer, ordonner et supprimer les contrôles `choice`, `period` et `conditions`. Saisir les libellés et les infobulles en texte simple.
  - Pour `choice` : présentation, choix multiple, options saisies (libellé, propriété, opérateur, valeur) ou domaine de valeurs (URL DOM, propriété).
  - Pour `period` : choisir une propriété ou, pour WMS seulement, la dimension `TIME`. Configurer le [mode, la précision, les bornes, le pas et la présentation](../phase-01-socle/OGC-10-definir-modele-filtres.md#périodes). Permettre une période sur une propriété en plus de `TIME`.
  - Pour `conditions` : désactivé par défaut, même pour WFS. L’assembleur ajoute explicitement le contrôle et choisit les propriétés et opérateurs permis par la variante. En CQL2, choisir une propriété géométrique active les conditions spatiales, dans la limite des classes de conformité annoncées ([OGC-10A](OGC-10A-filtrer-features-cql2.md)). Les sous-groupes ET/OU sont toujours offerts, sur deux niveaux au plus ([OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md)).
  - Valeurs par défaut et filtre permanent `base`.
- **Identifiants stables.** Générer l’`id` de chaque contrôle et de chaque option à la création, et ne jamais le modifier ensuite. Changer un libellé ne doit pas faire perdre les choix enregistrés dans les contextes. Avertir avant de supprimer un contrôle ou une option : les états qui les utilisent reviendront à la valeur par défaut.
- **Aperçu.** Afficher l’expression et, pour WMS, le paramètre `TIME` éventuel, pour la valeur par défaut et un choix d’exemple. Si possible, tester la requête sur le service et afficher le nombre d’entités ou l’erreur renvoyée.
- **Enregistrement.** Envoyer la définition complète par les routes d’administration ([OGC-10F](OGC-10F-stocker-filtres-api.md)), puisque `PATCH` remplace un tableau en entier. Afficher les erreurs de validation de l’API à côté du contrôle en cause.
- **Ancien format.** Pour une couche encore configurée avec `ogcFilters` ou `timeFilter` WMS, proposer leur conversion conjointe avec le convertisseur partagé d’[OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md), puis l’enregistrement dans le nouveau format.
- **Nouveaux types.** Offrir les types OGC API ajoutés au catalogue par [OGC-03B](../phase-01-socle/OGC-03B-cataloguer-couches-api.md).

## Critères d’acceptation

- [ ] Un assembleur crée, sans saisir d’expression, une définition qui couvre chaque contrôle de l’inventaire, pour une couche WMS ou WFS et pour une collection OGC API Features.
- [ ] La définition enregistrée est acceptée par `igo2-api` et s’affiche dans le panneau d’[OGC-10D](OGC-10D-construire-panneau-filtres.md) avec les valeurs par défaut prévues.
- [ ] Corriger le libellé d’une option ne change pas le choix restauré d’un contexte existant.
- [ ] Une erreur de validation de l’API est affichée à côté du contrôle en cause.

## Questions à régler avant le démarrage

- Dépôt, technologie et responsables de l’application de pilotage.
- Utilisation de l’écran actuel des filtres, et besoins qu’il ne couvre pas.
- L’aperçu de la définition pourrait-il aussi servir aux assembleurs des applications statiques, par exemple pour produire le bloc `filterDefinition` à copier dans un fichier de contexte? Sinon, ils écrivent ce bloc à la main, validé par le JSON Schema ([OGC-10I](OGC-10I-piloter-filtres-contextes-json.md)).
