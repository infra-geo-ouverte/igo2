# OGC-05 — Afficher des tuiles raster OGC API Tiles

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 2 — Connecteurs cartographiques  
**Dépendances :** [OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md) (grille normalisée et helper OpenLayers), [OGC-03](../phase-01-socle/OGC-03-definir-identite-partage.md); [socle de styles d’OGC-04](OGC-04-afficher-features.md#socle-de-styles-partagé) pour le choix de styles uniquement · [Vue d’ensemble](../README.md)

## Objectif

Afficher une couche d’images tuilées dans IGO en respectant le tileset, c’est-à-dire la description du jeu de tuiles, et sa grille annoncée.

## Travaux

- Découvrir le tileset raster et sélectionner un format d’image annoncé et pris en charge, par exemple PNG ou JPEG. Enregistrer la source dans les fabriques de sources et de couches tuilées.
- Utiliser la représentation normalisée du `TileMatrixSet` et le helper OpenLayers d’[OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md) : CRS, origine, résolutions, identifiants de matrices, dimensions et limites applicables. Utiliser le gabarit publié pour renseigner `tileMatrix`, `tileRow` et `tileCol`.
- Ne pas traiter une grille incompatible comme si elle était XYZ ou Web Mercator. OGC-05 et OGC-06 consomment le même helper sans dépendance de livraison entre eux.
- Respecter les options de visibilité et d’opacité existantes. Vérifier le chargement avec la politique d’accès retenue pour le pilote.
- Tuiles raster stylées : si la liste des styles d’[OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md) publie, pour un style, un lien vers ses tilesets de carte (`…/rel/ogc/1.0/tilesets-map`), suivre ce lien. Le chemin usuel, `…/styles/{styleId}/map/tiles`, ne doit pas être construit. Choisir le style par défaut selon la règle commune et raccorder le sélecteur commun d’[OGC-04](OGC-04-afficher-features.md#socle-de-styles-partagé) au changement de tileset. Sans liste de styles, utiliser les tilesets de la collection. La légende est facultative et s’affiche si un lien `legend` est publié.

## Critères d’acceptation

- [ ] Dans la projection retenue, les tuiles du pilote s’alignent sur les couches de référence à plusieurs niveaux de zoom.
- [ ] Un jeu non XYZ avec des identifiants de matrices non déductibles du niveau de zoom produit les bonnes URL; les tuiles hors limites annoncées ne sont pas demandées.
- [ ] Un format ou une grille incompatible génère un état explicite plutôt qu’un affichage vide ou décalé.
- [ ] Les configurations raster existantes (notamment WMTS et XYZ) sont inchangées.

## Hors périmètre

Mise en cache hors-ligne, reprojection universelle des grilles et tuiles à l’échelle du service, sauf exigence prioritaire issue du cadrage. Filtre de la couche : les tuiles raster ne sont pas filtrables ([OGC-10C](../phase-03-parcours-igo/OGC-10C-filtrer-tiles.md)).
