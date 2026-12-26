import type { MessageId } from "../../messages.js";


export const settingsModelsMessages = {
    "settings.modelExecutionPolicy.title": "Exécution du modèle",
    "settings.modelExecutionPolicy.description": "Les limites du premier jeton et d'inactivité du flux s'appliquent à chaque appel de " +
        "modèle. Désactivé supprime cette limite pour les modèles locaux plus lents. La limite de " +
        "durée de requête de l'Assistant dans les paramètres d'IA s'applique toujours à toute la " +
        "requête, y compris aux nouvelles tentatives. Le nombre correspond aux tentatives après " +
        "l'appel initial ; seuls les appels sûrs peuvent être relancés, et ils peuvent entraîner " +
        "des frais. Un Retry-After du fournisseur supérieur au maximum arrête cette tentative. " +
        "Chaque connexion hérite des valeurs par défaut jusqu'à ce qu'un champ soit remplacé ; " +
        "choisissez Hériter des valeurs par défaut pour le réinitialiser.",
    "settings.modelExecutionPolicy.connections": "Exceptions par connexion",
    "settings.modelExecutionPolicy.connectionsHint": "Choisissez d'autres limites uniquement si le modèle d'une connexion en a besoin. Hériter " +
        "des valeurs par défaut réinitialise un champ.",
    "settings.modelExecutionPolicy.firstTokenTimeoutMs": "Délai du premier jeton",
    "settings.modelExecutionPolicy.firstTokenTimeoutMsHint": "Durée maximale en secondes avant la première sortie du modèle. Désactivé supprime cette " +
        "limite par appel.",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMs": "Délai d'inactivité du flux",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMsHint": "Durée maximale en secondes entre les mises à jour du flux. Désactivé autorise les pauses " +
        "des modèles locaux plus lents.",
    "settings.modelExecutionPolicy.maxRetries": "Nombre maximal de tentatives",
    "settings.modelExecutionPolicy.maxRetriesHint": "Tentatives supplémentaires après l'appel initial, de 0 à 5. Seuls les appels sûrs avant " +
        "toute sortie ou effet sont relancés ; chaque tentative peut entraîner des frais.",
    "settings.modelExecutionPolicy.maxRetryAfterMs": "Retry-After maximal",
    "settings.modelExecutionPolicy.maxRetryAfterMsHint": "Durée maximale de Retry-After du fournisseur acceptée par Warplyn. Une durée supérieure " +
        "arrête la tentative. La variation interne du délai reste automatique.",
    "settings.modelExecutionPolicy.inherit": "Hériter des valeurs par défaut",
    "settings.modelExecutionPolicy.off": "Désactivé",
    "settings.modelExecutionPolicy.seconds": "{count} s",
    "settings.modelExecutionPolicy.retryCount": "{count}",
    "settings.appModel": "Modèle de l’application",
    "settings.appModelHint": (
        "Utilisé pour les fonctionnalités de Warplyn telles que les résumés et les titres. S’il n’est pas défini, Warpl" +
        "yn utilise le modèle par défaut."
    ),
    "settings.useDefaultModel": "Modèle par défaut",
} satisfies Partial<Record<MessageId, string>>;

