# OGC-11 — Exporter les entités Features sans perdre le filtre actif

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-09A](OGC-09A-creer-tableau-features.md), [OGC-10A](OGC-10A-filtrer-features-cql2.md) pour la recette filtrée · [Vue d’ensemble](../README.md)

## Objectif

Permettre l’export dans les formats retenus au cadrage, par exemple CSV ou GeoJSON, avec un périmètre compréhensible et sans réexporter des objets exclus par le filtre.

## Travaux

- Activer l’action d’export du tableau Features seulement lorsque l’export est pris en charge et autorisé. L’ouverture du tableau reste indépendante de cette action ([OGC-09A](OGC-09A-creer-tableau-features.md)).
- Distinguer les choix retenus : sélection, entités actuellement chargées et, si prévu, résultat serveur de la requête. Afficher l’emprise et le filtre qui s’appliquent à chaque choix lorsque nécessaire.
- Réutiliser les fonctions de conversion existantes. Pour un export serveur, repartir de la requête et du filtre actifs au déclenchement de l’action, suivre `next` et respecter le plafond d’export, distinct de celui de la carte.
- Définir avec le produit si un export plafonné est proposé comme export partiel ou interrompu avec un message. En cas d’échec de pagination ou d’accès, ne pas annoncer un export complet.

## Critères d’acceptation

- [ ] Sur un jeu où la sélection, la vue chargée et le résultat serveur diffèrent, chaque mode proposé contient exactement les objets du périmètre annoncé.
- [ ] Sur une collection filtrée et paginée, aucune ligne exclue par CQL2 ne figure dans l’export; le test vérifie les identifiants exportés, pas seulement la présence du paramètre de filtre.
- [ ] Un plafond atteint, une page invalide ou un refus d’accès est visible pour l’utilisateur. Aucun résultat tronqué n’est présenté comme complet.
- [ ] Les formats retenus restent lisibles et les exports WFS de référence ne changent pas.
