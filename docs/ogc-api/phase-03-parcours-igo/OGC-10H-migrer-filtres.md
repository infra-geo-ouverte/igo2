# OGC-10H — Migrer les filtres existants vers le nouveau modèle

**Dépôt :** `infra-geo-ouverte/igo2-api`; le convertisseur est publié avec le contrat dans [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md) · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md) pour développer le script; [OGC-10E](OGC-10E-refaire-filtres-ows.md) et [OGC-10F](OGC-10F-stocker-filtres-api.md) pour la recette sur une copie de la base. L’exécution en production fait partie de la bascule coordonnée d’[OGC-12](../phase-04-mise-en-service/OGC-12-valider-coexistence.md#bascule-du-portail-et-de-lapi), après déploiement du portail et de l’API prévus pour la bascule · [Vue d’ensemble](../README.md)

## Objectif

Convertir `ogcFilters` et le `timeFilter` WMS du catalogue et des contextes enregistrés dans `igo2-api` vers le modèle d’[OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md), sans perdre les choix des usagers. Ce ticket couvre le pilotage par l’API. Les fichiers de contexte JSON des applications statiques, y compris ceux d’`igo2`, sont convertis par [OGC-10I](OGC-10I-piloter-filtres-contextes-json.md) avec le même convertisseur. La migration permet de retirer l’ancienne fusion d’`igo2-api`, mais ne raccourcit pas la période de compatibilité de la bibliothèque.

## Données à migrer

- Table `layer` d’`igo2-api` : convertir ensemble les options existantes en une seule `sourceOptions.filterDefinition`.
- Table `context_layer` : extraire `sourceOptions.filterState` par rapport à la définition de la couche du catalogue.

Ne pas convertir le filtre temporel des types de sources autres que WMS.

## Travaux

- **Convertisseur partagé.** Utiliser le convertisseur pur livré par [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md), également utilisé par la bibliothèque et les commandes statiques. Ne pas en créer une implémentation propre à `igo2-api`.
  - **Identifiants déterministes.** Le convertisseur dérive l’identifiant d’un contrôle de l’`id` du bundle et celui d’une option du `title` du sélecteur, avec un suffixe en cas de doublon. C’est la règle de rapprochement qu’`igo2-api` applique aujourd’hui (`context/layer/context-layer.utils.ts:175-218`). Le même `ogcFilters` produit donc les mêmes identifiants lors de la lecture de compatibilité et de la migration.
  - **Valeurs de l’usager.** Dans un contexte, déduire l’état des sélecteurs `enabled`, de la période choisie et des conditions libres. `filters` peut contenir à la fois un filtre permanent et le résultat calculé des sélecteurs : l’inventaire doit établir comment distinguer les deux.
  - **Périodes.** Suivre la [correspondance des calendriers](../phase-01-socle/OGC-10-definir-modele-filtres.md#périodes). Attribuer des identifiants stables distincts à `During` et `TIME`. Reprendre `timeFilter.value` comme choix de l’usager, pas les limites `min` et `max`. Si les seules bornes enregistrées ne permettent pas de reconstituer le choix, le signaler dans le rapport.
  - **Conditions libres.** Convertir `editable: true` en contrôle `conditions`. Signaler les anciennes couches WFS qui dépendaient d’une activation implicite afin que l’assembleur puisse les activer explicitement.
  - **Couches liées.** Renommer `ogcFilters` et `timeFilter` dans `linkedLayers.links[].properties`, selon la correspondance d’[OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md#travaux), pour garder la synchronisation des filtres.
  - **Cas sans définition au catalogue.** L’ancienne API utilise la copie enregistrée dans le contexte si la couche n’a pas d’`ogcFilters` mais possède des `sourceFields`. L’[inventaire](../phase-01-socle/OGC-10-definir-modele-filtres.md#inventaire-de-production) n’a relevé aucun cas de ce type dans le périmètre retenu. Pendant la simulation, vérifier également les états temporels sans définition WMS correspondante. Signaler les rapprochements manquants et les faire valider avant conversion. Pour une couche pilotée, faire valider toute définition manquante par un assembleur, sans en écrire dans `context_layer`.
- **Simulation.** Exécuter la conversion sans écrire, sur une copie de la base de production. Produire un rapport qui classe chaque couche et chaque contexte : converti, converti avec avertissement, non convertible avec la raison. Pour chaque élément converti, comparer le filtre OGC Filter Encoding 1.1 produit avant et après avec l’outil de comparaison d’[OGC-10E](OGC-10E-refaire-filtres-ows.md).
- **Écriture.** Écrire la migration dans `igo2-api` :
  - script versionné, qui peut être relancé sans effet sur les éléments déjà convertis;
  - exécution dans une transaction par lot;
  - sauvegarde préalable des valeurs d’origine, pour permettre le retour arrière.

  Après conversion réussie, retirer `ogcFilters` et, pour WMS, `timeFilter` des éléments convertis : une couche ne porte jamais les deux formats ([OGC-10F](OGC-10F-stocker-filtres-api.md)).

- **Fin de la transition.** Une fois la production migrée et vérifiée, ouvrir les tickets de retrait :
  - dans `igo2-api` : `mergeOgcFilterOptions` et `layer/utils/filter/`, après confirmation qu’aucune donnée encore servie ne nécessite cette fusion. Ce retrait ne conditionne pas la livraison d’[OGC-10F](OGC-10F-stocker-filtres-api.md);
  - dans `igo2-lib` : lecture des formats `@deprecated`, dans une version majeure et au moins un an après la première publication du nouveau modèle ([OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md#transition)).

## Critères d’acceptation

- [ ] La simulation sur une copie de production produit un rapport, et chaque élément non convertible a une action acceptée par les responsables.
- [ ] Pour chaque élément converti, comparer avant et après le XML et le paramètre WMS `TIME`, pour les valeurs par défaut et les choix enregistrés. Les 31 couches combinant `During` et `TIME` conservent les deux contrôles.
- [ ] La migration relancée ne modifie rien, et le retour arrière restaure les valeurs d’origine.
- [ ] Le convertisseur s’exécute sous Node sans `igo2-api`, avec les mêmes résultats que dans la migration.
- [ ] Après la migration et sa vérification, aucun `ogcFilters` ni `timeFilter` historique ne subsiste dans les couches et contextes migrés, y compris dans `linkedLayers.links[].properties`. Le rapport confirme qu’aucune donnée encore servie ne dépend de `mergeOgcFilterOptions`.
- [ ] Les tests du nouveau parcours de l’API passent avec la branche de compatibilité (`mergeOgcFilterOptions` et `layer/utils/filter/`) désactivée. Ils vérifient la restauration de la définition du catalogue et de l’état du contexte, sans fusion, ainsi que la conservation des valeurs `null`.
- [ ] Les tests de non-régression du nouveau parcours couvrent WMS, WFS, l’export, les couches liées et `GetFeatureInfo`; pour WMS, ils vérifient que `FILTER` et `TIME` peuvent être retirés indépendamment. Les tests du convertisseur historique restent isolés de ces tests.
- [ ] Le retrait de la lecture historique dans `igo2-lib` est traité séparément de cette migration : il n’est autorisé qu’en version majeure, au moins un an après la première publication du nouveau modèle, avec un guide de migration publié et les contextes JSON des applications statiques concernées convertis.

## Relais

La conversion des fichiers de contexte JSON relève d’[OGC-10I](OGC-10I-piloter-filtres-contextes-json.md). La planification de l’exécution en production, la communication aux assembleurs et aux responsables des applications statiques, ainsi que le suivi après la mise en service, relèvent d’[OGC-12](../phase-04-mise-en-service/OGC-12-valider-coexistence.md).
