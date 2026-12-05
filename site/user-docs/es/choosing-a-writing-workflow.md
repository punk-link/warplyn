---
description: "Compara flujos de trabajo de escritura con un cálculo reproducible del costo de la API."
---

# Elige cómo trabajar tus textos

Para las revisiones ocasionales, quizá te baste con tu editor y un chat de IA, si no te importa copiar fragmentos y comparar respuestas a mano. Un asistente por suscripción puede convenirte si sus funciones, su comodidad y su forma de cobro encajan con lo que necesitas. Warplyn reúne las propuestas, las versiones guardadas y tus instrucciones en el mismo lugar donde escribes. Necesitas instalar la aplicación y conectar un proveedor si quieres usar la IA.

Estas opciones se solapan. Esta guía no afirma que otras herramientas carezcan de historial, personalización o control editorial. Antes de cambiar, compáralas con tus propios fragmentos y tareas habituales.

## Un ejemplo de costos reproducible {#a-reproducible-cost-example}

Tarifas consultadas el 3 de diciembre de 2026. USD. Cálculo ilustrativo, no corresponde a una sesión medida de Warplyn ni recomienda un modelo.

Supongamos que escribes un *artículo* de unos 3.000 caracteres por semana. Haces entre 8 y 10 revisiones repartidas en 3 o 4 solicitudes al asistente sobre el artículo completo. En cuatro semanas son cuatro artículos y entre 12 y 16 solicitudes.

Para el cálculo, contamos 4.000 tokens de entrada y 1.000 de salida por solicitud, sumando todas las llamadas al modelo que requiera. Son cantidades de ejemplo, no consumo medido ni una conversión de los 3.000 caracteres. La entrada incluye instrucciones, texto, historial de conversación y otro contexto. Los tokens son unidades de texto, no palabras. Cada revisión no exige necesariamente una solicitud, y una solicitud puede requerir varias llamadas al modelo.

Con las tarifas estándar publicadas de [OpenAI GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna): 0,10 USD por millón de tokens de entrada sin caché y 0,50 USD por millón de tokens de salida:

| Componente | Cálculo | Costo |
| --- | --- | --- |
| Entrada | 12–16 × 4.000 ÷ 1.000.000 × 0,10 USD | 0,0048–0,0064 USD |
| Salida | 12–16 × 1.000 ÷ 1.000.000 × 0,50 USD | 0,006–0,008 USD |
| Total de tokens del modelo | Entrada + salida | 0,0108–0,0144 USD |

Con estas cantidades y tarifas, los tokens de cuatro artículos en cuatro semanas cuestan entre 1,1 y 1,4 centavos de dólar. En 52 semanas, 52 artículos y entre 156 y 208 solicitudes cuestan unos 0,14–0,19 USD. Son cálculos aproximados de edición, no mediciones de este proceso ni precios para generar un artículo. Los textos largos, más contexto y más solicitudes aumentan el consumo. Una solicitud puede proponer varios cambios o ninguno que quieras conservar.

El cálculo supone tarifas estándar de texto, sin descuentos por caché o procesamiento por lotes. La cantidad de salida usada en el cálculo incluye los tokens de razonamiento facturados, además de la respuesta visible. No incluye impuestos, conversión de moneda, pagos mínimos al proveedor, herramientas como la búsqueda web, reintentos, llamadas adicionales, recargos por región o nivel de procesamiento ni otros cargos. Consulta la disponibilidad y los precios actuales antes de elegir un modelo. Estas tarifas ilustran el cálculo, pero no indican si una revisión servirá para tu tarea.

Sustituye la cantidad de solicitudes, los tokens y las tarifas por tus propios datos. Las solicitudes frecuentes, un contexto más largo o los modelos más caros pueden superar el costo de una suscripción. Warplyn no exige una suscripción, pero tener una clave de API no reduce los precios del proveedor.

## Precios de suscripción como referencia

El 3 de diciembre de 2026, [Grammarly Pro](https://support.grammarly.com/hc/en-us/articles/115000090011-How-much-does-Grammarly-Pro-cost) indicaba un precio de 30 USD al mes o 144 USD al año, equivalente a 12 USD mensuales. [Sudowrite Hobby & Student](https://feedback.sudowrite.com/en/help/articles/2690807-what-plans-are-available) indicaba 19 USD mensuales o 10 USD al mes con pago anual. Los precios anuales requieren un compromiso por un año. Los precios regionales y los impuestos pueden variar.

Son precios de referencia, no paquetes con funciones equivalentes. Compara las tareas incluidas, los límites de uso, la comodidad y los resultados. Un cálculo bajo de tokens no demuestra por sí solo que cambiarte te ahorre dinero o produzca textos comparables.

## Prueba primero con un fragmento

Consulta [Reduce el costo de editar con IA](reduce-ai-costs.md) para ver cómo hacer solicitudes concretas, dar indicaciones breves y comparar modelos.

Configura los controles de presupuesto que ofrezca el proveedor, pide una revisión concreta y comprueba el uso en la cuenta del proveedor antes de ampliar el trabajo. Warplyn no aplica límites de gasto del proveedor. Consulta también [Costos de proveedores](provider-costs.md) y [Configurar un proveedor](providers.md).
