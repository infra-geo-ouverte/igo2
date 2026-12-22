# OGC-08A — Intégrer OGC API au catalogue et à la restauration des contextes

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md), [OGC-03](../phase-01-socle/OGC-03-definir-identite-partage.md) et le connecteur du mode testé; en mode API, [OGC-03B](../phase-01-socle/OGC-03B-cataloguer-couches-api.md) pour le catalogue et [OGC-08C](OGC-08C-restaurer-contextes-api.md) pour la recette conjointe de sauvegarde. Commencer par le rendu Features d’[OGC-04](../phase-02-connecteurs/OGC-04-afficher-features.md) · [Vue d’ensemble](../README.md)

## Objectif

Relier la découverte et les connecteurs à l’outil d’ajout de couches : l’utilisateur choisit une collection et un mode de rendu, puis peut retrouver la couche après sauvegarde ou partage.

## Travaux

- Dans le catalogue, accepter l’URL d’un service OGC API et lister les collections ainsi que les modes et formats confirmés. Présenter un choix de grille lorsque plusieurs grilles utilisables sont offertes et que le contrat le prévoit. Ne pas modifier le parcours `GetCapabilities` OWS.
- Pour une couche Maps, créer l’association avec la ou les collections Features à interroger selon les règles d’[OGC-07B](../phase-02-connecteurs/OGC-07B-interroger-maps.md) : même collection proposée par défaut, choix explicite lorsque la carte combine plusieurs collections. Si aucune collection n’est associée, présenter la couche comme non interrogeable.
- Construire des options de couches conformes à OGC-03. Les utiliser dans le catalogue, lors de l’enregistrement du contexte et lors de la restauration d’un lien partagé. Lorsqu’une ressource n’existe plus, indiquer laquelle plutôt que supprimer silencieusement la couche.
- Recevoir les options OGC API pilotées dans `igo2-api` : options de couche et association Maps → Features. Aujourd’hui, `OptionsApiService` n’offre que `getWMSOptions` et `getArcgisRestOptions` (`igo2-lib/packages/geo/src/lib/datasource/shared/options/options-api.service.ts:37` et `:66`), appelés seulement si `optionsFromApi` est vrai (`datasource/shared/datasource.service.ts:196-202` pour WMS). Ajouter les types OGC API à ce service et à `GET /layers/options` ([OGC-03B](../phase-01-socle/OGC-03B-cataloguer-couches-api.md)). La lecture de `filterDefinition` est ajoutée avec la validation et le stockage des filtres d’[OGC-10F](OGC-10F-stocker-filtres-api.md); elle ne bloque pas le premier parcours de catalogue et de restauration.
- Ajouter les types OGC API à la recherche de couches. Le champ `format` de `ILayerDataSource`, qui décrit les propriétés d’un résultat, n’accepte que `wms` et `wfs` (`igo2-lib/packages/geo/src/lib/search/shared/sources/ilayer.interfaces.ts:25`), et `computeLayerOptions` (`search/shared/sources/ilayer.ts:363-381`) place le nom de couche dans `params.LAYERS` pour WMS ou dans `layer` sinon. `GET /layers/search` d’`igo2-api` renvoie le type de la couche dans `format`.
- En mode statique, vérifier le chargement des options de couche depuis le fichier de contexte déployé par l’assembleur. Ce fichier n’est pas une sauvegarde de l’état de l’usager.
- Prévoir les messages FR/EN pour accès refusé, service inaccessible, format ou projection incompatibles et absence de mode compatible. Ne pas mélanger le catalogue de service avec l’indexation iCherche.
- Fournir au portail un exemple de configuration par mode livré et documenter les propriétés qui sont ou non partagées.

## Critères d’acceptation

- [ ] Le catalogue ajoute une collection valide sans que l’utilisateur renseigne lui-même l’URL de ses items, de son image ou de ses tuiles.
- [ ] En mode API, un contexte sauvegardé recrée la bonne source et la bonne variante. En mode statique, le fichier de contexte déployé charge la source et la variante configurées. Un lien partagé recrée la source et la variante sans réutiliser d’état en mémoire.
- [ ] Une carte mixte conserve l’ordre et la visibilité des couches selon les règles de sauvegarde existantes. Les anciens contextes et liens pris en charge restent utilisables.
- [ ] Les critères sont rejoués pour chaque mode livré. Pour Maps, l’association avec la collection interrogée est aussi restaurée. Un retard de Maps ne bloque pas la validation de Features ou de Tiles.

## Relais

Le parcours d’intégration de la bibliothèque précède la recette dans le portail, couverte par [OGC-08B](OGC-08B-activer-parcours-portail.md). L’enregistrement et la restauration des contextes côté `igo2-api` sont couverts par [OGC-08C](OGC-08C-restaurer-contextes-api.md).
