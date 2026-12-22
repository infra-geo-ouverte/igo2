# OGC-07A — Afficher une image dynamique OGC API Maps

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 2 — Connecteurs cartographiques  
**Dépendances :** [OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md), [OGC-03](../phase-01-socle/OGC-03-definir-identite-partage.md), profil Maps du pilote dans [OGC-01](../phase-00-cadrage/OGC-01-qualifier-pilotes.md); [socle de styles d’OGC-04](OGC-04-afficher-features.md#socle-de-styles-partagé) pour le choix de styles uniquement · [Vue d’ensemble](../README.md)

## Objectif

Offrir l’équivalent de l’affichage WMS (`GetMap`) : une carte rendue par le serveur pour la vue courante, dans un style choisi parmi ceux que publie le service. La couche est identifiée comme une couche Maps, et non comme une couche WMS ou un service de tuiles. L’interrogation est couverte par [OGC-07B](OGC-07B-interroger-maps.md).

## Travaux

- Utiliser la ressource de carte et un format d’image annoncés par le service. Enregistrer la source et l’associer au mécanisme de rendu d’images par emprise.
- Construire la requête en tenant compte de l’emprise, des dimensions de la vue, de la projection et des paramètres que le pilote a confirmés (`bbox`, `width`, `height`, `crs` ou `bbox-crs`, selon le profil). Aligner l’image obtenue avec la carte.
- Traiter redimensionnements et déplacements rapprochés : une image correspondant à une ancienne vue ne doit pas écraser la plus récente. Respecter les limites déclarées par le fournisseur et la politique d’accès IGO.
- Prendre en charge les options d’affichage équivalentes aux usages WMS retenus au cadrage, par exemple la transparence ou les limites d’échelle. N’envoyer que les paramètres annoncés par le service.
- Offrir les styles serveur et la légende selon la section suivante.
- Prévoir que la requête de carte puisse recevoir un filtre. Le filtrage de la couche est livré par [OGC-10B](../phase-03-parcours-igo/OGC-10B-filtrer-maps.md), car Maps 1.0 ne définit pas de filtre par attribut.

## Styles serveur et légende

Dans Maps, un style n’est pas un paramètre : chaque style a sa propre ressource de carte, `…/styles/{styleId}/map`. La norme indique que ce mécanisme remplace le paramètre `STYLES` de WMS 1.3. Changer de style revient donc à demander une autre URL, avec les mêmes paramètres d’emprise et de taille.

1. **Styles disponibles.** Partir de la liste normalisée d’[OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md). Retenir les styles qui publient un lien `map` (`…/rel/ogc/1.0/map`) dans un format d’image pris en charge, et suivre ce lien. La classe de conformité `styled-map` (`https://www.opengis.net/spec/ogcapi-maps-1/1.0/conf/styled-map`) impose ce lien pour chaque style (exigence 53).
2. **Collection sans liste de styles.** Utiliser le lien `map` de la collection, qui rend le style par défaut du serveur, et ne proposer aucun choix de style.
3. **Style par défaut.** Appliquer la règle commune d’[OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md) : configuration IGO, puis champ `default`, puis premier style de la liste. La carte de la collection, sans style, peut différer du premier style listé; elle ne sert qu’en l’absence de liste.
4. **Jamais de style non listé.** Ne demander que des styles présents dans la liste, même si la configuration en désigne un autre. Un serveur peut répondre à un style inconnu par la carte par défaut, avec un code 200 : une erreur de style passerait alors inaperçue.
5. **Sélecteur de styles IGO.** Raccorder le sélecteur commun d’[OGC-04](OGC-04-afficher-features.md#socle-de-styles-partagé) au changement de ressource de carte. Publier `legendOptions.stylesAvailable`, avec l’identifiant OGC comme `name` et le titre comme `title`, et initialiser le style courant avec le style par défaut résolu. Ne pas modifier le comportement WMS.
6. **Légende.** Elle n’est pas requise.
   - Utiliser le lien `legend` (`…/rel/ogc/1.0/legend`) du style courant ou, pour la carte par défaut, celui de la collection : la recommandation 4A de Maps les place à ces endroits.
   - N’envoyer `minScaleDenominator` et `maxScaleDenominator` (recommandation 4B, facultative) que si le pilote confirme les accepter; sans eux, la légende vaut pour toutes les échelles.
   - Sans lien publié ni légende configurée (`legendOptions.url`), n’afficher aucune légende, sans erreur.
   - Point d’extension : `getLegend(style, view)` de la source (`datasource/shared/datasources/datasource.ts:53`), que WMS surcharge pour `GetLegendGraphic` (`wms-datasource.ts:298`). Ne pas réutiliser `GetLegendGraphic`.

## Critères d’acceptation

- [ ] Sur le pilote, l’image reste correctement affichée après déplacement, zoom et redimensionnement dans les projections retenues.
- [ ] Les requêtes n’envoient que les paramètres admis; les projections, formats ou dimensions incompatibles déclenchent un état explicite.
- [ ] Le style par défaut suit la règle commune. L’utilisateur peut choisir un autre style listé; l’image et la légende se mettent alors à jour. Un style absent de la liste n’est jamais demandé, et un style configuré mais absent est signalé.
- [ ] Avec un lien de légende, la légende du style courant s’affiche; sans lien, la couche s’affiche sans légende ni erreur.
- [ ] Les options d’affichage retenues au cadrage se comportent comme pour une couche WMS équivalente dans un contexte de démonstration.
- [ ] Les paramètres et requêtes WMS existants restent inchangés, y compris le sélecteur de styles WMS et `GetLegendGraphic`. Une fonction Maps non prise en charge n’est pas présentée comme disponible.

## Écart avec le pilote

Maps fait partie du contrat de départ. Si le service pilote ne permet pas l’affichage requis, joindre les preuves et faire décider du changement de fournisseur, de la correction côté serveur ou de l’adaptation du périmètre. Ce blocage ne retarde ni Features ni Tiles. L’absence de liste de styles ou de légende n’est pas un écart bloquant : la carte par défaut s’affiche sans choix de style.
