# OGC-08B — Activer et vérifier le parcours OGC API dans le portail IGO

**Dépôt :** `infra-geo-ouverte/igo2` · **Phase :** 3 — Parcours IGO  
**Dépendances :** [OGC-08A](OGC-08A-integrer-catalogue-contextes.md) pour le connecteur testé; [OGC-08C](OGC-08C-restaurer-contextes-api.md) uniquement pour la recette de sauvegarde et de réouverture en mode API · [Vue d’ensemble](../README.md)

## Objectif

Valider dans l’application le premier parcours complet : ajouter une collection, l’utiliser dans une carte mixte puis la retrouver dans une nouvelle session.

## Travaux

- Intégrer la version correspondante d’`igo2-lib` et activer les options du portail nécessaires. Fournir un contexte de démonstration reproductible en FR/EN, sans secret ni dépendance à un compte personnel.
- Tester avec une couche WMS et une couche WFS de référence, puis ajouter Features depuis une URL de service et rouvrir le lien partagé dans une session de navigateur neuve. Pour les contextes, charger le JSON déployé en mode statique; en mode API seulement, sauvegarder et rouvrir le contexte avec OGC-08C.
- Réutiliser le parcours pour Tiles raster, Tiles vectorielles et Maps à mesure qu’ils sont livrés. Pour Maps, vérifier aussi l’interrogation par clic dans le panneau de résultats du portail, comme pour une couche WMS. Suivre séparément une éventuelle intégration iCherche : la recherche indexée n’est pas une condition implicite pour l’ajout direct.

## Critères d’acceptation

- [ ] En mode API, un contexte enregistré est rouvert dans une session neuve. En mode statique, le contexte JSON déployé est chargé sans sauvegarde utilisateur. À part, un lien partagé restaure la collection et les réglages qui font partie du format; les couches WMS et WFS restent utilisables.
- [ ] Les anciens liens déjà pris en charge rétablissent le même état qu’avant. Les couches OWS non prises en charge par le format des liens restent restaurables depuis leur contexte.
- [ ] Un service indisponible ou protégé est présenté correctement; les paramètres enregistrés ou partagés ne contiennent aucun identifiant d’accès.
- [ ] Le contexte d’exemple et le test sont documentés et rejouables. Les modes non livrés ne sont pas annoncés comme disponibles.

## Premier jalon

Valider le jalon Features statique sans attendre l’API, les autres connecteurs, le tableau ni le filtrage CQL2. Valider séparément le jalon Features en mode API avec OGC-08A et OGC-08C. Couvrir Tiles et Maps à leur livraison.
