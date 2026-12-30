# CartIntent

### E-commerce inteligente · Búsqueda semántica y recomendaciones contextuales

**No se trata únicamente de encontrar un producto, sino de entender qué complementa la compra.**

CartIntent es un MVP Full Stack de comercio electrónico que integra un motor de recomendaciones contextuales con una tienda funcional. Combina reglas comerciales, intención de compra y similitud vectorial para ayudar a descubrir productos complementarios, con el objetivo de favorecer la venta cruzada y potencialmente aumentar el ticket promedio.

**React · TypeScript · Node.js · Express · PostgreSQL + pgvector · Transformers.js · Docker · Playwright**

| Catálogo demo | Intenciones | Pruebas aprobadas | Fallos finales |
| :---: | :---: | :---: | :---: |
| **500 productos** | **50** | **1.149** | **0** |

## Demostración funcional

[![CartIntent: e-commerce inteligente, búsqueda semántica y recomendaciones. Ver video demostrativo](docs/images/demo-cover.png)](https://youtu.be/HgbSmLWZm3g)

**[▶ Ver demostración completa en YouTube — aproximadamente 4 minutos](https://youtu.be/HgbSmLWZm3g)**

La imagen anterior es la portada ilustrativa del video. Las capturas de las secciones siguientes pertenecen a la aplicación funcionando.

[Instalación](#instalación-y-arranque) · [Funcionalidades](#funcionalidades) · [Arquitectura](#arquitectura) · [Pruebas y calidad](#pruebas-y-calidad) · [Cumplimiento del reto](#cumplimiento-del-reto-técnico) · [Documentación](#documentación)

## El problema y la solución

Una recomendación de productos similares puede ayudar a comparar opciones, pero no necesariamente a completar una compra. Por ejemplo, alguien que compra avena podría necesitar leche, fruta o arándanos; quien consulta un portátil podría beneficiarse de un ratón compatible con ese contexto comercial.

**CartIntent distingue la intención de búsqueda de la intención de compra:**

- La búsqueda ayuda a encontrar lo que la persona está buscando.
- Las recomendaciones ayudan a descubrir qué otros productos pueden complementar su selección.
- El carrito compartible permite recuperar y continuar una selección comercial desde un enlace.

La diferencia es que el recomendador no se limita a comparar nombres o proximidad vectorial: utiliza relaciones de complementariedad y evidencia del contexto. Cuando no encuentra sugerencias pertinentes, puede devolver una lista vacía.

![Recomendación de queso mozzarella como complemento del pan en un carrito de CartIntent](docs/images/recommendations.png)

> La aplicación demuestra el funcionamiento del enfoque. El incremento del ticket promedio y de la conversión son hipótesis comerciales, no resultados medidos.

## Funcionalidades

### Catálogo completo y navegación flexible

Explora productos de múltiples departamentos mediante filtros dinámicos, contador de resultados, páginas de 20 productos, ordenamiento por precio o nombre y vistas en cuadrícula o lista. Los filtros de color y talla aparecen cuando aplican al conjunto de productos.

![Catálogo de CartIntent en escritorio con 500 resultados y controles de exploración](docs/images/catalog.png)

### Búsqueda híbrida y autocompletado

- Búsqueda léxica en español combinada con información semántica y sinónimos.
- Autocompletado de productos en tarjetas compactas con desplazamiento horizontal.
- Acción directa para agregar productos al carrito o elegir variantes.
- Debounce, cancelación de solicitudes obsoletas y estados de carga, error y vacío.
- Indicadores cuando se muestran coincidencias relacionadas en lugar de resultados estrictos.

![Autocompletado de productos desde el encabezado](docs/images/autocomplete.png)

![Búsqueda de camiseta roja con aviso de alternativas relacionadas](docs/images/search.png)

### Detalle de producto y variantes

Ficha con galería de imágenes, precio, referencia, stock y especificaciones cuando están disponibles. Los productos con variantes permiten elegir talla y color, y la disponibilidad corresponde al SKU seleccionado.

![Detalle de un portátil con galería, información comercial y recomendaciones](docs/images/product-detail.png)

### Carrito persistente y contextual

- Incorporación de productos desde el catálogo, buscador, ficha y recomendaciones.
- Control de cantidades, disponibilidad, eliminación de líneas y subtotales.
- Carrito almacenado en PostgreSQL, identificado mediante un UUID.
- Actualizaciones optimistas con reversión ante errores y sincronización de todas las vistas.
- Recomendaciones complementarias en el detalle de producto y mini-carrito, con explicación.

![Carrito persistente con tres productos y cálculo de subtotal](docs/images/minicart.png)

### Enlaces compartibles y experiencia responsive

La función **Compartir** recupera búsqueda, filtros, ordenamiento, paginación, vista y el mismo carrito cuando existe. Se puede copiar el enlace o compartir mediante las aplicaciones admitidas por el navegador.

![Diálogo de compartir búsqueda y carrito](docs/images/share.png)

La interfaz funciona en escritorio, tablet y celular, con controles de teclado, adaptación de filtros y tarjetas y paneles responsive.

<img src="docs/images/mobile.png" alt="Vista móvil de CartIntent con catálogo, búsqueda, carrito y controles" width="320">

**[Consultar el manual completo de las funcionalidades →](MANUAL.md)**

## Inteligencia artificial aplicada al comercio electrónico

CartIntent utiliza un modelo multilingüe E5 preentrenado mediante Transformers.js, con inferencia en CPU y embeddings de 384 dimensiones almacenados en pgvector. No requiere una API comercial de embeddings ni entrenar una red neuronal propia.

| Motor | Criterio principal | Resultado |
| --- | --- | --- |
| Búsqueda | Full Text Search de PostgreSQL, sinónimos, reglas de relevancia y similitud coseno. | Productos correspondientes o relacionados con la consulta. |
| Recomendaciones | Anclas de producto, intenciones, relaciones complementarias, pesos comerciales y similitud semántica. | Hasta cinco productos complementarios disponibles, sin repetir los que ya están en el carrito. |

La inicialización registrada durante el desarrollo produjo **500 embeddings de productos y 50 embeddings de intenciones**, con 463 relaciones comerciales sobre 312 productos del catálogo. La cobertura de relaciones no es una medición de precisión ni conversión.

Los vectores se generan de forma incremental mediante hashes de contenido. Si el modelo no está disponible durante una consulta, el buscador y el recomendador pueden trabajar en modos degradados con coincidencias léxicas o reglas, respectivamente.

**[Consultar los algoritmos, el modelo de datos y las decisiones de ranking →](docs/ARQUITECTURA.md)**

## Arquitectura

```mermaid
flowchart TB
    U["Usuario"] --> W["Frontend React + TypeScript"]
    SH["Contratos Zod compartidos"] -.-> W
    SH -.-> A
    W -->|"API REST"| A["Backend Express + TypeScript"]
    A --> C["Catálogo y filtros"]
    A --> S["Búsqueda híbrida"]
    A --> O["Carrito persistente"]
    A --> R["Recomendaciones contextuales"]
    C --> D[("PostgreSQL + pgvector")]
    S --> D
    O --> D
    R --> D
    S --> E["Embeddings E5"]
    R --> E
```

CartIntent utiliza un monorepo con pnpm Workspaces, un backend monolítico modular y contratos compartidos entre cliente y servidor. Esta estructura mantiene separadas las responsabilidades sin introducir complejidad distribuida innecesaria para el tamaño del MVP.

```text
apps/web/          React, componentes, hooks, rutas y estado remoto
apps/api/          Express, módulos de negocio, Prisma e inicialización
packages/shared/   Esquemas Zod y tipos TypeScript compartidos
tests/e2e/         Escenarios funcionales en Playwright
.github/workflows/ Automatización CI
docs/              Arquitectura, informe y capturas
```

| Decisión | Justificación |
| --- | --- |
| TypeScript estricto + Zod | Contratos consistentes en compilación y validación de datos en ejecución. |
| TanStack Query + URL | Separar navegación, estado remoto y estado local; compartir una búsqueda reproducible. |
| Prisma + PostgreSQL + pgvector | Unificar persistencia relacional y vectorial, evitando infraestructura adicional. |
| Reglas + embeddings | Respetar complementariedad comercial y reducir recomendaciones arbitrarias. |
| Docker Compose + GitHub Actions | Entorno reproducible, automatización de calidad y trazabilidad mediante PR. |

## Instalación y arranque

### Requisitos

- Git.
- Docker Desktop o Docker Engine con Docker Compose v2.
- Conexión a Internet para la descarga inicial de imágenes, dependencias y modelo de embeddings.

No es necesario instalar Node.js, pnpm, PostgreSQL o Playwright directamente en el equipo anfitrión.

### 1. Clonar el repositorio

```bash
git clone https://github.com/CarlosDev88/cart-intent.git
cd cart-intent
```

### 2. Iniciar la aplicación

Desde la raíz del repositorio:

```bash
docker compose up --build -d
```

Compose instala las dependencias, compila el paquete compartido, inicia PostgreSQL, aplica migraciones, carga el catálogo y las intenciones y genera los embeddings. Web y API constituyen los servicios interactivos; los contenedores temporales de inicialización pueden finalizar correctamente con `Exited (0)`.

La primera ejecución puede tardar mientras se descargan dependencias y el modelo y se generan los vectores. No se requiere una clave de API de IA para este proceso.

### 3. Comprobar disponibilidad

```bash
docker compose ps -a
docker compose logs seed embeddings api
```

| Servicio | Dirección |
| --- | --- |
| **Tienda** | [http://localhost:5173](http://localhost:5173) |
| API | [http://localhost:3000](http://localhost:3000) |
| Health check | [http://localhost:3000/health](http://localhost:3000/health) |

Espera a que el backend esté disponible antes de probar el catálogo. El frontend puede iniciar mientras continúa la inicialización de datos.

### Inicialización alternativa

Para asegurar el catálogo de respaldo versionado en una instalación de demostración, se puede establecer `CATALOG_SEED_MODE=fallback` antes del arranque. Los siguientes ejemplos son alternativas al comando normal:

**PowerShell (Windows)**

```powershell
$env:CATALOG_SEED_MODE = "fallback"
docker compose up --build -d
```

**Bash (Linux/macOS)**

```bash
CATALOG_SEED_MODE=fallback docker compose up --build -d
```

Si la descarga inicial del modelo impide iniciar la API, la opción `EMBEDDING_INIT_MODE=skip` permite omitir la generación inicial de embeddings. Se trata de un arranque degradado, no de una garantía de resultados semánticos completos ni de una desconexión total de la inferencia.

**PowerShell:**

```powershell
$env:EMBEDDING_INIT_MODE = "skip"
docker compose up --build -d
Remove-Item Env:EMBEDDING_INIT_MODE
```

**Bash:**

```bash
EMBEDDING_INIT_MODE=skip docker compose up --build -d
```

Los volúmenes preservan el catálogo, el carrito y la caché. Para detener la aplicación sin eliminar esos datos:

```bash
docker compose down
```

> La generación de embeddings, la inicialización del catálogo de respaldo y los arranques sucesivos se comprobaron durante el desarrollo. La última regresión se ejecutó sobre una instalación funcional; no se ha asignado un tiempo medido a un arranque limpio completo con descarga del modelo.

## Pruebas y calidad

Resultados de la regresión local al cierre funcional:

| Suite | Aprobadas | Fallidas |
| --- | ---: | ---: |
| Backend — Vitest y Supertest (25 archivos) | 346 | 0 |
| Frontend — Vitest y Testing Library (77 archivos) | 564 | 0 |
| E2E — Playwright (escritorio, tablet y móvil) | 239 | 0 |
| **Total** | **1.149** | **0** |

Playwright descubrió 249 instancias: las otras 10 corresponden a omisiones condicionadas por el tipo de interfaz, no a pruebas desactivadas por fallos. El total incluye ejecuciones del mismo escenario en distintas resoluciones. Se verificaron además build y lint de frontend.

### Ejecutar las pruebas

Backend y frontend, con la aplicación en funcionamiento:

```bash
docker compose exec api corepack pnpm --filter @cart-intent/api exec vitest run
docker compose exec web corepack pnpm --filter @cart-intent/web exec vitest run
```

E2E, utilizando el runner oficial que resuelve dinámicamente la dirección del servicio web dentro de Docker:

```bash
docker compose --profile test build e2e
docker compose run --rm --no-deps e2e
```

Comprobaciones de compilación y estilo:

```bash
docker compose exec api corepack pnpm --filter @cart-intent/api build
docker compose exec web corepack pnpm --filter @cart-intent/web build
docker compose exec web corepack pnpm --filter @cart-intent/web lint
```

### Integración continua

El repositorio cuenta con tres workflows ejecutados en PR y main:

- [Backend CI](.github/workflows/backend.yml): TypeScript, migraciones, seed, pruebas y build.
- [Frontend CI](.github/workflows/frontend.yml): TypeScript, ESLint, pruebas y build.
- [E2E & Accessibility CI](.github/workflows/e2e.yml): infraestructura, pruebas Playwright y comprobaciones axe existentes.

El historial conserva ramas por funcionalidad, commits progresivos y merges mediante PR. Los reportes de ejecución pueden consultarse en [GitHub Actions](https://github.com/CarlosDev88/cart-intent/actions).

## Cumplimiento del reto técnico

| Criterio | Evidencia en el repositorio |
| --- | --- |
| **TypeScript estricto** | [Frontend](apps/web/tsconfig.json), [backend](apps/api/tsconfig.json) y [shared](packages/shared/tsconfig.json). |
| **Validación compartida** | [Esquema de carrito](packages/shared/src/cart/order-form.schema.ts), [mutación frontend](apps/web/src/hooks/useCartMutation.ts) y [pruebas HTTP](apps/api/src/modules/cart/tests/cart.routes.test.ts). |
| **Optimistic update y rollback** | [Mutación de carrito](apps/web/src/hooks/useCartMutation.ts), [rollback E2E](tests/e2e/cart.spec.ts) y [pruebas del hook](apps/web/src/hooks/useCartMutation.test.tsx). |
| **Estado en URL** | [Filtros](apps/web/src/hooks/useCatalogFilters.ts), [búsqueda](apps/web/src/hooks/useCatalogSearch.ts), [paginación](apps/web/src/hooks/usePagination.ts) y [compartir E2E](tests/e2e/share.spec.ts). |
| **Descartar respuestas obsoletas** | [Consultas](apps/web/src/hooks/useProducts.ts), [integración de búsqueda](apps/web/src/test/search.integration.test.tsx) y [respuestas fuera de orden](tests/e2e/filters.spec.ts). |
| **Estados de interfaz** | [PLP](apps/web/src/pages/PLP/PLP.test.tsx), [PDP](apps/web/src/pages/PDP/PDP.test.tsx) y [búsqueda E2E](tests/e2e/search.spec.ts). |
| **Teclado y foco** | [Accesibilidad](tests/e2e/accessibility.spec.ts), [filtros](tests/e2e/filters.spec.ts), [carrito](tests/e2e/cart.spec.ts) y [compartir](tests/e2e/share.spec.ts). |
| **E2E y arranque** | [Docker Compose](compose.yaml), [runner](scripts/run-e2e.mjs), [Playwright](playwright.config.ts) y [workflow E2E](.github/workflows/e2e.yml). |

El [informe final](docs/INFORME-FINAL.md#3-matriz-de-cumplimiento-y-evidencias) distingue los criterios comprobados de las evidencias manuales aún no registradas, incluyendo la comparación literal de mensajes de validación y la revisión integral mediante teclado.

Para reproducir exclusivamente la actualización optimista y el rollback:

```bash
docker compose run --rm --no-deps e2e node scripts/run-e2e.mjs tests/e2e/cart.spec.ts --grep "updates quantities optimistically before the backend responds|restores optimistic quantities and totals after an API error"
```

## Uso de IA durante el desarrollo

Se utilizó IA generativa como apoyo en el diseño, implementación, preparación de pruebas, diagnóstico de errores y documentación. Las propuestas fueron revisadas, ejecutadas y corregidas por el autor antes de integrar las funcionalidades.

**Ejemplo de sugerencia corregida:** una propuesta de mock asíncrono para Prisma devolvía una Promise normal en lugar del tipo PrismaPromise requerido. El autor identificó el error de TypeScript y modificó la implementación de pruebas con `mockResolvedValue`.

También se corrigieron falsos positivos comerciales: combinar términos de búsqueda con OR de forma general llegó a devolver productos irrelevantes. La estrategia final restringe conceptos y grupos de sinónimos, y controla las relajaciones. El modelo de recomendaciones distingue alimento para consumo humano de alimento para mascotas incluso cuando comparten palabras como «atún».

Los ejemplos, las decisiones y las evidencias se amplían en el [informe final](docs/INFORME-FINAL.md#8-uso-responsable-de-inteligencia-artificial-durante-el-desarrollo). El uso de IA para asistir el desarrollo es distinto de la aplicación del modelo E5 preentrenado en el producto.

## Alcance y limitaciones

CartIntent es una demostración técnica, no una plataforma lista para producción.

- No incluye autenticación, perfiles, checkout, pagos, facturación, logística ni administración comercial.
- El carrito compartido es editable por quien tenga el enlace; no contiene información personal ni constituye un mecanismo de autorización.
- El catálogo usa datos de demostración y algunas imágenes dependen de enlaces externos. Los productos y precios no representan un catálogo comercial vigente.
- No se entrenó un modelo propio ni se midió precisión estadística del recomendador, conversión o incremento del ticket promedio.
- Las auditorías independientes de rendimiento, seguridad y carga quedan fuera del alcance final. La suite sí conserva las pruebas automatizadas de accesibilidad existentes.

**Qué dejé para después:** evaluación del ranking con datos etiquetados, señales de compra históricas, experimentación comercial, mejoras de escalabilidad, autenticación y seguridad productiva. No se presentan como funcionalidades entregadas.

## Documentación

| Documento | Contenido |
| --- | --- |
| [Manual de usuario](MANUAL.md) | Guía no técnica con capturas reales y recorridos funcionales. |
| [Arquitectura técnica](docs/ARQUITECTURA.md) | Módulos, diagramas, contratos, persistencia, algoritmos, infraestructura y decisiones de diseño. |
| [Informe final](docs/INFORME-FINAL.md) | Matriz de aceptación, pruebas, reproducción de escenarios, evidencias y uso de IA. |
| [Video demostrativo](https://youtu.be/HgbSmLWZm3g) | Recorrido visual de las funcionalidades del MVP. |

## Autor

**Carlos Rueda — Desarrollador Full Stack / Frontend**

Proyecto desarrollado como reto técnico, aplicando experiencia en comercio electrónico y desarrollo de software a un motor contextual de productos complementarios.

[GitHub: CarlosDev88](https://github.com/CarlosDev88)

---

**CartIntent · Del descubrimiento de productos a una compra con contexto.**
