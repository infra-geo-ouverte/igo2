# OGC-09A — Consulter les entités Features sur la carte et dans un tableau

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-04](../phase-02-connecteurs/OGC-04-afficher-features.md) pour le chargement de la couche, sans attendre ses styles publiés · [Vue d’ensemble](../README.md)

## Objectif

Offrir un espace de consultation (workspace) Features en lecture seule et relier les objets du tableau à ceux de la carte, sans réécrire les workspaces existants.

## Travaux

- Raccorder le workspace OGC API au sélecteur, à la mise à jour des espaces de travail et aux types publics concernés. Réutiliser le store et les stratégies de chargement, de sélection et de résolution compatibles avec la nouvelle source. Pour OGC API Features, distinguer la disponibilité du tableau de `exportable` : ne pas reprendre la condition des couches `FeatureDataSource` existantes et ne pas activer l’action commune de téléchargement avant [OGC-11](OGC-11-exporter-features.md). Ne pas changer le comportement des autres sources.
- Déterminer les colonnes d’après les champs configurés, puis un schéma métier exploitable s’il est disponible, puis les objets chargés. Appliquer les intitulés, types et règles de visibilité connus. Utiliser `queryables` pour les champs filtrables, pas comme unique schéma de colonnes.
- Relier la sélection à la carte, au zoom sur sélection et à l’identification des objets déjà chargés, sans requête d’identification distante. Si ce besoin est confirmé plus tard, traiter la lecture bornée d’OGC-04 dans un ticket distinct.
- Afficher les états chargement, vide, inaccessible et partiel. Distinguer le nombre de lignes chargées d’un éventuel total serveur applicable à la requête.

## Critères d’acceptation

- [ ] Carte et tableau restent cohérents après sélection, zoom et changement d’emprise, y compris si le volume est plafonné.
- [ ] Une collection sans `queryables` peut être consultée et les colonnes ne sont pas limitées aux seuls champs filtrables.
- [ ] Une couche OGC API Features configurée avec `exportable: false` ouvre son tableau, lors de sa création comme de la mise à jour des espaces de travail. Aucune action d’édition ni d’export n’est offerte pour ce premier lot. Les workspaces existants et leurs widgets, notamment WMS/WFS, restent inchangés.

## Hors périmètre

Refonte des workspaces, table paginée côté serveur, interrogation distante, widgets CQL2 et export. La consommation des nouveaux points d’intégration dans le portail relève de [OGC-09B](OGC-09B-integrer-tableau-portail.md).
