# OGC-09B — Intégrer le tableau Features au portail IGO

**Dépôt :** `infra-geo-ouverte/igo2` · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-09A](OGC-09A-creer-tableau-features.md), parcours Features d’[OGC-08B](OGC-08B-activer-parcours-portail.md) · [Vue d’ensemble](../README.md)

## Objectif

Rendre utilisable le workspace Features dans le portail, dont plusieurs parcours reconnaissent explicitement les types de tableaux.

## Travaux

- Adapter l’ouverture, la visibilité, les événements de sélection et le panneau de résultats pour traiter le workspace Features. Préférer un contrat commun déjà disponible aux vérifications de classes ajoutées à plusieurs endroits.
- Intégrer les actions de lecture seule et les messages FR/EN pour les états définis par la bibliothèque. Vérifier la navigation au clavier et la présentation aux dimensions retenues pour les écrans mobiles et de bureau.
- Documenter un contexte d’exemple qui permet de basculer entre un workspace WFS et le workspace Features.

## Critères d’acceptation

- [ ] Depuis une couche Features, l’utilisateur ouvre le tableau, sélectionne un objet, le repère sur la carte et peut ouvrir son résultat lorsque l’interrogation est activée.
- [ ] Les options d’interrogation désactivées sont respectées, les états indiquent si les lignes sont partielles, et aucune édition n’est proposée.
- [ ] Le passage d’un workspace Features à un workspace WFS, puis le retour, ne conserve pas par erreur la sélection ou les actions de l’autre couche.
- [ ] Le parcours est testé dans le navigateur, au clavier et sur les tailles d’écran retenues.

## Hors périmètre

Réécriture de la gestion des workspaces du portail et développement du panneau de filtres, couvert par [OGC-10D](OGC-10D-construire-panneau-filtres.md) et [OGC-10A](OGC-10A-filtrer-features-cql2.md).
