---
description: "Instala Warplyn, conecta la asistencia opcional de IA y revisa una primera propuesta de cambio en tu propio texto."
prev:
  text: "Índice de la guía"
  link: "/es/"
next:
  text: "Instalar Warplyn"
  link: "/es/installation"
---

# Revisa tu primer texto con IA

Elige un fragmento que hayas escrito y algo que quieras mejorar. En Warplyn puedes escribir sin IA. Esta guía te muestra cómo conectar un proveedor compatible, pedir una revisión y evaluar los cambios.

## Instala Warplyn

Sigue la guía [Instalar Warplyn](installation.md) para Windows o Linux. Descarga el instalador desde la página oficial de versiones. Los instaladores de Windows no están firmados; lee la explicación de la guía de instalación antes de continuar tras una advertencia.

## Empieza sin IA {#start-without-ai}

En la **Biblioteca de artículos**, elige **Nuevo artículo** y pega un fragmento que hayas escrito. Ponle un nombre al *artículo*. También puedes [cargar un artículo desde un archivo](article-files.md).

Mientras escribes, Warplyn actualiza un punto de control del *borrador* para que puedas recuperarlo. Elige **Guardar versión** cuando quieras conservar un estado concreto en el *historial de versiones*. El punto de control recupera el trabajo en curso; las *versiones* guardadas te permiten volver a estados anteriores. Ninguno requiere conexión con la IA.

## Conecta la asistencia opcional de IA {#connect-optional-ai-assistance}

Warplyn es gratis. Para usar IA, lo conectas a un servicio independiente, llamado proveedor. La conexión API permite que Warplyn le pida ayuda directamente, sin que tengas que copiar texto a su asistente en línea. Estas solicitudes necesitan internet.

### ¿Primera vez con un proveedor de IA?

Para tu primera revisión solo necesitas un proveedor y un modelo. Estos pasos usan OpenAI como ejemplo concreto; puedes elegir otro proveedor compatible. Deja el Perfil de estilo, las Habilidades y los modelos por tarea para más adelante. No necesitas programar ni usar la terminal.

1. **Abre una cuenta API.** Si ya tienes acceso a la API de un proveedor compatible, úsalo. Si no, inicia sesión o crea una cuenta en la [plataforma API de OpenAI](https://platform.openai.com/). No necesitas cuentas en varios servicios.
2. **Comprueba los costes antes de enviar texto.** Abre [Facturación de la API](https://platform.openai.com/account/billing/overview) y revisa tus créditos, los precios actuales y los requisitos de pago. Una suscripción al asistente en línea puede no incluir la API; comprueba si tu plan ofrece créditos que debas activar. Si existe la opción, configura un límite pequeño de gasto o una alerta. Warplyn no aplica ese límite. Consulta [Costes de los proveedores de IA](provider-costs.md).
3. **Crea una clave API.** Abre [Claves API](https://platform.openai.com/api-keys) y crea una. Es un código de acceso privado, no la contraseña de tu cuenta. Cópiala para el siguiente paso. No la pegues en un artículo ni en un mensaje al asistente.
4. **Conéctala en Warplyn.** Abre **Configuración** → **Asistente de IA** → **Añadir una clave de API**. Elige el mismo proveedor, pon un nombre a la conexión e introduce la clave.
5. **Elige tu primer modelo.** Selecciona **Actualizar modelos** y después un **Modelo predeterminado**. Con OpenAI, empieza con **GPT-6 Luna** si aparece en la lista de tu cuenta ([detalles y precio actual](https://developers.openai.com/api/docs/models/gpt-6-luna)). Con otro proveedor, elige un modelo de texto de coste similar. Prueba una revisión breve antes de pagar por un modelo más potente. La disponibilidad y las operaciones compatibles dependen del modelo.

Tener una clave API no garantiza que la facturación o el acceso a un modelo estén habilitados. Si falla una solicitud, comprueba primero ambas cosas en tu cuenta del proveedor. Para las comprobaciones de conexión, el llavero de Linux y otras opciones, consulta [Proveedores y modelos de IA](providers.md).

Las solicitudes de IA envían el texto y el contexto necesarios al proveedor elegido, aunque tus artículos se guarden localmente. Lee el aviso del cuadro de entrada antes de enviar contenido confidencial. Puedes seguir escribiendo mientras resuelves cualquier problema de configuración.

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

Si la propuesta no refleja lo que querías, recházala o vuelve a pedir la revisión con una instrucción más precisa. Las solicitudes fallidas o canceladas no cambian el *artículo*. Si guardas otra versión y la propuesta queda obsoleta, solicita una nueva.

Si notas que repites las mismas instrucciones, [crea un flujo editorial personal](personal-editor.md). Empieza con una preferencia o una nota para un fragmento; añade *habilidades* reutilizables cuando un procedimiento te sirva para varios artículos.
