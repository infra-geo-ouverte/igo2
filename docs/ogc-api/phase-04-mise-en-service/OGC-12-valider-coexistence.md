# OGC-12 — Valider la coexistence OWS et OGC API avant mise en service

**Dépôt :** `infra-geo-ouverte/igo2`, avec `igo2-api` pour la migration des filtres · **Phase :** 4 — Mise en service  
**Dépendances :** [OGC-08B](../phase-03-parcours-igo/OGC-08B-activer-parcours-portail.md) pour chaque mode livré et [OGC-08C](../phase-03-parcours-igo/OGC-08C-restaurer-contextes-api.md) en mode API; [OGC-09B](../phase-03-parcours-igo/OGC-09B-integrer-tableau-portail.md), [OGC-10A](../phase-03-parcours-igo/OGC-10A-filtrer-features-cql2.md) et [OGC-11](../phase-03-parcours-igo/OGC-11-exporter-features.md) pour les fonctions Features annoncées; [OGC-07A](../phase-02-connecteurs/OGC-07A-afficher-maps.md), [OGC-07B](../phase-02-connecteurs/OGC-07B-interroger-maps.md) et [OGC-10B](../phase-03-parcours-igo/OGC-10B-filtrer-maps.md) pour Maps; [OGC-10C](../phase-03-parcours-igo/OGC-10C-filtrer-tiles.md) pour le filtre d’affichage des tuiles vectorielles; [OGC-10E](../phase-03-parcours-igo/OGC-10E-refaire-filtres-ows.md) pour les filtres OWS, [OGC-10F](../phase-03-parcours-igo/OGC-10F-stocker-filtres-api.md) et le script d’[OGC-10H](../phase-03-parcours-igo/OGC-10H-migrer-filtres.md) testé sur une copie pour la bascule API, [OGC-10I](../phase-03-parcours-igo/OGC-10I-piloter-filtres-contextes-json.md) pour la conversion statique · [Vue d’ensemble](../README.md)

## Objectif

Autoriser la mise en service sur la base de scénarios reproductibles, en démontrant que les nouveaux modes coexistent avec les parcours en production.

## Travaux

- Automatiser les scénarios stables avec des réponses de test contrôlées; rejouer les parcours retenus sur les services pilotes dans le navigateur. Consigner les versions du portail, de la bibliothèque, de l’API en mode API et des services.
- Comparer les contextes WMS/WFS de référence avant et après intégration : chargement, filtres, identification, légende, tableau, export et réouverture selon ce qu’ils supportaient déjà. Les couches WMS et WFS utilisent le panneau de filtres commun : pour chaque état testé, les requêtes `GetMap`, `GetFeatureInfo`, `GetFeature` et d’export doivent porter un filtre équivalent à celui d’avant ([OGC-10E](../phase-03-parcours-igo/OGC-10E-refaire-filtres-ows.md)). Une couche OGC API utilise la variante CQL2. Tester une carte mixte ainsi que les anciens liens partagés pris en charge. Comparer une couche Maps à une couche WMS équivalente, à l’affichage et au clic d’identification.
- Rouvrir un échantillon de contextes de production enregistrés dans `igo2-api`, avant et après le déploiement, et comparer les couches, les styles et les filtres actifs ([OGC-08C](../phase-03-parcours-igo/OGC-08C-restaurer-contextes-api.md)).
- Accompagner le pilotage statique ([OGC-10I](../phase-03-parcours-igo/OGC-10I-piloter-filtres-contextes-json.md)) :
  - dans une application sans `igo2-api`, comparer les requêtes avant et après conversion des contextes JSON; vérifier que les choix de l’usager ne sont pas sauvegardés et que les valeurs par défaut sont reprises au rechargement;
  - publier la commande de conversion et le guide de migration pour les responsables des applications statiques connues; annoncer la dépréciation et indiquer la version majeure qui retire l’ancien format;
  - laisser chaque responsable planifier la conversion avec la mise à jour de son application, indépendamment de la migration d’`igo2-api`.
- Valider les projections, la pagination, les limites, le résultat vide, les services privés ou refusés et le comportement lors d’un échec partiel. Vérifier les contrats iCherche et de synchronisation seulement s’ils font partie du jalon convenu.
- Publier des exemples et la matrice des capacités réellement garanties. Préciser les limites, le diagnostic d’une couche indisponible et le retour à un contexte OWS si nécessaire.

## Bascule du portail et de l’API

En mode API, le déploiement concerne un seul couple portail/API. Il n’y a pas de période où plusieurs versions du portail écrivent dans la même API. La compatibilité avec l’ancien format concerne les données existantes, pas des versions de portail servies en parallèle.

1. Sur une copie de la base, répéter la migration avec les versions prévues, faire accepter le rapport de simulation et tester le retour arrière. Vérifier qu’un contexte ancien rouvre avec les mêmes filtres après conversion, puis modifier ou effacer un filtre, sauvegarder et rouvrir le contexte; un choix effacé ne doit pas revenir.
2. Pendant la fenêtre de mise en service, suspendre les écritures sur le catalogue et les contextes, prendre la sauvegarde, déployer le portail et l’API prévus, puis exécuter [OGC-10H](../phase-03-parcours-igo/OGC-10H-migrer-filtres.md).
3. Vérifier les contextes rouverts et les filtres actifs avant de rétablir les écritures du portail au nouveau format. Si la vérification échoue, garder les écritures suspendues et restaurer les données et le couple de versions précédents avant de rouvrir l’accès. Informer les assembleurs de la bascule et suivre les signalements.

## Critères d’acceptation

- [ ] La matrice de recette indique pour chaque scénario la version, le résultat et la preuve. Les parcours critiques de coexistence sont verts dans le portail de référence.
- [ ] Un lecteur peut ajouter et rouvrir une couche avec les exemples; la documentation distingue les capacités natives, conditionnelles et non prises en charge pour chaque norme.
- [ ] Maps est validé pour l’affichage et l’interrogation, ou l’écart est accepté explicitement dans la décision de mise en service. Une capacité non livrée n’est pas annoncée comme disponible.
- [ ] En mode API, le retour arrière et la sauvegarde d’un choix modifié ou effacé sont vérifiés en répétition. En production, la migration est exécutée, ses écarts sont acceptés et l’échantillon se rouvre avec les mêmes filtres actifs avant la reprise des écritures.
- [ ] Les contextes JSON convertis affichent les mêmes filtres sans `igo2-api`. Le guide indique les versions concernées et la conversion à appliquer avant de passer à la version majeure qui retire l’ancien format.
- [ ] La mise en service et les écarts acceptés sont confirmés par les responsables IGO et des services concernés.

## Jeux de départ

Adapter les contextes existants de [synchronisation](../../../public/contexts/layerSync.json), de [workspace](../../../public/contexts/workspace.json), de [filtres](../../../public/contexts/ogcFilters.json) et d’[export](../../../public/contexts/testExport.json). Conserver leurs scénarios historiques et créer des exemples OGC API séparés. Garder une copie de ces contextes avant leur conversion ([OGC-10I](../phase-03-parcours-igo/OGC-10I-piloter-filtres-contextes-json.md)), pour comparer les requêtes produites avant et après.
