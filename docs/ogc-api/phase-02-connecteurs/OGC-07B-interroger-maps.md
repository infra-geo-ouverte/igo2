# OGC-07B — Interroger une couche OGC API Maps (équivalent GetFeatureInfo)

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 2 — Connecteurs cartographiques  
**Dépendances :** [OGC-07A](OGC-07A-afficher-maps.md), [OGC-04](OGC-04-afficher-features.md) (requêtes et lecture des objets Features), [OGC-03](../phase-01-socle/OGC-03-definir-identite-partage.md) (sauvegarde de l’association) · [Vue d’ensemble](../README.md)

## Objectif

Offrir sur une couche Maps l’équivalent de `GetFeatureInfo` pour WMS : un clic sur la carte retourne les objets sous le curseur et affiche leurs attributs dans le panneau de résultats IGO habituel.

OGC API Maps ne définit pas d’opération `GetFeatureInfo`. Pour les cartes représentant des objets vectoriels, [Maps Part 1, annexe C.2.3](https://docs.ogc.org/is/20-058/20-058.html#_no_equivalent_to_getfeatureinfo_as_part_of_the_ogc_api_maps_part_1) recommande d’interroger la collection Features associée. Au lieu de transmettre la position du pixel dans l’image WMS (`I`, `J`), IGO convertit le clic en coordonnées géographiques et demande les objets à cet endroit. Features interroge les données, pas les symboles visibles dans l’image.

[Features Part 1, § 7.15.3](https://docs.ogc.org/is/17-069r4/17-069r4.html#_parameter_bbox) permet de cibler un point exact avec `GET /collections/{collectionId}/items?bbox=lon,lat,lon,lat`. Une petite emprise autour du clic permet aussi de sélectionner un point ou une ligne sans devoir cliquer exactement sur sa géométrie.

## Travaux

- Ajouter aux options de la couche Maps l’association vers une collection Features : URL du service et identifiant de collection. Pour une carte publiée à l’échelle d’une collection, proposer par défaut la même collection sur le même service, si elle publie des objets. Sinon, configurer explicitement la collection correspondant aux objets à identifier.
- Raccorder la couche Maps au service d’interrogation existant, sans modifier les chemins WMS. Réutiliser les options d’interrogation existantes lorsqu’elles s’appliquent : couche interrogeable, titre, attributs exclus, alias et nombre maximal de résultats.
- Interroger le lien `items` avec `bbox` et `limit`. Convertir la tolérance en pixels selon la résolution courante et transformer l’emprise en CRS84 (longitude, latitude) par défaut. N’envoyer `bbox-crs` que si Features Part 2 et le CRS demandé sont pris en charge. Réutiliser la lecture bornée et la tolérance d’[OGC-04](OGC-04-afficher-features.md), sans créer un deuxième chemin de requête.
- Vérifier la distance entre le clic et la géométrie des objets retournés dans l’emprise. Écarter les objets hors tolérance et ceux sans géométrie, que la norme inclut aussi dans les résultats de `bbox`.
- Respecter la visibilité et les limites d’échelle de la couche Maps. Si un filtre est appliqué à la couche Maps, appliquer la même expression à la collection interrogée ([OGC-10B](../phase-03-parcours-igo/OGC-10B-filtrer-maps.md)). Si un style masque des objets sans filtre transmissible, documenter l’écart.
- Gérer l’absence de résultat, le dépassement du nombre maximal, l’accès refusé et l’erreur serveur avec les messages existants. Respecter la politique d’accès IGO pour les requêtes vers le service Features associé, qui peut se trouver sur un autre domaine.

## Critères d’acceptation

- [ ] Sur le pilote, un clic sur un objet visible de la couche Maps affiche ses attributs dans le panneau de résultats, avec le même comportement que la couche WMS de comparaison : titre, alias, exclusions et surbrillance.
- [ ] Une couche Maps est associée à une seule collection Features pour l’identification. L’identification exhaustive d’une carte qui combine plusieurs collections est hors périmètre de ce jalon.
- [ ] Un clic dans une zone vide ne retourne aucun résultat. Le plafond de résultats est respecté et signalé comme pour WMS.
- [ ] Un test sur une emprise asymétrique et dans les projections retenues vérifie que l’objet retourné correspond bien au point cliqué.
- [ ] Un objet sans géométrie ou situé dans un coin de l’emprise au-delà de la tolérance du clic est exclu des résultats d’identification.
- [ ] Une couche Maps sans collection associée n’est pas présentée comme interrogeable. L’interrogation WMS existante est inchangée.
- [ ] L’association couche Maps–collection interrogée est conservée après restauration d’un contexte et d’un lien partagé.

## Vérification sur un service public

Sur la collection de stations hydrométriques d’Environnement et Changement climatique Canada, la requête [au point exact](https://api.weather.gc.ca/collections/hydrometric-stations/items?bbox=-70.08110809326172,46.557498931884766,-70.08110809326172,46.557498931884766&limit=5&f=json) et celle [avec une petite emprise](https://api.weather.gc.ca/collections/hydrometric-stations/items?bbox=-70.082,46.557,-70.080,46.558&limit=5&f=json) ont chacune retourné la station `01AA002` et ses attributs. La [même emprise décalée vers l’est](https://api.weather.gc.ca/collections/hydrometric-stations/items?bbox=-70.072,46.557,-70.070,46.558&limit=5&f=json) n’a retourné aucun objet. Ce test vérifie la recherche spatiale de Features, pas la correspondance avec le rendu du pilote Maps.

## Hors périmètre

Sauf décision contraire du cadrage :

- l’interrogation des couches Tiles et la sélection par zone ou polygone sur Maps;
- la valeur des pixels d’une carte de couverture (image, modèle numérique, données maillées). `GetFeatureInfo` WMS peut retourner cette valeur, mais [Maps Part 1, annexe C.2.3](https://docs.ogc.org/is/20-058/20-058.html#_no_equivalent_to_getfeatureinfo_as_part_of_the_ogc_api_maps_part_1) renvoie dans ce cas à OGC API Coverages ou EDR. Un tel besoin reçoit son propre ticket.
