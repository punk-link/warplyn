---
description: "Instala Warplyn, conecta la asistencia opcional de IA y revisa una primera propuesta de cambio en tu propio texto."
prev:
  text: "Índice de la guía"
  link: "/"
next:
  text: "Instalar Warplyn"
  link: "/installation"
---

# Obtén tu primera revisión útil

Empieza con un fragmento que hayas escrito y un aspecto que quieras mejorar. Puedes escribir en Warplyn sin IA. Para esta primera sesión editorial, conecta un proveedor compatible y revisa una propuesta.

## Instala Warplyn

Sigue la guía [Instalar Warplyn](installation.md) para Windows o Linux. Descarga el instalador desde la página oficial de versiones. Los instaladores de Windows no están firmados; lee la explicación de la guía de instalación antes de continuar tras una advertencia.

## Empieza sin IA {#start-without-ai}

En la **Biblioteca de artículos**, elige **Nuevo artículo** y pega un fragmento que hayas escrito. Ponle un nombre al *artículo*. También puedes [cargar un artículo desde un archivo](article-files.md).

Warplyn guarda un punto de control recuperable del *borrador* mientras escribes. Elige **Guardar versión** para conservar un momento en el *historial de versiones*. El punto de control y la *versión* guardada cumplen funciones distintas. Puedes seguir escribiendo sin conectar un modelo.

## Conecta la asistencia opcional de IA

Necesitas conexión a internet y una cuenta con acceso a la API de un proveedor compatible. Los cargos de la API pueden ser aparte de una suscripción de chat. Lee [Costos de proveedores de IA](provider-costs.md) antes de enviar solicitudes.

Abre **Configuración** → **Asistente de IA**. Elige **Añadir una clave de API**, selecciona tu proveedor, ponle un nombre a la conexión e introduce la clave privada que te dio el proveedor. Actualiza los modelos disponibles y elige un **Modelo predeterminado**. La guía [Proveedores y modelos de IA](providers.md) explica cómo comprobar la conexión, los requisitos del almacén de claves en Linux y la opción de usar una variable de entorno.

Cuando pides ayuda a la IA, el texto y el contexto pertinentes se envían al proveedor. El almacenamiento local no hace que una solicitud de IA sea local. Antes de enviar texto sensible, revisa el aviso del cuadro de entrada.

Si no consigues configurar la conexión, comprueba la conexión y el acceso a la API con la guía del proveedor. Puedes volver a escribir mientras resuelves el problema.

## Pide una revisión concreta {#ask-for-one-focused-revision}

Abre tu *artículo* y selecciona un fragmento corto. En el cuadro de entrada, explica qué quieres mejorar y qué debe conservarse. Para «El río al anochecer», podrías pedir:

> Mejora la fluidez, pero conserva el punto de vista de Ana y el tono tranquilo. No añadas hechos nuevos.

Adapta la solicitud a tu texto y elige **Enviar solicitud editorial**. Si la solicitud incluye una selección, Warplyn envía el fragmento seleccionado y hasta 500 caracteres a cada lado como contexto de solo lectura. Solo se puede reemplazar el fragmento seleccionado. Consulta [Asistente editorial](editorial-assistant.md) para conocer el alcance de las solicitudes y la privacidad.

Para esta primera sesión no necesitas un perfil de estilo ni una *habilidad* personalizada.

## Compara y decide

Cuando termine la solicitud, abre **Revisión de propuestas** desde el resultado. Compara **Original** y **Propuesto**. Elige **Aceptar** o **Rechazar** para cada cambio y, si hace falta, edita el texto propuesto. Si Warplyn no puede separar una *propuesta* de forma segura, revísala completa.

Cuando hayas decidido qué hacer con cada cambio, elige **Aplicar**. El texto aceptado crea una nueva *versión*. Si rechazas todos los cambios, el *artículo* queda igual y no se crea una *versión*. Abrir una propuesta o marcar una decisión no cambia por sí solo tu texto.

Para ver el proceso con capturas de pantalla, sigue [Revisar un artículo con IA y evaluar cada cambio](revise-an-article-with-ai.md).

## Guarda el resultado y prueba con otro fragmento

Abre el **Historial de versiones** para consultar las versiones guardadas. Restaurar una versión anterior añade otra *versión* y conserva las que se guardaron entre ambas. Configura las [copias de seguridad](backups-and-recovery.md) para proteger el espacio de trabajo si pierdes el dispositivo o deja de funcionar.

El primer resultado útil es un cambio que hayas revisado y elegido conservar. Si la propuesta no refleja tu intención, recházala o vuelve a pedirlo con una instrucción más específica. Una solicitud fallida o cancelada deja el *artículo* sin cambios. Si una nueva versión deja obsoleta una propuesta, solicita otra.

Si notas que repites las mismas instrucciones, [crea un flujo editorial personal](personal-editor.md). Empieza con una preferencia o una nota para un fragmento; añade *habilidades* reutilizables cuando un procedimiento te sirva para varios artículos.
