# OGC-02 — Découvrir les ressources et capacités des services OGC API

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 1 — Socle commun  
**Dépendances :** [OGC-01](../phase-00-cadrage/OGC-01-qualifier-pilotes.md), profil d’un premier pilote disponible · [Vue d’ensemble](../README.md)

## Objectif

Fournir aux connecteurs et au catalogue une découverte commune à partir de l’URL du service, sans dépendre des chemins usuels d’un fournisseur.

## Travaux

- Lire la page d’entrée et suivre les liens pertinents : conformité, collections, items, `queryables`, cartes, listes de tilesets et grilles. Utiliser la description OpenAPI lorsqu’elle est annoncée et nécessaire pour préciser le contrat.
- Résoudre chaque URL relative par rapport au document qui la publie. Sélectionner la représentation par relation et type de média; préserver les gabarits de tuiles et les liens de pagination fournis.
- Normaliser chaque `TileMatrixSet` dans un modèle commun réutilisable par les connecteurs raster et vectoriel : CRS, origine, résolutions, identifiants, dimensions et limites. Fournir la conversion commune vers la grille OpenLayers; OGC-05 et OGC-06 consomment ce helper sans dépendre l’un de l’autre.
- Exposer un profil de capacités par service et par ressource : modes utilisables, formats, projections, grilles, styles et extensions. Distinguer service inaccessible, ressource invalide et capacité non annoncée.
- Inclure les capacités de filtre dans ce profil : classes de conformité Features Part 3 et CQL2, encodages de l’`enum` de `filter-lang`, lien `queryables`, et paramètres `filter` que la définition d’API déclare sur les ressources de cartes. Elles sont utilisées par [OGC-10A](../phase-03-parcours-igo/OGC-10A-filtrer-features-cql2.md), [OGC-10B](../phase-03-parcours-igo/OGC-10B-filtrer-maps.md) et [OGC-10C](../phase-03-parcours-igo/OGC-10C-filtrer-tiles.md).
- Découvrir les styles d’une collection selon les règles ci-dessous, utilisées par [OGC-04](../phase-02-connecteurs/OGC-04-afficher-features.md), [OGC-05](../phase-02-connecteurs/OGC-05-afficher-tiles-raster.md), [OGC-06](../phase-02-connecteurs/OGC-06-afficher-tiles-vectorielles.md) et [OGC-07A](../phase-02-connecteurs/OGC-07A-afficher-maps.md).
- Utiliser la politique IGO d’authentification et de mandataire. Vérifier comment elle s’applique lorsque des liens ou redirections mènent vers une autre origine, y compris pour les chargements OpenLayers qui ne passent pas par le même client HTTP.

## Découverte des styles et des légendes

Le modèle vient d’[OGC API Styles](https://docs.ogc.org/DRAFTS/20-009.html), encore à l’état de brouillon (1.0.0-rc1); Maps 1.0 et Tiles 1.0, approuvées, y renvoient. Les styles listés pour une collection s’appliquent à toutes ses données (exigence 11) : la même liste sert aux objets Features, aux tuiles et aux cartes de la collection. S’en tenir à la liste et aux relations ci-dessous; ne pas dépendre des autres parties du brouillon.

### Scénario nominal

La description de la collection publie un lien `styles` vers la liste de ses styles. Chaque style de la liste publie au moins une feuille (`stylesheet`) avec son type de média (exigence 3). Le champ `default` est facultatif; s’il est présent, il désigne un style de la liste. Les liens `map` et `legend` d’un style viennent d’OGC API Maps (exigence 53 et recommandation 4A).

```json
{
  "default": "jour",
  "styles": [
    {
      "id": "jour",
      "title": "Style de jour",
      "links": [
        { "rel": "stylesheet", "type": "application/vnd.mapbox.style+json", "href": "https://exemple.org/api/collections/routes/styles/jour?f=mapbox" },
        { "rel": "http://www.opengis.net/def/rel/ogc/1.0/map", "type": "image/png", "href": "https://exemple.org/api/collections/routes/styles/jour/map" },
        { "rel": "http://www.opengis.net/def/rel/ogc/1.0/legend", "type": "image/png", "href": "https://exemple.org/api/collections/routes/styles/jour/legend" }
      ]
    }
  ]
}
```

### Mise en œuvre

1. **Repérer le lien.** Dans les liens de la collection, retenir celui dont la relation est `styles`. Comparer les relations avec une seule fonction, réutilisée pour `map`, `tilesets-map`, `tilesets-vector` et `legend`. Elle accepte l’URI de la norme (`http://www.opengis.net/def/rel/ogc/1.0/styles`), sa variante `https://` (la norme Maps écrit ses URI ainsi), la forme compacte `[ogc-rel:styles]` et la forme courte `styles`. Sans ce lien, la collection n’a pas de liste de styles : ne pas essayer un chemin `/styles`.
2. **Lire et valider la liste.** Exiger le tableau `styles` et, pour chaque style, `id` et `links`. Écarter un style sans identifiant ou sans lien, et ignorer un `default` qui ne désigne aucun style de la liste; signaler ces écarts.
3. **Normaliser.** Produire une `OgcApiStyleList` : l’identifiant par défaut, puis les styles dans l’ordre publié. Chaque style garde son `id`, son `title` (à défaut, son `id`) et ses liens : feuilles indexées par type de média, liens `map` par format d’image, `tilesets-map`, `legend`, `preview` et `describedby`. Un même type de média peut avoir plusieurs feuilles, par exemple une par grille de tuiles : les conserver toutes. Résoudre chaque URL relative par rapport à l’URL de la liste.
4. **Style par défaut.** Prendre, dans l’ordre, le style désigné par la configuration IGO, puis celui du champ `default`, puis le premier style de la liste. Un style configuré absent de la liste est signalé, et la règle se poursuit. Le fournisseur devrait publier `default`; s’il ne le fait pas, la configuration IGO doit préciser le style voulu.
5. **Suivre les liens, sans jamais les construire.** Choisir le lien du format pris en charge par le connecteur et le suivre tel qu’il est publié. L’URL d’une feuille, d’une carte ou d’une légende ne se déduit pas de l’identifiant du style : sa forme varie selon les serveurs. Un style qui ne publie aucun lien dans un format pris en charge par le connecteur n’est pas proposé.
6. **Légende.** Elle n’est pas requise. Conserver le lien `legend` du style et, pour la carte par défaut, celui de la collection. OGC API Styles ne définit pas de légende; IGO utilise ce lien pour tout type de couche lorsqu’il est publié.

Les variantes observées sur des serveurs de démonstration sont consignées dans [OGC-01](../phase-00-cadrage/OGC-01-qualifier-pilotes.md#observations-préliminaires-sur-des-serveurs-de-démonstration); elles alimentent les réponses de test.

Le modèle normalisé est un objet `{ default?: string, styles: OgcApiStyle[] }`. Chaque `OgcApiStyle` contient `id`, `title` et les liens résolus regroupés par relation et type de média; une relation peut contenir plusieurs liens. Les connecteurs sélectionnent uniquement les liens qu’ils savent utiliser. Ce contrat ne dépend pas du brouillon OGC API Styles au-delà des propriétés et relations décrites ici.

## Critères d’acceptation

- [ ] Un service de test avec des chemins non usuels et des liens relatifs imbriqués est découvert correctement sans concaténation de chemins.
- [ ] Des réponses de test couvrant les variantes permises produisent la même liste normalisée de styles : relations sous les quatre formes, liens relatifs, liste avec et sans `default`, `default` qui ne désigne aucun style, style sans format pris en charge et style publiant plusieurs feuilles du même type. Le style par défaut suit la règle commune.
- [ ] Parmi plusieurs représentations, le client sélectionne un format compatible; une capacité non démontrée n’est pas présentée comme disponible.
- [ ] Les erreurs de réseau, d’accès et de réponse invalide produisent des états distinguables; elles ne se transforment pas en liste vide présentée comme un succès.
- [ ] Une ressource sur une origine non autorisée ne reçoit pas les identifiants du service initial. Le parcours d’un service protégé autorisé reste fonctionnel.

## Validation prévue

Tests de contrat avec réponses déterministes et revue d’un parcours en navigateur pour les services public et protégé retenus. Ne pas modifier le `GetCapabilities` OWS dans ce ticket.
