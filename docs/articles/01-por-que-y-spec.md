---
title: "Construí mi propia página de inicio (1/3): la necesidad y por qué empecé por un SPEC"
published: false
description: "Maison es una extensión de Chrome que reemplaza la pestaña nueva. Cuento el problema real, los referentes, las restricciones y cómo pasé de una lluvia de ideas a un documento que manda sobre el código."
tags: webdev, productivity, chrome, buildinpublic
series: "Maison: una página de inicio personal"
---

Cada día empiezo en el mismo sitio: una pestaña nueva en Chrome. Durante años fue una página vacía con un buscador, y todo lo que de verdad importaba (qué tengo que hacer hoy, qué estaba leyendo, qué pregunta me quedó pendiente) vivía repartido en cuatro herramientas distintas. Esta serie cuenta cómo estoy construyendo **Maison**, una extensión de Chrome que reemplaza esa pestaña y se convierte en mi punto de entrada diario.

El código está en [github.com/miguelcarrillo/maison](https://github.com/miguelcarrillo/maison). Esta primera parte no tiene código: trata de **la necesidad, los referentes, las restricciones y la decisión de escribir un SPEC antes de programar**.

![Maison: la vista de Hoy](https://raw.githubusercontent.com/miguelcarrillo/maison/main/docs/screenshots/01-hoy.png)

## El problema real

No empecé con "quiero hacer una extensión". Empecé con cosas que me molestaban:

1. **No uso calendario.** Los calendarios exigen crear eventos con anticipación y con hora. Yo no lo hago. Lo que sí quería era una *vista de pájaro*: ver mi semana por partes del día y decidir qué cabe, sin ponerle hora a todo.
2. **Dejo que las cosas se vayan quedando olvidadas.** Cuando me enfoco en algo, lo demás se desvanece. No es falta de voluntad, es que ningún sistema me lo recordaba.
3. **Capturar cuesta demasiado.** Una idea que tarda más de unos segundos en guardarse es una idea que se pierde.

Mi primera lista de ideas era enorme: tarjetas con metadata al estilo Trello, notas enlazadas como en Obsidian, guardar pestañas como OneTab, pomodoro, una sección de preguntas, un módulo de estudio, sincronización, un asistente con IA, incluso una página HTML generada cada día. Muchas ideas, ninguna terminada.

## Los referentes (y qué tomé de cada uno)

| Referente | Qué tomé | Qué dejé |
|---|---|---|
| **Trello** | Tarjetas con metadata: prioridad, etiquetas, fechas | Tableros por columnas: la pregunta que quiero responder es "¿qué hago hoy?", no "¿en qué estado está?" |
| **Obsidian** | Notas en markdown, enlaces `[[...]]` y backlinks | El grafo y los plugins; no quiero un segundo editor |
| **OneTab** | Guardar todas las pestañas de una ventana en un clic | Las listas sueltas: las agrupo por *sesión de captura* |
| **P.A.R.A.** (Tiago Forte) | Organizar por proyectos y áreas | Recursos como pestaña propia: ya son tarjetas y capturas |
| **Pomodoro** | Bloques de enfoque de 25 min | El contador "vivo": el mío se calcula con marcas de tiempo |

## Las restricciones (me ayudaron más de lo que pensé)

- **Una extensión de Chrome, no una app de escritorio.** Es lo más práctico: la pestaña nueva ya es mi punto de entrada.
- **Un solo computador, por ahora.** Así que **sin sincronización** en las primeras fases. Probar un tiempo antes de resolver lo difícil.
- **Local-first.** Sin cuentas ni servidores: los datos viven en IndexedDB.
- **Markdown como salida.** Quería que mis datos pudieran salir a archivos `.md` legibles en Obsidian y, a futuro, sincronizarse con algo tan simple como un repositorio.
- **Sin red.** Las fuentes van empaquetadas; la extensión no hace peticiones externas.
- **Usable antes que completo.** Cada fase tiene que terminar en algo que use todos los días.

## El paso que cambió el proyecto: un SPEC antes del código

Con tantas ideas, el riesgo era empezar a programar la más divertida. Así que antes de escribir una línea, fijamos un **SPEC.md como fuente de verdad**, con una regla estricta: *ningún cambio de alcance, de modelo de datos o de fases se implementa sin reflejarse primero allí*.

Un SPEC no es burocracia cuando trabajas solo; es la forma de que el "yo de dentro de tres semanas" entienda por qué tomaste una decisión. El mío tiene cinco partes: propósito, principios, fases, modelo de datos y un **registro de decisiones numerado** (ya va por la D27).

### Las fases

| Fase | Contenido |
|---|---|
| 0 | Spike técnico: demostrar que la extensión carga, guarda y reemplaza la pestaña |
| 1 | Capturar y planear: tarjetas, Bandeja, calendario por franjas, captura rápida, mini-OneTab, recordatorios, copias |
| 2 | Sistema de conocimiento: P.A.R.A., enlaces y backlinks, campos personalizados, preguntas, pomodoro |
| 3 | Priorización y memoria: recordatorio de olvidados, prioridad calculada, árbol, sincronización |
| 4–5 | Asistente con IA y módulo de estudio |

Sacar cosas del alcance fue tan importante como meterlas: la IA, el estudio y la sincronización se quedaron para después, a propósito.

## Las decisiones que más pesan

Estas cuatro marcaron todo lo que vino después:

**1. Una sola entidad: `Card`.** Una tarea, una nota, una pregunta y un enlace guardado son la misma cosa con distinto `type`. Así todo se busca, se planifica y se enlaza igual, y no hay que mantener cuatro modelos.

**2. El calendario no tiene eventos.** Planificar es ponerle a una tarjeta un día (`plannedDate`) y, si quieres, una parte del día (`dayPart`: mañana, tarde, noche). No hay entidad `Event`. Si algún día necesito horas exactas, se añade como extensión compatible.

**3. Lo no hecho vuelve.** Una tarjeta planificada para un día que ya pasó y que no se marcó como hecha reaparece en la Bandeja, marcada como *pendiente del día X*. Nada se pierde en silencio, que era justo el problema 2.

**4. Captura por sesión.** Cada clic en el icono de la extensión guarda las pestañas de la ventana como una sesión. Cuesta poco más que una lista suelta y da contexto ("lo que estaba leyendo el jueves").

Y una más, que parece menor y no lo es: **guardar `touchedAt` desde el día uno**, la fecha de la última vez que toqué cada tarjeta, aunque el recordatorio de olvidados sea de la Fase 3. Los datos que no se registran hoy no se pueden recuperar mañana.

## Lo que aprendí en esta etapa

- Las restricciones no estorban: "un solo computador" me ahorró semanas de diseño de sincronización que quizá nunca necesite.
- Un registro de decisiones evita discutir dos veces lo mismo, incluso con uno mismo.
- Preparar el modelo para el futuro (campos de árbol, prioridad calculada, olvido) sin construir su interfaz es barato y evita migraciones dolorosas.
- Tener *una sola entidad* se pagó pronto. Cuando necesité tarjetas de pura referencia (colecciones de citas o enlaces que no deben salir de la Bandeja), no hizo falta un tipo nuevo: marcarlas como *Hecha* ya las saca de ahí. **Antes de añadir una función, mira si algo que ya existe resuelve el caso.**

En la [siguiente parte](./02-diseno.md) cuento cómo diseñé la interfaz antes de programarla, y por qué el color se reserva para una sola cosa.
