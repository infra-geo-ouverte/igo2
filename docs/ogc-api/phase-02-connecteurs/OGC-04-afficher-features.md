# OGC-04 — Afficher une collection OGC API Features

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 2 — Connecteurs cartographiques  
**Dépendances :** [OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md), [OGC-03](../phase-01-socle/OGC-03-definir-identite-partage.md) · [Vue d’ensemble](../README.md)

## Objectif

Afficher les objets GeoJSON d’une collection Features en lecture seule. La carte ne doit pas télécharger une collection entière pour afficher une vue.

## Travaux

- Enregistrer les options, la source et la fabrique de couche vectorielle. Réutiliser le contrat de chargement vectoriel existant; prévoir une lecture réutilisable par le tableau, le filtre et l’export plutôt que dupliquer les requêtes. Exposer également une lecture bornée par emprise et tolérance pour l’identification d’OGC-07B. Le premier tableau OGC-09A utilise seulement les objets déjà chargés.
- Charger les objets à partir du lien `items`. Transformer l’emprise vers le CRS de la requête, par défaut CRS84 (longitude, latitude). N’envoyer `crs` et `bbox-crs` que si Features Part 2 et les CRS nécessaires sont annoncés. Lire les données dans leur CRS de réponse avant reprojection vers la carte.
- Dans une emprise donnée, suivre les liens `next` jusqu’à la fin ou jusqu’au plafond convenu. Traiter le lien comme fourni, sans inventer d’`offset` ni reconstruire un curseur. Interrompre les boucles de pagination et les requêtes devenues obsolètes; dédupliquer les objets lorsque le service fournit des identifiants stables.
- Exposer des états distincts : résultat vide, résultat plafonné et erreur. Un déplacement rapide ne doit pas laisser une ancienne réponse repeupler la couche.
- Appliquer les styles et la légende selon la section suivante. Le premier jalon peut se contenter d’un style configuré dans IGO; les styles du service ne le bloquent pas.

### Socle de styles partagé

Livrer ce socle dans un premier lot d’OGC-04, testable sans connecteur Tiles ni Maps. Le parcours Features initial avec un style configuré dans IGO n’attend pas l’intégration des styles publiés.

- Dans le moteur Mapbox, ajouter les champs facultatifs `sourceLayer` et `resolutions` et transmettre les résolutions à `stylefunction`. Pour identifier la grille d’une feuille publiée, rapprocher l’URL TileJSON ou le gabarit `tiles` de sa source `vector` des liens des tilesets découverts par OGC-02, sans les paramètres de requête. Tester ce rapprochement à partir de réponses de test; il ne requiert pas le rendu MVT.
- Adapter le sélecteur de légende pour prendre le style courant et la liste `legendOptions.stylesAvailable` de la couche, puis lui transmettre le choix. Pour OGC API, garder les identifiants `default` ou `defaut` s’ils sont publiés et ne pas ajouter d’entrée vide; conserver le comportement WMS. Tester le sélecteur avec une couche de test. Chaque connecteur applique ensuite le choix à son propre rendu.

## Styles et légende

Les styles listés pour une collection s’appliquent à toutes ses données (exigence 11 d’OGC API Styles) : la liste découverte par [OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md) sert aussi aux objets Features.

### Scénario nominal

La collection publie une feuille Mapbox GL dont les règles visent le type d’objet de la collection par `source-layer`. L’exigence 6 d’OGC API Styles fixe ce nom, dans cet ordre :

- le type porté par l’objet lui-même : nom de couche d’une tuile MVT ou `featureType` de JSON-FG;
- sinon, l’unique entrée de `featureTypes` dans la description de la collection;
- sinon, l’identifiant de la collection.

Pour des objets GeoJSON, le nom à utiliser est donc l’entrée unique de `featureTypes` si elle existe, sinon l’identifiant de la collection.

### Mise en œuvre

1. **Style par défaut.** Appliquer la règle commune d’OGC-02 : configuration IGO, puis champ `default`, puis premier style de la liste. La configuration IGO peut aussi fournir un style IGO complet (moteurs `Mapbox` ou `Geostyler` existants), qui a priorité.
2. **Feuille à utiliser.** Seules les feuilles Mapbox GL (`application/vnd.mapbox.style+json`) sont applicables sans nouvelle dépendance; un style publié seulement en SLD ou dans un format propre au fournisseur n’est pas proposé. Si le style publie une feuille par grille, utiliser le [rapprochement du socle](#socle-de-styles-partagé) pour les tilesets vectoriels de la collection (lien `tilesets-vector`). Retenir la feuille de la grille dans la projection de la carte; à défaut, celle de `WebMercatorQuad`.
3. **Adapter la feuille aux objets GeoJSON.** ol-mapbox-style range les règles par `source-layer`. Pour chaque objet, il lit le nom de couche dans la propriété `mvt:layer` lorsque la source n’est pas au format MVT (`ol-mapbox-style/src/stylefunction.js:600-651`). Les objets GeoJSON n’ont pas cette propriété : appliquée telle quelle, la feuille ne produit aucun style. Après avoir chargé la feuille, en mémoire :
   - ne garder que les règles dont `source-layer` est le nom de type déterminé ci-dessus;
   - retirer `source-layer` de ces règles;
   - remplacer leur source par une source `geojson` vide, sous la même clé; les objets viennent de la couche OpenLayers, pas de la feuille.
4. **Emplacement de l’adaptation.** La faire dans le moteur `Mapbox` (`style/mapbox/mapbox.service.ts:36-71`). Ajouter au style IGO `Mapbox` un champ facultatif, par exemple `sourceLayer`, qui demande cette adaptation. Le connecteur Features produit `{ type: 'Mapbox', style: { url, source, sourceLayer } }`. Sans ce champ, les feuilles configurées pour des tuiles sont traitées comme aujourd’hui.
5. **Niveaux de zoom.** Lorsque la carte est dans la grille de la feuille retenue, transmettre les résolutions de cette grille par le champ `resolutions` du socle partagé. Une feuille Web Mercator utilisée dans une autre projection donne des seuils de zoom approximatifs : les vérifier dans les projections du pilote.
6. **Changement de style.** Exposer les styles retenus dans `legendOptions.stylesAvailable`, avec l’identifiant OGC comme `name` et le titre comme `title`. Raccorder le sélecteur commun à `layer.style` (`layer/shared/layers/vector-layer/vector-layer.ts:95-98`); `setStyle` ignore déjà un style chargé tardivement (`:196-209`).
7. **Légende.** Elle n’est pas requise. Si le style courant publie un lien `legend`, afficher cette image. Quand le moteur de style ne produit pas de légende, `VectorLayer.getLegend` se replie sur la légende de la source (`vector-layer.ts:113-124`), qui renvoie ce lien. Sans lien publié ni légende configurée, aucune légende n’est affichée, sans erreur.
8. **Sans style utilisable ou en échec.** Sans style IGO configuré ni feuille Mapbox GL utilisable, la couche s’affiche avec le style par défaut d’OpenLayers, comme une couche WFS aujourd’hui. IGO transmet alors `style: undefined` (`vector-layer.ts:135-140`), et OpenLayers applique `createDefaultStyle` (`ol/layer/BaseVector.js:274`). Aucun style IGO générique n’est à créer et l’ajout de la couche n’est pas refusé. L’absence de style publié n’est pas une erreur. Intercepter dans `setStyle` l’échec du moteur : une feuille invalide ou inaccessible doit produire un état explicite, la couche gardant le style par défaut.

Une collection dont les objets portent plusieurs types (`featureType` de JSON-FG) n’est pas couverte : l’adaptation suppose un seul type par collection. Si un pilote l’exige, convertir `source-layer` en filtre sur le type dans un ticket lié.

**Comportement vérifié** le 21 décembre 2026 avec ol 10.10.0 et ol-mapbox-style 13.8.0, sur une feuille de tuiles et des objets GeoJSON de la même collection. Appliquée telle quelle, la feuille ne produit aucun style; adaptée comme ci-dessus, elle produit le remplissage et le contour attendus. Marquer chaque objet avec `mvt:layer` donne le même rendu, mais ajoute une propriété visible dans le tableau et l’identification : cette option est à écarter.

## Critères d’acceptation

### Rendu Features initial

- [ ] Une collection s’affiche dans les projections du pilote; un cas de test sur une emprise asymétrique détecte une inversion des axes ou une erreur de reprojection.
- [ ] Une collection paginée utilisant des liens relatifs peut être chargée jusqu’à la limite convenue. La carte signale qu’il reste des résultats, sans annoncer que tout a été chargé.
- [ ] Une réponse tardive, un `next` cyclique et une page invalide ne provoquent ni accumulation incohérente ni chargement infini.
- [ ] Le rendu, le style et le chargement du cas WFS de référence restent inchangés.

### Styles publiés

- [ ] Le socle commun est vérifié sur des réponses de test et un sélecteur qui garde l’identifiant `default` pour OGC API tout en préservant le parcours WMS. Aucun autre connecteur OGC API n’est requis pour cette validation.
- [ ] Le style par défaut suit la règle commune. Une feuille Mapbox GL publiée pour des tuiles s’applique aux objets de la collection, selon le nom de type de l’exigence 6, sans ajouter de propriété visible dans le tableau ni dans l’identification. Les feuilles configurées pour des tuiles sont traitées comme aujourd’hui.
- [ ] Une feuille invalide ou inaccessible produit un état explicite, et la couche garde le style par défaut.
- [ ] Sans style utilisable, la couche s’affiche avec le style par défaut d’OpenLayers, comme une couche WFS aujourd’hui.
- [ ] L’utilisateur peut choisir un autre style listé. La légende suit le style courant si le service en publie une; sinon, aucune légende n’est affichée.

## Validation prévue

Tests du constructeur de requêtes et du cycle de chargement, puis rendu sur la collection pilote. Le filtre CQL2, le tableau et l’export ont leurs propres tickets.
