# OGC-10I — Piloter les filtres dans les fichiers de contexte JSON

**Dépôt :** `infra-geo-ouverte/igo2`; la commande de conversion est livrée avec le [contrat](../phase-01-socle/OGC-10-definir-modele-filtres.md#distribution-du-contrat) · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md) (contrat, JSON Schema et convertisseur partagé), [OGC-10D](OGC-10D-construire-panneau-filtres.md) et [OGC-10E](OGC-10E-refaire-filtres-ows.md) livrés · [Vue d’ensemble](../README.md)

## Objectif

Couvrir le pilotage statique, deuxième variante de pilotage d’IGO2. Une application statique n’utilise pas `igo2-api` : l’assembleur écrit la définition des filtres de chaque couche directement dans les fichiers de contexte JSON déployés avec l’application. Ce ticket est le pendant d’[OGC-10G](OGC-10G-piloter-filtres.md), qui couvre le pilotage par l’API. Le contrat est le même : mêmes clés `filterDefinition` et `filterState`, même JSON Schema et même fonction de résolution ([OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md#deux-variantes-de-pilotage)). Seuls changent l’outil de saisie, le moment de la validation et la conservation des choix de l’usager.

## Fonctionnement actuel

Branches `next` : `igo2` à `033dec17`, `igo2-lib` à `9bdc6af58`.

- **Lecture des fichiers.** Sans `context.url` dans la configuration, `ContextService` lit la liste des contextes dans `contexts/_contexts.json`, puis chaque contexte dans `contexts/{uri}.json`. `basePath` vaut `contexts` par défaut (`igo2-lib/packages/context/src/lib/context-manager/shared/context.service.ts:93-102`, `:291-298` et `:300-345`).
- **Héritage de `_base.json`.** Un contexte qui déclare `base` reçoit les couches du fichier de base. Une couche du contexte remplace en entier la couche de même `id`, sans fusion de leurs options (`context.service.ts:312-320`). Une définition de filtres ne peut donc pas être mélangée entre `_base.json` et un contexte.
- **`igo2` est une application statique.** `public/config/config.json` ne configure ni `context` ni `optionsApi`. Dans `src/environments/environment.ts:42-45`, `context.url` est en commentaire.
- **Aucune validation.** Le fichier est lu tel quel. Une erreur dans `ogcFilters` n’apparaît qu’à l’affichage de la couche.
- **Choix de l’usager.** En mode statique, les choix ne sont pas sauvegardés. Les valeurs par défaut sont définies par l’assembleur dans les fichiers de contexte déployés.
- **Documentation.** `docs/properties.rst` décrit `timeFilter` (`:920`) et `ogcFilters` (`:957`), avec les tables de `docs/_tables/fr/properties/filter/`.
- **Inventaire.** Les applications statiques de production sont connues et peuvent suivre les versions d’IGO2. L’[inventaire des contextes d’`igo2`](../phase-01-socle/OGC-10-definir-modele-filtres.md#contextes-json-pilotage-statique) identifie six fichiers à convertir.

## Travaux

- **Documentation.** Dans `docs/properties.rst` et ses tables, décrire `filterDefinition` avec un exemple OWS. Expliquer que `filterState` n’est pas écrit dans les fichiers statiques. Documenter la dépréciation d’`ogcFilters` et de `timeFilter` WMS et annoncer la version majeure qui les retire, selon la [transition](../phase-01-socle/OGC-10-definir-modele-filtres.md#transition). Les responsables des applications convertissent leurs fichiers lors de leur mise à jour, indépendamment de la migration de la base API.
- **Validation avant déploiement.** Ajouter à `igo2` un script `npm` qui valide `public/contexts/*.json` avec le JSON Schema publié par [OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md), et l’exécuter dans l’intégration continue. Le script accepte le chemin d’un autre dossier de contextes, pour servir aux autres applications statiques. Chaque erreur indique le fichier, la couche et le contrôle en cause.
- **Conversion.** Exposer le convertisseur partagé d’[OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md) en commande, livrée avec le paquet du contrat, pour qu’une application statique convertisse ses fichiers sans copier `igo2` ni dépendre de la migration API OGC-10H.
  - La commande reçoit un dossier de contextes et produit un rapport qui classe chaque couche : convertie, convertie avec avertissement, ou non convertible avec la raison.
  - Elle ne modifie les fichiers qu’à la demande. Elle retire alors `ogcFilters` et, pour WMS, `timeFilter` des couches converties, et renomme les filtres dans `linkedLayers.links[].properties` selon la [correspondance d’OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md#travaux).
- **Contextes d’`igo2`.** Convertir les six fichiers recensés avec cette commande. Vérifier dans le portail que les filtres affichés et les requêtes produites sont les mêmes ([OGC-10E](OGC-10E-refaire-filtres-ows.md)). Garder une copie des fichiers d’origine pour la comparaison d’[OGC-12](../phase-04-mise-en-service/OGC-12-valider-coexistence.md).

## Critères d’acceptation

- [ ] Sans `igo2-api`, une couche OWS dont le fichier de contexte définit `filterDefinition` affiche le panneau commun avec les valeurs par défaut prévues.
- [ ] Le script de validation passe dans l’intégration continue d’`igo2`. Il refuse un fichier invalide en indiquant le fichier, la couche et le contrôle en cause.
- [ ] Les six fichiers d’`igo2` sont convertis et affichent les mêmes filtres. Dans `layerSync.json`, la synchronisation temporelle entre couches WMS est préservée.
- [ ] Appliquée à une copie du dossier de contextes d’une application statique de production, la commande de conversion produit un rapport et des fichiers valides.
- [ ] Le guide décrit le nouveau format et les étapes de conversion pour la mise à jour vers la version majeure qui retire l’ancien format.
- [ ] Dans une application statique, le rechargement reprend les valeurs par défaut du fichier de contexte, pas les derniers choix de l’usager.

## Relais

Le pilotage par l’API relève d’[OGC-10G](OGC-10G-piloter-filtres.md), la migration des données d’`igo2-api` d’[OGC-10H](OGC-10H-migrer-filtres.md). La validation au chargement relève d’[OGC-10D](OGC-10D-construire-panneau-filtres.md). L’exemple et la recette statiques CQL2 relèvent d’[OGC-10A](OGC-10A-filtrer-features-cql2.md) et ne bloquent pas cette conversion OWS. L’information aux responsables des applications statiques est planifiée dans [OGC-12](../phase-04-mise-en-service/OGC-12-valider-coexistence.md).
