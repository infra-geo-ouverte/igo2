# OGC-01 — Qualifier les services pilotes et fixer le périmètre

**Dépôt :** `infra-geo-ouverte/igo2` · **Phase :** 0 — Cadrage  
**Dépendances :** aucune · [Vue d’ensemble](../README.md)

## Objectif

Établir ce qu’IGO doit offrir et vérifier que les services pilotes couvrent les parcours attendus. Une démonstration publique peut fournir des cas de test, mais ne valide pas un pilote.

## Démarche proposée

- Déployer une version identifiée du serveur privilégié[^pilote] dans un environnement de qualification. Publier d’abord un jeu de données représentatif comme collection Features et préparer un contexte IGO qui l’affiche à côté de couches WMS et WFS existantes.
- Ajouter des cas représentatifs pour les tuiles raster, les tuiles vectorielles et les cartes. Publier ces ressources sur le même service lorsque la version et la configuration le permettent. Couvrir un accès public et un accès protégé. Si une capacité manque, consigner l’écart et soumettre les options à décision plutôt que de présumer qu’un autre serveur est requis.
- Pour chaque service et collection : relever version, lien d’entrée et liens utiles, classes de conformité, encodages et paramètres effectivement acceptés, projections, grilles de tuiles, authentification et CORS. Comparer les annonces et les réponses observées; conserver des exemples anonymisés et reproductibles.
- Pour Features, mesurer un chargement et un export sur un jeu volumineux. Proposer des plafonds distincts, le comportement à la limite et les formats d’export attendus. Tester au moins un filtre et relever les encodages CQL2 et champs interrogeables réellement disponibles.
- Filtres ([OGC-10A](../phase-03-parcours-igo/OGC-10A-filtrer-features-cql2.md), [OGC-10B](../phase-03-parcours-igo/OGC-10B-filtrer-maps.md), [OGC-10C](../phase-03-parcours-igo/OGC-10C-filtrer-tiles.md)) :
  - pour Features, relever les classes de conformité Part 3 et CQL2, l’`enum` de `filter-lang` et les `queryables`. Exécuter un filtre sur un champ annoncé et vérifier les objets retournés[^filtres];
  - pour Maps, vérifier si la définition d’API déclare `filter` sur les ressources de cartes, et si la carte et sa collection associée utilisent les mêmes noms de propriétés;
  - pour les tuiles vectorielles, noter si les métadonnées du tileset publient `layers[].propertiesSchema` et quelles propriétés les tuiles contiennent selon le niveau de zoom : elles limitent le filtre d’affichage local.
- Pour Maps, l’affichage et l’interrogation équivalents à WMS (`GetMap` et `GetFeatureInfo`) font partie du contrat de départ. Vérifier dans un navigateur l’image obtenue avec l’emprise, les dimensions et la projection des contextes retenus. L’interrogation passe par la collection Features associée, car Maps n’a pas d’équivalent à `GetFeatureInfo`. Pour chaque carte pilote, identifier cette collection et vérifier que ses objets correspondent au rendu, y compris les filtres et les limites d’échelle.
- Styles et légendes de Features, de Tiles et de Maps : appliquer la règle d’[OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md). Pour chaque collection pilote, relever :
  - la présence du lien `styles` et sa forme de relation;
  - le champ `default`, ainsi que l’identifiant, le titre et l’ordre des styles;
  - les formats de feuilles utilisables par IGO et, pour les tuiles vectorielles, la compatibilité des feuilles avec la grille, les identifiants de couche internes et les seuils de zoom;
  - les liens `map` et `tilesets-map` par style;
  - les liens `legend`, leur format et l’acceptation de `minScaleDenominator` et `maxScaleDenominator`;
  - la réponse à un style inexistant, y compris si le service renvoie le rendu par défaut avec un code de succès.
- Suivre les liens publiés sans reconstruire leurs URL et vérifier que les feuilles se lisent dans IGO. Inclure dans les essais un lien sans type déclaré et une feuille illisible[^demonstrations].
- Si `default` manque, demander à l’exploitant de le publier. S’il reste absent, noter le style que la configuration IGO devra préciser. La légende n’est pas requise : noter seulement si un lien est publié.
- Confirmer le statut de la décision D-09 et retrouver son propriétaire et son journal auprès des équipes concernées; ces éléments ne se trouvent pas dans les dépôts consultés. Nommer les responsables d’iCherche et de la synchronisation entre environnements. Décider si leur prise en charge bloque un jalon ou fait l’objet de tickets liés distincts.

## Critères d’acceptation

- [ ] Une matrice jointe à l’issue distingue pour chaque capacité le support annoncé, le support observé et ce qui n’a pas été vérifié; les versions et cas de reproduction sont donnés sans secrets.
- [ ] Les critères du premier jalon, les projections, les formats, les seuils carte/export et le périmètre iCherche sont décidés ou assignés avec un ticket de suivi et un jalon bloqué explicite.
- [ ] Pour Maps, l’affichage et les collections Features associées à chaque carte pilote sont documentés avec leurs écarts par rapport à WMS. Tout écart bloquant est soumis à une décision : changement de fournisseur, correction côté serveur ou ajustement du périmètre. Cette décision ne bloque pas le démarrage de Features et Tiles.
- [ ] Pour chaque collection pilote Features, Tiles ou Maps, le style par défaut est connu : soit le service publie `default`, soit le style que la configuration IGO doit préciser est noté. Les liens de légende publiés sont recensés.
- [ ] Les capacités de filtre de chaque collection pilote sont relevées : classes CQL2 et encodages pour Features, `filter` déclaré ou non pour Maps, `propertiesSchema` publié ou non pour les tuiles vectorielles.
- [ ] Les parcours WMS/WFS qui serviront à vérifier la coexistence sont identifiés, avec leur comportement attendu avant migration.

## Preuves attendues

Matrice de capacités, mesures sur les jeux représentatifs, requêtes/réponses épurées et compte rendu des décisions. Aucun connecteur de production n’est requis pour fermer ce ticket.

## Références

[^pilote]: [Documentation de configuration de pygeoapi](https://docs.pygeoapi.io/en/latest/configuration.html), serveur privilégié pour le pilote. Utiliser la documentation de la version retenue pour configurer le déploiement.
[^filtres]: [OGC API — Features — Partie 3 : filtrage](https://docs.ogc.org/is/19-079r2/19-079r2.html).
[^demonstrations]: Les observations du 21 décembre 2026 sur les démonstrations publiques de [ldproxy](https://demo.ldproxy.net/vineyards/collections/vineyards?f=json), [GNOSIS](https://maps.gnosis.earth/ogcapi) et [pygeoapi](https://demo.pygeoapi.io/master) ont inspiré des cas de test, sans qualifier ces déploiements comme pilotes. `vineyards` est l’identifiant de la collection de démonstration ldproxy qui expose le registre viticole de Rhénanie-Palatinat, en Allemagne. Ce n’est ni un jeu de données IGO ni un pilote retenu.
