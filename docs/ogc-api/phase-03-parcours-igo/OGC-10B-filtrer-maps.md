# OGC-10B — Filtrer une couche Maps

**Dépôt :** `infra-geo-ouverte/igo2-lib` · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-10A](OGC-10A-filtrer-features-cql2.md), [OGC-10D](OGC-10D-construire-panneau-filtres.md), [OGC-07A](../phase-02-connecteurs/OGC-07A-afficher-maps.md), [OGC-07B](../phase-02-connecteurs/OGC-07B-interroger-maps.md), qualification du pilote Maps dans [OGC-01](../phase-00-cadrage/OGC-01-qualifier-pilotes.md) · [Vue d’ensemble](../README.md)

## Objectif

Offrir sur une couche Maps le panneau de filtres commun ([OGC-10D](OGC-10D-construire-panneau-filtres.md)) avec la variante CQL2 d’[OGC-10A](OGC-10A-filtrer-features-cql2.md), comme pour une couche WMS, lorsque le service permet de filtrer la carte. L’image, l’interrogation au clic et le tableau montrent alors le même sous-ensemble d’objets.

## Ce que prévoit la norme

[Maps 1.0](https://docs.ogc.org/is/20-058/20-058.html) ne définit aucun filtre par attribut. Elle ne prévoit que `datetime`, `subset` et la sélection de collections. Le § 6.1 indique que des parties futures préciseront comment filtrer, et la note 2 de l’annexe C.2.3 évoque une future partie fondée sur CQL2.

La classe « Filter » de [Features Part 3](https://docs.ogc.org/is/19-079r2/19-079r2.html) vise toutefois une API Web en général. Ses exigences 5 et 6 décrivent `filter` et `filter-lang` sur l’opération `GET` qui retourne des ressources, avec `/items` comme exemple. Un serveur peut donc déclarer ces paramètres sur une ressource de carte, dans sa définition d’API, sans que ce soit une conformité Maps.

## Scénario nominal

1. **Capacité.** La couche Maps est filtrable si les deux conditions suivantes sont réunies :
   - la définition d’API (`service-desc`) déclare `filter`, et `filter-lang` s’il y a lieu, sur l’opération de carte utilisée;
   - la collection Features associée ([OGC-07B](../phase-02-connecteurs/OGC-07B-interroger-maps.md)) est filtrable selon [OGC-10A](OGC-10A-filtrer-features-cql2.md).

   L’encodage est choisi dans l’`enum` de `filter-lang` des deux opérations.

2. **Construction.** Proposer les champs et opérateurs de la collection associée, lus dans ses `queryables`. Vérifier au cadrage que la carte et la collection utilisent les mêmes noms de propriétés.
3. **Application.** Envoyer la même expression résolue à la carte, ce qui demande une nouvelle image, et à la collection associée pour l’interrogation au clic et le tableau. Les deux couches partagent un seul `filterState` ([OGC-10](../phase-01-socle/OGC-10-definir-modele-filtres.md#règles-de-résolution)), comme une couche WMS et sa couche WFS liée ([OGC-10E](OGC-10E-refaire-filtres-ows.md)).
4. **Style.** Le filtre et le style restent indépendants : changer de style conserve le filtre.
5. **Carte multicollection.** Ne pas offrir de filtre dans le premier périmètre, sauf si la définition d’API précise à quelles collections il s’applique.

## Carte sans filtre déclaré

La couche n’est pas filtrable. Le bouton de filtre n’est pas offert, ou il indique la raison. Le clic et le tableau interrogent la collection associée sans filtre.

À décider avec le produit : proposer à la place d’afficher la collection Features associée comme couche Features filtrée ([OGC-04](../phase-02-connecteurs/OGC-04-afficher-features.md)). Le rendu devient alors client, avec un style IGO ou publié ([OGC-02](../phase-01-socle/OGC-02-decouvrir-services.md)), et ne correspond plus exactement à l’image du serveur.

## Critères d’acceptation

- [ ] Sur un pilote qui déclare `filter` sur la carte, appliquer un filtre met à jour l’image, l’interrogation au clic et le tableau avec le même sous-ensemble. Un objet exclu par le filtre n’est ni affiché ni retourné au clic.
- [ ] Effacer le filtre rétablit l’image et l’interrogation sans filtre. Changer de style conserve le filtre.
- [ ] Sur une carte sans filtre déclaré, ou qui combine plusieurs collections sans portée précisée, aucun filtre n’est présenté comme disponible; l’affichage et l’interrogation restent normaux.
- [ ] Un contexte enregistré avec un filtre sur une couche Maps se rouvre avec le même filtre sur la carte et sur la collection associée.
- [ ] Les couches WMS, leur paramètre `FILTER` et leur interrogation produisent les mêmes requêtes qu’avant ([OGC-10E](OGC-10E-refaire-filtres-ows.md)).

## Hors périmètre

Filtre propre à un fournisseur non déclaré dans la définition d’API; filtre par style ou par SLD; filtre temporel par `datetime`, ticket distinct au besoin.
