---
description: "Installez Warplyn, connectez l'assistance facultative par l'IA et examinez une première proposition de modification sur votre propre texte."
prev:
  text: "Sommaire du guide"
  link: "/fr/"
next:
  text: "Installer Warplyn"
  link: "/fr/installation"
---

# Examiner une première proposition de révision

Choisissez un passage que vous avez écrit et un point à améliorer. Vous pouvez écrire dans Warplyn sans IA. Ce guide vous montre comment connecter un fournisseur compatible, demander une révision et examiner les modifications proposées.

## Installer Warplyn

Suivez le guide [Installer Warplyn](installation.md) pour Windows ou Linux. Téléchargez le programme d'installation depuis la page officielle des versions. Les programmes d'installation Windows ne sont pas signés. Lisez les explications du guide avant de poursuivre malgré un avertissement.

## Commencer sans l'IA {#start-without-ai}

Dans la **Bibliothèque d'articles**, choisissez **Nouvel article** et collez un passage que vous avez écrit. Donnez un nom à l'*article*. Vous pouvez aussi [charger un article depuis un fichier](article-files.md).

Pendant que vous écrivez, Warplyn actualise un point de contrôle du *brouillon* pour permettre sa récupération. Choisissez **Enregistrer une version** pour garder un état précis dans l'*historique des versions enregistrées*. Le point de contrôle permet de retrouver le travail en cours, les *versions enregistrées* de revenir à des états antérieurs. Les deux fonctionnent sans connexion à l'IA.

## Connecter l'assistance facultative par l'IA {#connect-optional-ai-assistance}

Warplyn est gratuit. Pour utiliser l’IA, vous le connectez à un service distinct, appelé fournisseur. La connexion API permet à Warplyn de lui demander de l’aide directement, sans copier votre texte dans son assistant en ligne. Ces demandes nécessitent internet.

### Première connexion à un fournisseur d’IA

Un seul fournisseur et un seul modèle suffisent pour votre première révision. Les étapes ci-dessous prennent OpenAI comme exemple concret ; vous pouvez choisir un autre fournisseur compatible. Gardez le Profil de style, les Compétences et les modèles par tâche pour plus tard. Aucune programmation ni commande de terminal n’est nécessaire.

1. **Ouvrez un compte API.** Si vous avez déjà accès à l’API d’un fournisseur compatible, utilisez-le. Sinon, connectez-vous ou créez un compte sur la [plateforme API d’OpenAI](https://platform.openai.com/). Vous n’avez pas besoin de plusieurs comptes.
2. **Vérifiez les frais avant d’envoyer du texte.** Ouvrez la [facturation API](https://platform.openai.com/account/billing/overview) pour vérifier vos crédits, les tarifs actuels et les éventuelles conditions de paiement. Un abonnement à l’assistant en ligne peut ne pas inclure l’API ; vérifiez si votre formule propose des crédits à activer. Si possible, fixez une petite limite de dépenses ou une alerte. Warplyn ne fait pas respecter cette limite. Voir [Coûts des fournisseurs d’IA](provider-costs.md).
3. **Créez une clé API.** Ouvrez [Clés API](https://platform.openai.com/api-keys) et créez une clé. C’est un code d’accès privé, pas le mot de passe de votre compte. Copiez-la pour l’étape suivante. Ne la collez pas dans un article ni dans un message à l’assistant.
4. **Connectez-la dans Warplyn.** Ouvrez **Paramètres** → **Assistant IA** → **Ajouter une clé API**. Choisissez le même fournisseur, nommez la connexion et saisissez la clé.
5. **Choisissez un premier modèle.** Sélectionnez **Actualiser**, puis un **Modèle par défaut**. Avec OpenAI, commencez par **GPT-6 Luna** s’il figure dans la liste de votre compte ([détails et tarif actuel](https://developers.openai.com/api/docs/models/gpt-6-luna)). Avec un autre fournisseur, choisissez un modèle de texte d’un coût comparable. Testez une courte révision avant de payer pour un modèle plus puissant. La disponibilité et les opérations prises en charge varient selon le modèle.

Une clé API ne garantit pas à elle seule l’activation de la facturation ou l’accès à un modèle. En cas d’échec, vérifiez d’abord ces deux points dans votre compte fournisseur. Pour les tests de connexion, le trousseau Linux et les autres options, consultez [Fournisseurs et modèles d’IA](providers.md).

Les demandes d’IA envoient le texte et le contexte nécessaires au fournisseur choisi, même si vos articles sont stockés localement. Lisez l’avis du champ de saisie avant d’envoyer un texte confidentiel. Vous pouvez continuer à écrire pendant que vous résolvez un problème de configuration.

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

Si la proposition ne correspond pas à votre intention, rejetez-la ou reformulez votre demande avec des consignes plus précises. Une requête échouée ou annulée ne modifie pas l'*article*. Si une nouvelle version rend la proposition obsolète, demandez-en une autre.

Si vous vous surprenez à répéter les mêmes consignes, [créez votre méthode de rédaction](personal-editor.md). Commencez par une préférence ou une note liée à un passage. Ajoutez des *compétences* réutilisables quand une procédure devient utile pour plusieurs articles.
