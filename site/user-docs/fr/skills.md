---
description: "Créez et gérez des compétences réutilisables pour vos tâches d’écriture, puis consultez leurs versions enregistrées."
---

# Créer et gérer des compétences

Associez des procédures réutilisables à des consignes générales de style et à des notes propres à un passage dans une [méthode de rédaction personnelle](personal-editor.md).

Les *compétences* sont des consignes réutilisables que Warplyn conserve sur votre appareil au format Markdown. Elles indiquent à l’assistant quelles capacités éditoriales utiliser et dans quel ordre. Elles n’accordent aucun droit supplémentaire et ne modifient pas un *article*.

## Créer et gérer vos compétences

Si vous faites souvent la même tâche, décrivez-la à l’assistant avec vos propres mots et demandez-lui d’en faire une *compétence*. Précisez les règles à suivre ou les sources à consulter. Si une précision manquante risque de changer la *compétence*, l’assistant pose une courte question au lieu de deviner.

::: tip Exemple
Pour réviser une fiction dans le style d’une scène calme près d’une rivière, demandez : « Crée une *compétence* appelée “Révision phrase à phrase d’une fiction intimiste”. Raccourcis les phrases d’Ana en préservant sa voix, le cadre de la rivière et les événements de la scène. N’ajoute aucun détail ; signale plutôt les passages ambigus. » L’assistant peut réutiliser ces consignes lorsque vous demandez une révision phrase à phrase.
:::

[![Assistant éditorial de Warplyn avec une demande de création d’une compétence de révision phrase à phrase et Créateur de compétences sélectionné.](/images/skill-creator-example.png)](/images/skill-creator-example.png)

*Exemple de demande de création d’une compétence dans la zone de saisie. Connectez un fournisseur avant l’envoi.*

Après sa création, la *compétence* est immédiatement disponible pour les nouvelles demandes à l’assistant. La demande de création ne transmet pas le corps de votre *article* au modèle et ne modifie ni l’*article*, ni le *brouillon*, ni la *proposition*, ni la *version enregistrée*.

Chaque *compétence* créée possède un historique local et immuable de *versions de la compétence*. Cet historique est distinct de celui des *articles*. Vous pouvez aussi modifier directement le paquet Markdown local. Warplyn actualise le catalogue pour la prochaine demande. Supprimer son fichier `SKILL.md` retire la compétence de la liste des *compétences* disponibles.

Demandez à l’assistant de réviser ou de supprimer une *compétence* en indiquant son nom. L’assistant lit les instructions en place et, avant d’enregistrer les modifications, vérifie si le fichier a changé depuis cette lecture. Une révision conserve l’identifiant de la *compétence* et ajoute une nouvelle *version de la compétence*. La suppression rend la *compétence* indisponible pour les nouvelles demandes, mais conserve son historique.

Pour récupérer des instructions antérieures, demandez les *versions* de cette *compétence* et indiquez celle à restaurer. La restauration écrit une nouvelle version active et ajoute une autre *version de la compétence* à l’historique. Vous pouvez aussi restaurer de cette façon une *compétence* supprimée. Pour restaurer une *compétence*, envoyez une demande distincte. La restauration d’un point de contrôle de la conversation laisse les *compétences* telles quelles.
