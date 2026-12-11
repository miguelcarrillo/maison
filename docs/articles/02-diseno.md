---
title: "Construí mi propia página de inicio (2/3): diseñar en verde mate y reservar el color para la prioridad"
published: false
description: "Antes de programar, hice una maqueta interactiva y la iteré con feedback. Cuento qué pedí, qué cambié y las reglas de diseño que salieron de ahí."
tags: webdev, design, ux, buildinpublic
series: "Maison: una página de inicio personal"
---

En la [primera parte](./01-por-que-y-spec.md) conté el problema y por qué escribí un SPEC antes de programar. Antes de abrir el editor tenía una pregunta pendiente: **¿cómo se ve esto?** Una app que voy a mirar cada día tiene que ser serena. Así que diseñé antes de programar.

## El encargo visual

Pedí algo muy concreto: **colores mate, algo sereno, con algunos verdes**. Una página de inicio no es un panel de control para estresarse; es el lugar donde empieza el día.

Primero hice una maqueta interactiva (HTML) de las tres vistas de la Fase 1: **Hoy** (calendario + bandeja), **Cards** y **Capturas**, más el modal de captura rápida. Una maqueta navegable se evalúa mucho mejor que una imagen: puedes buscar, abrir una tarjeta, ver cómo respira la pantalla.

![Hoy, ya implementado](https://raw.githubusercontent.com/miguelcarrillo/maison/main/docs/screenshots/01-hoy.png)

## La primera vuelta de feedback

La paleta verde me gustó de inmediato y se quedó. Todo lo demás tuvo notas. Estas fueron las más útiles, tal como las dije:

1. **Las tarjetas y el calendario se parecían demasiado a la bandeja.** Quería que el calendario se leyera como *un solo panel* y la bandeja como *una lista aparte*. Solución: calendario con esquinas casi rectas, toolbar con mes y navegación, tira semanal y tres columnas separadas por líneas finas; bandeja como lista compacta sobre fondo tintado, con buscador.
2. **El título de la tarjeta, más grande; la prioridad, más llamativa.** Y un problema serio: **los colores de prioridad se confundían con los de proyectos y áreas.** Si todo tiene color, el color deja de significar algo.
3. **Menos texto en los botones.** "Devolver a la tarjeta" pasó a ser un icono.
4. **Más "tight" y con las secciones futuras visibles pero discretas.** Un "Próximamente" en la barra lateral y huecos punteados para lo que viene en otras fases: la pantalla ya anticipa el producto sin fingir que existe.
5. **Cajas de búsqueda** en Bandeja y Capturas (luego también en Cards).

Una nota fue una simple pregunta: *¿qué significan las líneas debajo de los días?* Eran segmentos que indicaban cuántas tarjetas había por franja. Si quien encarga la pantalla tiene que preguntar qué significa un elemento, ese elemento no se explica solo. **Se quitaron y quedó solo el número.** Ahora está escrito como regla: *se probaron segmentos por franja y se descartaron por poco claros*.

## Segunda vuelta: los detalles que importan

Dos notas más, y ambas acabaron mejorando el producto real, no solo la maqueta:

- **La búsqueda debe ignorar las tildes.** Buscando "como" no aparecía "Cómo". En español es obvio que un filtro debe tratarlos igual, y es de esas cosas que, si fallan, uno deja de confiar en la búsqueda. En el código se resuelve normalizando con NFD antes de comparar, y quedó como decisión D18.
- **Un poco más de `border-radius`** en tarjetas y calendario, ahora que la organización estaba más clara. Pequeño cambio, mucha diferencia en "calidez".

## Las reglas que quedaron

Esto es lo que quedó escrito en `docs/design/README.md` y que ahora gobierna cualquier pantalla nueva:

1. **Calendario ≠ bandeja.** Esquinas casi rectas y panel único frente a lista compacta y suave.
2. **Color = prioridad, y solo prioridad.** Una escala cálida propia (arena → terracota) que no se parece a ningún verde. Proyectos y áreas se identifican por **nombre e icono neutro**, nunca por relleno. Y la prioridad siempre lleva número (`P1`–`P5`), para no depender solo del color (accesibilidad básica).
3. **Cada tarjeta del calendario tiene una sola acción** además del check.
4. **Densidad controlada:** filas de ~44 px, tarjetas de ~70 px, scroll interno cuando una lista crece.
5. **Radios:** calendario 8 px, tarjetas 6–7 px, controles 4–6 px.

La paleta cabe en una tabla:

| Uso | Color |
|---|---|
| Fondo | `#E9ECE2` |
| Barra lateral | `#E1E6D8` |
| Tinta | `#243028` |
| Acento (primario, día actual) | `#5C7A62` |
| Prioridad 1 → 5 | `#E6D9B8` · `#E3C990` · `#DFB170` · `#D79463` · `#C9705F` |

Tipografía: **Fraunces** para los títulos (le da carácter de cuaderno) y **DM Sans** para la interfaz, ambas empaquetadas con la extensión.

## Por qué "color = prioridad" fue la mejor regla

Es la restricción que más me gusta de todo el diseño. Con un único significado para el color, un vistazo a la semana responde la pregunta importante ("¿dónde están mis P5?") sin leer nada. Y obliga a resolver lo demás con jerarquía tipográfica, espacio y orden, que envejece mejor que un arcoíris de etiquetas.

![Una página de proyecto: nombre, alcance, fecha y tarjetas](https://raw.githubusercontent.com/miguelcarrillo/maison/main/docs/screenshots/03-proyecto.png)

## Ajustes de diseño después de usarla unos días

Usar la app de verdad cambió tres detalles que en la maqueta no se notaban:

- **Prioridad de P5 a P1.** Los selectores mostraban P1…P5, pero en las listas manda lo más alto primero. Invertir el selector alinea lo que eliges con lo que ves.
- **Las tarjetas hechas ya no se tachan.** Marcar algo como *Hecha* terminó siendo también la forma de decir "esto es solo referencia, que no estorbe en la Bandeja". Un texto tachado se lee como "terminado y descartable"; atenuado, como "guardado". Mismo estado, mejor señal.
- **Etiquetas sin color.** La regla "color = prioridad" se mantuvo: las etiquetas son texto con su conteo, y se filtran escribiendo `#` en el buscador de Cards o con un clic en la fila de etiquetas.

También entró la **vista previa de markdown** y las **imágenes** en las notas. Para la interfaz fue lo más fácil de decidir: un conmutador *Editar | Vista previa* sobre el mismo recuadro y una imagen que se amplía con un clic.

![Vista previa de una nota con enlaces, lista e imagen](https://raw.githubusercontent.com/miguelcarrillo/maison/main/docs/screenshots/08-markdown-imagenes.png)

## Lo que aprendí

- **Diseñar antes de programar abarata el feedback.** Cambiar un radio en una maqueta cuesta segundos; cambiarlo después de construir lógica encima, no.
- **Cada color extra debe significar algo.** Si no significa nada, sobra.
- **Los "se parece a X" son señales de jerarquía rota.** Cuando el calendario y la bandeja se confundían, el problema no era el estilo, era que no se había decidido cuál de las dos cosas era el protagonista.
- Mantener el diseño como un documento (reglas + paleta) evita que cada pantalla nueva se invente su propio estilo.
- **El uso real corrige la maqueta.** Tres detalles pequeños salieron de usarla, no de mirarla.

En la [última parte](./03-construccion.md) paso a la construcción: Manifest V3, Svelte 5, Dexie, los bugs que me enseñaron algo y cómo probé una extensión sin abrirla a mano cada vez.
