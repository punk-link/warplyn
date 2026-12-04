---
description: "Installez Warplyn, connectez l'assistance facultative par l'IA et examinez une première proposition de modification sur votre propre texte."
prev:
  text: "Sommaire du guide"
  link: "/"
next:
  text: "Installer Warplyn"
  link: "/installation"
---

# Obtenir une première révision utile

Commencez par un passage que vous avez écrit et un point précis à améliorer. Vous pouvez écrire dans Warplyn sans utiliser l'IA. Pour cette première séance de révision, connectez un fournisseur compatible et examinez une proposition.

## Installer Warplyn

Suivez le guide [Installer Warplyn](installation.md) pour Windows ou Linux. Téléchargez le programme d'installation depuis la page officielle des versions. Les programmes d'installation Windows ne sont pas signés. Lisez les explications du guide avant de poursuivre malgré un avertissement.

## Commencer sans l'IA {#start-without-ai}

Dans la **Bibliothèque d'articles**, choisissez **Nouvel article** et collez un passage que vous avez écrit. Donnez un nom à l'*article*. Vous pouvez aussi [charger un article depuis un fichier](article-files.md).

Warplyn enregistre un point de contrôle récupérable de votre *brouillon* pendant que vous écrivez. Choisissez **Enregistrer une version** pour conserver un état dans l'*historique des versions enregistrées*. Le point de contrôle et la *version enregistrée* ont des rôles différents. Vous pouvez continuer à écrire sans connecter de modèle.

## Connecter l'assistance facultative par l'IA

Vous avez besoin d'une connexion Internet et d'un compte avec accès API auprès d'un fournisseur compatible. Les frais d'API peuvent s'ajouter à un abonnement de chatbot. Lisez [Coûts des fournisseurs d'IA](provider-costs.md) avant d'envoyer des requêtes.

Ouvrez **Paramètres** → **Assistant IA**. Choisissez **Ajouter une clé API**, sélectionnez votre fournisseur, donnez un nom à la connexion et saisissez la clé API privée fournie par celui-ci. Actualisez la liste des modèles disponibles et choisissez un **Modèle par défaut**. Le guide [Fournisseurs et modèles d'IA](providers.md) explique comment vérifier la connexion, utiliser le trousseau Linux et configurer une variable d'environnement.

Quand vous demandez de l'aide à l'IA, le texte et le contexte nécessaires sont envoyés au fournisseur. Le stockage local ne rend pas une requête d'IA locale. Avant l'envoi, lisez l'avis dans le champ de saisie si votre texte est sensible.

Si la configuration échoue, vérifiez la connexion et l'accès API en suivant le guide du fournisseur. Vous pouvez reprendre votre rédaction pendant que vous résolvez le problème.

## Demander une révision ciblée {#ask-for-one-focused-revision}

Ouvrez votre *article* et sélectionnez un court passage. Dans le champ de saisie, précisez ce qui doit être amélioré et ce qui doit rester. Pour « Le fleuve au crépuscule », vous pourriez écrire :

> Améliore le rythme en conservant le point de vue d'Ana et l'atmosphère calme. N'ajoute aucun nouvel événement.

Adaptez la demande à votre texte, puis choisissez **Envoyer**. Pour une demande sur une sélection, Warplyn inclut le passage sélectionné et jusqu'à 500 caractères de chaque côté comme contexte en lecture seule. Seul le passage sélectionné peut être remplacé. Le guide [Assistant éditorial](editorial-assistant.md) explique la portée des requêtes et la confidentialité.

Vous n'avez besoin ni d'un profil de style ni d'une *compétence* personnalisée pour cette première séance.

## Comparer et décider

Quand le résultat est prêt, ouvrez **Examen des propositions** depuis la carte du résultat. Comparez **Original** et **Proposition**. Choisissez **Accepter** ou **Rejeter** pour chaque modification et retouchez le texte proposé au besoin. Si Warplyn ne peut pas séparer une *proposition* sans risque, examinez-la dans son ensemble.

Choisissez **Appliquer** après avoir décidé du sort de chaque modification. Le texte accepté crée une nouvelle *version enregistrée*. Si vous rejetez toutes les modifications, l'*article* reste inchangé et aucune *version enregistrée* n'est créée. Ouvrir une proposition ou marquer une décision ne modifie pas votre texte.

Pour voir chaque étape en images, suivez [Réviser un article avec l'IA et examiner chaque modification](revise-an-article-with-ai.md).

## Conserver le résultat et passer au passage suivant

Ouvrez l'**Historique des versions enregistrées** pour examiner les versions conservées. Restaurer une version antérieure ajoute une nouvelle *version enregistrée* et préserve l'historique intermédiaire. Configurez des [sauvegardes](backups-and-recovery.md) pour protéger votre espace de travail si vous perdez cet appareil ou s'il tombe en panne.

Un premier résultat utile est une modification que vous avez examinée et choisi de conserver. Si la proposition ne correspond pas à votre intention, rejetez-la ou renouvelez votre demande en la précisant. Une requête échouée ou annulée ne modifie pas l'*article*. Si une autre version rend une proposition obsolète, demandez-en une nouvelle.

Si vous vous surprenez à répéter les mêmes consignes, [créez votre méthode de rédaction](personal-editor.md). Commencez par une préférence ou une note liée à un passage. Ajoutez des *compétences* réutilisables quand une procédure devient utile pour plusieurs articles.
