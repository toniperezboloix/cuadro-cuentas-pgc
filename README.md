# Cuadro de cuentas PGC

App web para dominar el cuadro de cuentas del Plan General de Contabilidad español (PGC y PGC PYMES), pensada para el día a día de una gestoría con pymes y micropymes.

## Fuentes

- **PGC**: Real Decreto 1514/2007, versión consolidada del BOE (4ª parte: cuadro de cuentas; 5ª parte: definiciones y relaciones contables).
- **PGC PYMES**: Real Decreto 1515/2007, versión consolidada del BOE.

Los nombres de las cuentas son literales del BOE. Las descripciones, motivos de cargo y abono y ejemplos son redacción propia, basada en la 5ª parte.

## Estructura

```
index.html            Página única (Tailwind por CDN, sin compilación)
css/estilos.css       Ajustes mínimos de estilo
js/app.js             Arranque y enrutado por hash (#grupo-1, #cuenta-100…)
js/datos.js           Carga de data/grupo-N.json
js/buscador.js        Búsqueda sin tildes ni mayúsculas
js/texto.js           Normalización, escape HTML e importes
js/almacen.js         localStorage con try/catch
js/juego/             Lógica del juego: corrección, preguntas, repaso y estadísticas
js/asientos/          Lógica del modo asientos: operaciones, fichas y corrección
js/vistas/            Vistas: navegación, ficha, búsqueda, juego y asientos
data/grupo-N.json     Un archivo por grupo del cuadro de cuentas
```

## Formato de los datos

Cada `data/grupo-N.json` contiene `grupo`, `nombre`, `descripcion`, `fuentes`, `subgrupos` (`numero`, `nombre`, `pymes`) y `cuentas`. Cada cuenta tiene:

| Campo | Contenido |
|---|---|
| `numero` | Texto: "100", "1030"… |
| `nombre` | Literal del BOE |
| `subgrupo` | Dos primeras cifras |
| `descripcion` | Qué recoge la cuenta (redacción propia) |
| `naturaleza` | activo / pasivo / patrimonio neto / gasto / ingreso |
| `destino` | balance / PyG / ingresos y gastos en PN |
| `seCarga`, `seAbona` | Motivos de cargo y abono, según la 5ª parte |
| `ejemplo` | `operacion` + `asiento` (líneas con `cuenta`, `nombre`, `debe` o `haber`) |
| `relacionadas` | Números de cuentas relacionadas |
| `pymes` | `true` si la cuenta existe en el cuadro del PGC PYMES |

## Probar en local

Los JSON se cargan con `fetch`, así que hay que servir la carpeta (abrir `index.html` directamente no funciona):

```
python3 -m http.server 8000
# o: npx serve .
```

y abrir http://localhost:8000.

## Despliegue

Sitio estático en Vercel, con despliegue automático en cada push a `main`. No necesita configuración ni paso de compilación.

## Estado

- [x] Fase 1: estructura, consulta (navegación, ficha, buscador, filtro PYMES) y grupo 1
- [x] Grupos 2 a 9 (cuadro completo: 826 cuentas)
- [x] Fase 2: juego (nombre↔número, test o escrito, partida libre, fallos que vuelven a las 25 preguntas, rachas y estadísticas)
- [x] Fase 3: modo asientos (operaciones de los ejemplos, cuentas e importes al debe y al haber, fallos que vuelven a las 25)
