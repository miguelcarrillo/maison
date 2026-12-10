# Diseño visual — Fase 1 (v2)

Maqueta interactiva (privada): https://claude.ai/artifact/ASrzQTFvrCELWgmbenK76Q

Vistas: **Hoy** (calendario + bandeja + módulos futuros), **Cards**, **Capturas**, y modal de **captura rápida**. La tweak `showFuture` oculta/muestra las secciones de fases futuras.

## Reglas de diseño

1. **Calendario ≠ bandeja.** El calendario es un único panel con esquinas casi rectas (2–3 px), toolbar (mes, navegación), tira semanal y tres columnas separadas por líneas finas con guías horizontales. La bandeja es una lista compacta sobre fondo tintado y esquinas más suaves, con buscador.
2. **Color = prioridad, y solo prioridad.** Escala cálida propia (arena → terracota) que no se parece a ningún verde. Proyectos y áreas se identifican por **nombre e icono neutro** (carpeta = proyecto, cuadrado = área), nunca por color de relleno. La prioridad siempre lleva número (`P1`–`P5`).
3. **Card en calendario:** título 15 px/600, pill de prioridad grande y borde superior de 4 px con el color de prioridad. Única acción además del check: icono de "devolver a la bandeja".
4. **Tira semanal:** número del día y una etiqueta de conteo pequeña (sin indicadores adicionales: se probaron segmentos por franja y se descartaron por poco claros).
5. **Radios:** calendario 8 px, cards 6–7 px, botones y controles 4–6 px.
5. **Densidad:** filas de bandeja de ~44 px, cards de calendario ~70 px, listas con scroll interno cuando crecen.
6. **Buscadores** en Bandeja, Capturas y Cards (filtran en vivo).
7. **Secciones futuras:** "Próximamente" en la barra lateral (Olvidados F3, Chat F4, Estudio F5) y un slot punteado bajo el pomodoro (Olvidado hace tiempo F3). Preguntas y Pomodoro ya salieron de la maqueta en la Fase 2.

## Paleta

| Token | Hex | Uso |
|---|---|---|
| fondo | `#E9ECE2` | página |
| barra lateral | `#E1E6D8` | sidebar |
| bandeja | `#DDE4D2` | panel de bandeja |
| calendario | `#FBFBF8` / `#F0F3EA` | cuerpo / cabeceras |
| tinta | `#243028` | texto |
| tinta suave | `#5E6B61` | texto secundario |
| acento | `#5C7A62` | primario, día actual |
| acento suave | `#D5E0CE` | selección |

## Prioridad 1–5 (escala cálida)

| 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| `#E6D9B8` | `#E3C990` | `#DFB170` | `#D79463` | `#C9705F` |

Texto sobre estos fondos: `#1F1510`.

## Tipografía
Fraunces (títulos) + DM Sans (interfaz).

## Notas
- En la maqueta mover cards es por botones; en la extensión real será arrastrar y soltar.
- Los datos son de ejemplo.
