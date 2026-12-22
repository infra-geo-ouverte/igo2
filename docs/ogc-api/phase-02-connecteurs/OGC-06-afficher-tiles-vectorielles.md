# OGC-06 — Afficher et styliser des tuiles vectorielles OGC API Tiles

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 2 — Connecteurs cartographiques  
**Dépendances :** [OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md) (grille normalisée et helper OpenLayers), [OGC-03](../phase-01-socle/OGC-03-definir-identite-partage.md), [socle de styles d’OGC-04](OGC-04-afficher-features.md#socle-de-styles-partagé) pour le raccordement des styles publiés · [Vue d’ensemble](../README.md)

## Objectif

Décoder les tuiles MVT annoncées par une API Tiles et les afficher. Le style vient du service (OGC API Styles) ou de la configuration IGO, et passe par les moteurs de style IGO existants.

## Travaux

- Enregistrer une source pour les tuiles vectorielles, sélectionner la représentation MVT annoncée et raccorder la source à la couche vectorielle tuilée existante.
- Utiliser la représentation normalisée du `TileMatrixSet` et le helper OpenLayers d’[OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md), comme OGC-05, sans dépendre de la livraison raster.
- Appliquer les styles et la légende selon la section suivante.
- Vérifier le chargement de tuiles publiques ou protégées lorsque ce dernier est requis par le profil pilote. Les feuilles de style, sprites et légendes suivent la même politique d’accès ([OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md)).

## Styles et légende

Une tuile vectorielle ne contient pas de style : IGO dessine les objets lui-même avec une feuille Mapbox GL, appliquée par le moteur de style `Mapbox` existant. Les styles viennent de la liste de la collection ([OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md)). Le champ `style` des métadonnées de tileset ([TMS 2.0](https://docs.ogc.org/is/17-083r4/17-083r4.html)) est facultatif : ne pas le requérir.

### Scénario nominal

Le style par défaut publie une feuille Mapbox GL. Sa source vectorielle désigne le tileset affiché, et ses règles visent les couches internes des tuiles par `source-layer`. Le nom de couche interne d’une tuile MVT est le premier critère de l’exigence 6 d’OGC API Styles pour relier une règle aux données; les métadonnées du tileset listent ces couches dans `layers`.

### Mise en œuvre

1. **Styles applicables.** Retenir les styles qui publient au moins une feuille `application/vnd.mapbox.style+json`, le seul format applicable côté client sans nouvelle dépendance. Un style publié seulement en SLD ou dans un format propre au fournisseur n’est pas proposé.
2. **Feuille et source.** Utiliser le [rapprochement partagé d’OGC-04](OGC-04-afficher-features.md#socle-de-styles-partagé) pour identifier la feuille Mapbox GL qui désigne le tileset affiché et la clé `source` du style IGO. Un style peut publier une feuille par grille, avec le même `rel` et le même `type` : ce rapprochement les distingue sans se fier au titre du lien. Si aucune feuille ne désigne le tileset affiché, le style n’est pas proposé pour cette couche.
3. **Style IGO.** Produire `{ type: 'Mapbox', style: { url, source, resolutions } }` : `url` est le lien de la feuille, `source` la clé trouvée à l’étape 2 et `resolutions` les résolutions de la grille normalisée. Le catalogue ArcGIS produit déjà ce type de style (`catalog/shared/arcgis-catalog.service.ts:227-233`). Le moteur charge la feuille et son sprite par le client HTTP d’Angular, donc avec la politique d’accès IGO (`style/mapbox/mapbox.service.ts`). ol-mapbox-style range ensuite les règles par `source-layer` et les applique aux objets dont le format MVT donne le même nom de couche (`ol-mapbox-style/src/stylefunction.js:600-651`). Les autres sources de la feuille, comme un fond raster, ne sont pas ajoutées à la carte.
4. **Résolutions de la grille.** Les niveaux de zoom d’une feuille se rapportent à la grille de sa source. Le champ facultatif `resolutions` et sa transmission à `stylefunction` sont ajoutés au moteur commun par OGC-04. OGC-06 le renseigne avec la taille de cellule (`cellSize`) de chaque niveau du `TileMatrixSet` lorsque la grille n’est pas `WebMercatorQuad`. Sans ce champ, le comportement actuel ne change pas.
5. **Style par défaut et changement de style.** Appliquer la règle commune d’OGC-02. La configuration IGO peut désigner un style du service par son identifiant ou fournir un style IGO complet (moteurs `Mapbox` ou `Geostyler`), qui a priorité. Exposer les styles retenus dans `legendOptions.stylesAvailable`, avec l’identifiant OGC comme `name` et le titre comme `title`. Raccorder le sélecteur commun d’OGC-04 à `layer.style`, qui recalcule le style OpenLayers (`layer/shared/layers/vectortile-layer.ts:34-37` et `:92-97`). Y ajouter la garde de révision que `VectorLayer.setStyle` possède déjà (`vector-layer/vector-layer.ts:196-209`), pour qu’une feuille chargée tardivement n’écrase pas un style choisi après elle.
6. **Légende.** Elle n’est pas requise. Si le style courant publie un lien `legend`, afficher cette image. Le moteur Mapbox ne produit pas de légende (`mapbox.service.ts:73`); `VectorTileLayer.getLegend` se replie alors sur la légende de la source (`vectortile-layer.ts:48-58`), qui renvoie ce lien. Sans lien publié ni légende configurée, aucune légende n’est affichée, sans erreur. Ne jamais construire d’URL de légende.
7. **Sans style utilisable ou en échec.** Sans style IGO configuré ni feuille Mapbox GL utilisable pour la grille affichée, la couche s’affiche avec le style par défaut d’OpenLayers, comme une couche MVT aujourd’hui. IGO transmet alors `style: undefined` (`vectortile-layer.ts:65-70`), et OpenLayers applique `createDefaultStyle` (`ol/layer/BaseVector.js:274`). L’absence de style publié n’est pas une erreur. Une feuille invalide ou inaccessible doit produire un état explicite, la couche gardant le style par défaut. Aujourd’hui, ni `StyleService.getStyle` (`style/style.service.ts:26-36`) ni `setStyle` n’interceptent l’échec du moteur : la couche garde le style par défaut sans le signaler. Intercepter cet échec dans `setStyle`.

**Comportement vérifié** le 21 décembre 2026 avec ol 10.10.0 et ol-mapbox-style 13.8.0 : une feuille appliquée par `stylefunction` stylise les objets des couches internes qu’elle vise (remplissage et contour). Une couche interne qu’aucune règle ne vise n’est pas dessinée. Le nom de couche interne est lu par le format MVT de la source; sans ce format, aucun style n’est produit.

## Critères d’acceptation

- [ ] Une collection MVT du pilote s’affiche avec sa grille annoncée, au bon emplacement et à plusieurs échelles.
- [ ] Le style par défaut suit la règle commune. Sur un service sans `default`, le premier style listé est appliqué; un style configuré dans IGO le remplace.
- [ ] Lorsqu’un style publie une feuille par grille, la feuille de la grille affichée est utilisée. Les règles s’appliquent aux couches internes attendues et respectent les seuils de zoom de la feuille, y compris dans une grille autre que Web Mercator si le pilote en utilise une.
- [ ] L’utilisateur peut choisir un autre style listé. La légende suit le style courant si le service en publie une; sinon, aucune légende n’est affichée.
- [ ] Une feuille invalide (JSON mal formé ou non conforme à la spécification Mapbox GL) ou inaccessible produit un état explicite, et la couche garde le style par défaut. Sans style utilisable, la couche s’affiche avec le style par défaut d’OpenLayers, comme une couche MVT aujourd’hui.
- [ ] Après deux changements de style rapprochés, le dernier style choisi reste affiché, même si la feuille précédente arrive plus tard.
- [ ] Un tileset dont le format ou la projection n’est pas pris en charge est signalé, sans modifier le comportement des sources MVT existantes.

## Hors périmètre

Édition, export d’objets et équivalence automatique avec une couche Features. Filtre de la couche, traité par [OGC-10C](../phase-03-parcours-igo/OGC-10C-filtrer-tiles.md). Application côté client de feuilles SLD ou d’autres formats : le moteur Geostyler d’IGO reçoit un style déjà converti et n’a pas de lecteur SLD; un tel besoin demande une nouvelle dépendance et un ticket lié. Légende générée par IGO à partir de la feuille. Création ou modification de styles sur le serveur.
