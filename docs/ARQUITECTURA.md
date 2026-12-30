# CartIntent — Arquitectura técnica

**Versión:** MVP 0.1.0 · Diciembre de 2026  
**Autor:** Carlos Rueda

CartIntent implementa un motor de recomendaciones contextuales de productos complementarios integrado a una tienda de demostración. La arquitectura permite explorar un catálogo, combinar búsqueda léxica y semántica, mantener un carrito persistente y compartir el contexto comercial mediante URL.

[README](../README.md) · [Manual de usuario](../MANUAL.md) · [Informe final](INFORME-FINAL.md)

## 1. Objetivo y decisiones de arquitectura

El problema central no es construir un checkout, sino ayudar a una persona a descubrir artículos útiles para su compra actual. Se separan dos procesos:

- **Búsqueda:** encontrar productos que correspondan al término o significado solicitado por el usuario.
- **Recomendación:** encontrar complementos comercialmente pertinentes para un producto o conjunto de productos existentes.

Se adoptó una arquitectura **monolítica modular**, con frontend separado, API REST y una única base PostgreSQL. Los cinco módulos de negocio tienen responsabilidades diferenciadas, pero se despliegan juntos. No se requieren microservicios, un proveedor comercial de IA ni una base vectorial externa.

| Decisión | Motivación y compromiso |
| --- | --- |
| Monorepo con pnpm Workspaces | Mantener cliente, servidor y contratos en un repositorio, con dependencias reproducibles. |
| TypeScript en frontend y backend | Reducir inconsistencias y hacer explícitos los contratos en compilación. |
| Zod compartido | Validar datos en ejecución, independientemente de los tipos estáticos. |
| PostgreSQL y pgvector | Gestionar relaciones y vectores en una misma infraestructura; suficiente para el catálogo del MVP. |
| Modelo E5 preentrenado | Incorporar representación semántica sin entrenamiento propio ni consumo obligatorio de una API externa de embeddings. |
| Reglas comerciales y ranking híbrido | Evitar que la similitud por sí sola convierta productos parecidos en recomendaciones complementarias. |
| URL como fuente de verdad de la navegación | Permitir recarga, enlaces compartidos e historial sin duplicar las preferencias de presentación. |
| TanStack Query para estado remoto | Centralizar caché, peticiones, mutaciones, actualización optimista y recuperación. |
| Docker Compose | Automatizar inicialización y ejecución sin instalar Node.js, PostgreSQL ni Playwright en el equipo anfitrión. |

## 2. Vista general del sistema

```mermaid
flowchart TB
    U["Usuario / navegador"] --> W["Frontend: React + TypeScript"]
    W -->|"HTTP /api, mediante proxy Vite"| A["API REST: Express + TypeScript"]
    S["Contratos compartidos: Zod + tipos TS"] -.-> W
    S -.-> A
    subgraph API["Backend modular"]
        A --> C["Catálogo"]
        A --> F["Filtros"]
        A --> Q["Búsqueda híbrida"]
        A --> O["Carrito"]
        A --> R["Recomendaciones contextuales"]
        C --> F
        Q --> F
        Q --> M["Servicio de embeddings E5"]
        R --> M
        R --> O
    end
    C --> DB[("PostgreSQL + pgvector")]
    F --> DB
    Q --> DB
    O --> DB
    R --> DB
    I["Inicialización: migraciones, seed, embeddings"] --> DB
    I --> M
```

El frontend consume la API y presenta resultados; el backend valida, calcula y persiste los datos comerciales. PostgreSQL constituye la fuente de verdad del catálogo, inventario disponible y carrito. Los vectores se almacenan en la extensión pgvector dentro de la misma base de datos.

### Stack implementado

| Capa | Tecnologías |
| --- | --- |
| Cliente | React 19, React Router 7, TypeScript 6, Vite 8, TanStack Query 5, CSS Modules. |
| API | Node.js 22, Express 5, TypeScript 6, Zod 4. |
| Persistencia | PostgreSQL 16 con pgvector, Prisma ORM 7, adaptador pg. |
| Representación semántica | Transformers.js 3, modelo multilingüe E5, inferencia ONNX en CPU. |
| Calidad | Vitest, Testing Library, Supertest, Playwright, axe-core, ESLint y TypeScript. |
| Infraestructura | Docker Compose, pnpm 10 con Corepack, GitHub Actions. |

Las versiones declaradas y sus rangos están en los archivos [package.json](../package.json), [frontend](../apps/web/package.json), [backend](../apps/api/package.json) y [shared](../packages/shared/package.json). El [lockfile](../pnpm-lock.yaml) fija las dependencias resueltas.

## 3. Organización del repositorio

```text
cart-intent/
├── apps/
│   ├── api/
│   │   ├── prisma/              Modelos y migraciones
│   │   ├── scripts/             Catálogo, filtros, intenciones y vectores
│   │   └── src/
│   │       ├── infrastructure/  Base de datos, embeddings y HTTP
│   │       └── modules/
│   │           ├── catalog/
│   │           ├── search/
│   │           ├── filters/
│   │           ├── cart/
│   │           └── recommendations/
│   └── web/
│       └── src/
│           ├── components/      Átomos, moléculas y organismos
│           ├── contexts/        Coordinación del carrito
│           ├── hooks/           Casos de uso e interacción
│           ├── layouts/        Composición de la tienda
│           ├── pages/          PLP, PDP y NotFound
│           ├── queries/        Cliente de caché y claves
│           ├── router/         Rutas de la aplicación
│           ├── services/       Acceso a la API
│           ├── styles/         Tokens y estilos globales
│           ├── test/           Fixtures y pruebas de integración
│           └── utils/          Transformaciones reutilizables
├── packages/shared/            Esquemas Zod y tipos inferidos
├── tests/e2e/                  Pruebas funcionales en navegador
├── scripts/                    Ejecución E2E y reportes CI
├── .github/workflows/          Automatización de calidad
├── compose.yaml
└── docs/
```

Los módulos de backend utilizan controladores, rutas, servicios y repositorios según su responsabilidad. Las pruebas unitarias acompañan las implementaciones; las pruebas de integración verifican la comunicación entre capas.

| Módulo | Responsabilidad |
| --- | --- |
| [catalog](../apps/api/src/modules/catalog) | Listar y consultar productos, SKU, precios, disponibilidad y ordenamiento. |
| [search](../apps/api/src/modules/search) | Interpretar consultas, generar candidatos, combinar relevancia léxica y vectorial y ordenar resultados. |
| [filters](../apps/api/src/modules/filters) | Aplicar criterios comerciales y calcular facetas y cantidades dinámicas. |
| [cart](../apps/api/src/modules/cart) | Crear, recuperar y modificar carritos persistentes, validar cantidades y calcular totales. |
| [recommendations](../apps/api/src/modules/recommendations) | Resolver intenciones de compra, seleccionar complementos y explicar recomendaciones. |

## 4. Modelo de datos

El catálogo separa producto comercial de SKU. Esta distinción permite representar artículos de una sola variante y artículos de moda o calzado con múltiples combinaciones.

```mermaid
erDiagram
    BRAND ||--o{ PRODUCT : agrupa
    CATEGORY ||--o{ PRODUCT : clasifica
    CATEGORY o|--o{ CATEGORY : jerarquia
    PRODUCT ||--o{ SKU : variantes
    PRODUCT ||--o{ PRODUCT_EMBEDDING : representa
    ORDER_FORM ||--o{ ORDER_FORM_ITEM : contiene
    SKU ||--o{ ORDER_FORM_ITEM : identifica
    SHOPPING_INTENT ||--o{ INTENT_PRODUCT : define
    PRODUCT ||--o{ INTENT_PRODUCT : participa
    SHOPPING_INTENT ||--o{ SHOPPING_INTENT_EMBEDDING : representa
```

El diagrama es conceptual; los campos, cardinalidades físicas y restricciones exactas se definen en los [modelos Prisma](../apps/api/prisma/models) y sus [migraciones](../apps/api/prisma/migrations).

- **Product / Sku:** nombre, información comercial, atributos de variante, precio y stock. El carrito referencia SKU, no solamente Product.
- **Brand / Category:** marca y jerarquía de clasificación.
- **FacetDefinition:** metadatos de los seis filtros del MVP; determina qué facetas exponer y cómo presentarlas.
- **OrderForm / OrderFormItem:** identificador UUID, líneas, cantidades y timestamps. Se impide duplicar un mismo SKU dentro de un carrito mediante una restricción de unicidad.
- **ProductEmbedding:** vector de 384 dimensiones asociado a producto, modelo y hash de contenido.
- **ShoppingIntent / IntentProduct:** intenciones definidas comercialmente y relaciones ANCHOR o COMPLEMENT con pesos.
- **ShoppingIntentEmbedding:** representación vectorial de cada intención.

Los precios y totales se reconstruyen a partir de los datos comerciales actuales. Añadir un SKU al carrito no reserva ni descuenta inventario. Los totales monetarios utilizan valores enteros en COP.

### Catálogo de demostración

El pipeline de catálogo normaliza datos de fuentes comerciales VTEX y dispone de un snapshot versionado de respaldo:

[Scripts de catálogo](../apps/api/scripts/catalog) · [Snapshot de respaldo](../apps/api/scripts/catalog/fixtures/catalog-fallback.json)

Durante el desarrollo se verificaron 500 productos, 685 SKU, 214 categorías y 182 marcas; son cifras del catálogo cargado en aquella ejecución, no límites del modelo de datos. La captura final del catálogo confirma 500 resultados. Las imágenes pueden depender de enlaces externos.

La importación es separada de la navegación interactiva. La inicialización evita volver a poblar un catálogo que ya contiene productos. El snapshot permite ejecutar las pruebas sin depender de la extracción de catálogos externos. La calidad de la clasificación y los atributos heredados es una limitación del MVP.

## 5. Contratos compartidos y API REST

El paquete [@cart-intent/shared](../packages/shared/src) reúne esquemas Zod y tipos inferidos para catálogo, búsqueda, filtros, carrito y recomendaciones. El cliente no necesita mantener copias independientes de los contratos de API.

La API valida entradas en ejecución y devuelve errores controlados. En la frontera HTTP del frontend, [api-client.ts](../apps/web/src/services/api-client.ts) permite validar respuestas mediante esquemas e identificar errores con estado, código y mensaje. TypeScript estricto no sustituye la validación de datos recibidos de la red.

### Endpoints principales

| Método y ruta | Función |
| --- | --- |
| `GET /health` | Verificación de disponibilidad del backend. |
| `GET /api/products` | Catálogo paginado, filtros, facetas y ordenamiento. |
| `GET /api/products/:id` | Detalle de un producto identificado por UUID. |
| `GET /api/search` | Búsqueda híbrida con término `q`, filtros, página y ordenamiento. |
| `POST /api/cart` | Crear un carrito persistente. |
| `GET /api/cart/:orderFormId` | Recuperar el carrito y su estado comercial actual. |
| `PATCH /api/cart/:orderFormId/items/:skuId` | Establecer la cantidad absoluta de un SKU; cero elimina la línea. |
| `GET /api/recommendations` | Obtener complementos por `productId`, `orderFormId` o ambos. |

La lista de productos contiene información de página, total, productos y facetas. La respuesta de búsqueda añade metadatos del modo utilizado. El carrito suministra líneas, cantidades, precios calculados, total y mensajes comerciales. Las recomendaciones se obtienen por separado y no se almacenan en el carrito.

Ejemplos de consulta en una instalación local:

```bash
curl "http://localhost:3000/api/products?page=2&sort=price-asc"
curl "http://localhost:3000/api/search?q=agua%20mineral&page=1"
```

Para consultar un producto o carrito específico se debe utilizar su identificador real de la instalación. No se incluyen UUID fijos como requisito de los ejemplos.

**Referencias:** [app.ts](../apps/api/src/app.ts), [esquemas compartidos](../packages/shared/src), [middleware de errores](../apps/api/src/infrastructure/http/error.middleware.ts).

## 6. Búsqueda híbrida y embeddings

### 6.1. Representación semántica

El proyecto utiliza el modelo preentrenado **Xenova/multilingual-e5-small**, ejecutado con Transformers.js sobre CPU. En el desarrollo se fijó una revisión del modelo y se comprobó la generación de vectores de 384 dimensiones.

1. Se construye un texto coherente a partir del nombre, marca, categoría, especificaciones, atributos de SKU y descripción.
2. Se normaliza la representación del producto y se aplica el prefijo `passage:` requerido por E5.
3. Se calcula un hash SHA-256 del contenido.
4. Si el contenido y el modelo coinciden con un vector ya almacenado, se evita la regeneración.
5. Los embeddings nuevos o modificados se guardan en PostgreSQL.
6. Las consultas interactivas usan el prefijo `query:` y se comparan con los vectores precalculados.

El modelo usa pooling medio y normalización. El servicio reutiliza la carga del pipeline y la caché de modelos. Pgvector permite calcular distancia coseno y convertirla en una señal de similitud. Esta puntuación no representa una probabilidad de compra ni una garantía de relevancia.

**Referencias:** [embedding.config.ts](../apps/api/src/infrastructure/embeddings/embedding.config.ts), [embedding.service.ts](../apps/api/src/infrastructure/embeddings/embedding.service.ts), [product-search-text.ts](../apps/api/src/modules/search/services/product-search-text.ts), [generación de embeddings](../apps/api/scripts/embeddings/generate-product-embeddings.ts).

### 6.2. Flujo de una consulta

```mermaid
flowchart TD
    Q["Término y filtros"] --> V["Validar y normalizar"]
    V --> P["Interpretar conceptos y sinónimos"]
    P --> L["Full Text Search en español"]
    P --> E["Vectorizar consulta E5"]
    E --> D{"Modelo disponible"}
    D -->|Sí| S["Similitud coseno en pgvector"]
    D -->|No| FB["Continuar con búsqueda léxica"]
    L --> R["Seleccionar candidatos y rankear"]
    S --> R
    FB --> R
    R --> F["Aplicar filtros explícitos y calcular facetas"]
    F --> O["Ordenar y paginar"]
    O --> B["Productos, total, facetas y modo de búsqueda"]
```

El diagrama resume responsabilidades; no implica ejecución paralela obligatoria de las etapas.

- **Coincidencia léxica:** PostgreSQL Full Text Search en español, con pesos diferenciados para identidad, categoría y atributos.
- **Sinónimos:** grupos controlados como portátil/laptop y camiseta/playera. Los conceptos distintos se combinan mediante AND; las alternativas de un mismo concepto mediante OR.
- **Relajación controlada:** si no hay coincidencias estrictas, ciertos atributos reconocidos pueden relajarse sin eliminar el concepto de producto. El frontend lo comunica.
- **Coincidencia semántica:** recuperación y ordenamiento por similitud vectorial bajo condiciones de relevancia.
- **Ranking:** prioriza coincidencias exactas, normaliza señales y combina relevancia mediante parámetros heurísticos. La configuración se encuentra en el repositorio y no constituye una calibración estadística.
- **Fallback:** si falla la inferencia, la búsqueda léxica permanece disponible. Los metadatos permiten distinguir modos `hybrid` y `lexical`, además de coincidencias `strict`, `relaxed`, `semantic` y `none`.

Los filtros explícitos no se relajan. El ranking se preserva en la presentación salvo que el usuario seleccione otro orden comercial.

**Referencias:** [query-parser.service.ts](../apps/api/src/modules/search/services/query-parser.service.ts), [search-ranking.service.ts](../apps/api/src/modules/search/services/search-ranking.service.ts), [search-ranking.config.ts](../apps/api/src/modules/search/config/search-ranking.config.ts), [search.repository.ts](../apps/api/src/modules/search/repositories/search.repository.ts), [search.service.ts](../apps/api/src/modules/search/services/search.service.ts).

## 7. Filtrado facetado, ordenamiento y paginación

El servicio de filtros se reutiliza tanto en el catálogo como en la búsqueda. No es responsabilidad del frontend aplicar filtros comerciales sobre los 20 elementos recibidos de una página.

- **OR dentro de una faceta:** permite varias marcas, categorías, colores o tallas según el tipo.
- **AND entre facetas:** exige que las condiciones de grupos diferentes se cumplan conjuntamente.
- **Coherencia de SKU:** color, talla y precio deben corresponder a una misma variante disponible.
- **Conteos disyuntivos:** cada faceta se calcula considerando las otras selecciones e ignorando la suya, para mostrar alternativas modificables.
- **Conteo de productos únicos:** no se confunde una variante con un producto adicional.
- **Paginación posterior al filtrado:** el total, las facetas y el contenido de la página se calculan sobre el universo de candidatos correspondiente.
- **Orden estable:** los resultados pueden ordenarse por precio o nombre y utilizar un criterio determinista de desempate.

La página contiene hasta 20 productos. El backend aporta los metadatos de departamento, categoría, marca, precio, color y talla. El frontend interpreta cada tipo de faceta, oculta atributos no aplicables y conserva selecciones que se necesitan desmarcar.

**Referencias:** [filter.service.ts](../apps/api/src/modules/filters/services/filter.service.ts), [filter.repository.ts](../apps/api/src/modules/filters/repositories/filter.repository.ts), [filter-query.schema.ts](../packages/shared/src/filters/filter-query.schema.ts), [filter-response.schema.ts](../packages/shared/src/filters/filter-response.schema.ts).

## 8. Motor de recomendaciones contextuales

### 8.1. Intenciones de compra

Una intención representa un contexto comercial, como preparar avena, armar un desayuno, complementar un portátil o cuidar una mascota.

- Una **ancla (ANCHOR)** aporta evidencia de que el contexto corresponde a una intención.
- Un **complemento (COMPLEMENT)** es un candidato útil asociado a esa intención.
- Los pesos permiten distinguir la fuerza de las relaciones.
- El embedding de la intención añade una señal semántica.

El algoritmo no activa intenciones arbitrariamente solamente porque dos vectores sean parecidos. Requiere evidencia comercial suficiente; la similitud ayuda a ordenar y reforzar las intenciones aplicables.

### 8.2. Flujo de recomendaciones

```mermaid
flowchart TD
    P["Producto PDP"] --> C["Contexto de compra"]
    K["Productos del carrito"] --> C
    C --> A["Identificar anclas e intenciones aplicables"]
    A --> I{"Evidencia comercial suficiente"}
    I -->|No| N["Sin recomendaciones"]
    I -->|Sí| D["Recuperar complementos y sus pesos"]
    C --> E["Señal semántica si está disponible"]
    E --> R["Ranking de candidatos"]
    D --> R
    R --> X["Excluir contexto, artículos presentes en carrito, agotados y duplicados"]
    X --> T["Hasta 5 complementos con explicación"]
```

El ranking combina la evidencia de anclas, el peso de la relación complementaria y la similitud vectorial cuando está disponible. Los productos que forman parte del contexto y los que ya figuran en el carrito no se recomiendan de nuevo; tampoco los candidatos sin SKU disponible. La selección puede devolver menos de cinco elementos o una lista vacía.

La respuesta incluye el producto y un motivo comprensible para el usuario. Los modos `hybrid`, `rules` y `none` distinguen la disponibilidad de señales y candidatos.

### 8.3. Evidencia de inicialización

En la ejecución registrada durante el desarrollo se observaron:

| Indicador | Valor |
| --- | ---: |
| Productos vectorizados | 500 |
| Intenciones activas y vectorizadas | 50 |
| Dimensión de ambos tipos de vector | 384 |
| Relaciones de anclas y complementos | 463 |
| Productos con relaciones a intenciones | 312 de 500 |
| Cobertura de productos relacionados | 62,4 % |

Esta cobertura describe relaciones configuradas; no mide precisión, conversión, incremento de ticket ni calidad estadística del recomendador.

![Recomendación de queso asociada al pan existente en el carrito](images/recommendations.png)

**Referencias:** [shopping-intents.config.ts](../apps/api/scripts/recommendations/shopping-intents.config.ts), [inicialización de intenciones](../apps/api/scripts/recommendations/initialize-shopping-intents.ts), [generación de embeddings de intención](../apps/api/scripts/recommendations/generate-intent-embeddings.ts), [recommendation-ranking.service.ts](../apps/api/src/modules/recommendations/services/recommendation-ranking.service.ts), [recommendation.service.ts](../apps/api/src/modules/recommendations/services/recommendation.service.ts).

## 9. Frontend: composición y estado

La estructura sigue una organización basada en Atomic Design. Los átomos representan primitivas visuales; las moléculas componen controles; los organismos organizan secciones como catálogo, encabezado, mini-carrito y estanterías de recomendaciones. Las páginas coordinan los casos de uso, y los hooks desacoplan lógica de interacción y acceso a datos.

### Rutas y fuentes de verdad

| Ruta / estado | Responsabilidad |
| --- | --- |
| `/` | Listado de catálogo (PLP). |
| `/s?q=...` | Resultados de búsqueda reutilizando la PLP. |
| `/producto/:productId` | Detalle de producto (PDP). |
| Ruta desconocida | Vista NotFound. |
| URL | Término, filtros, página, orden, vista y `orderFormId` cuando existe. |
| TanStack Query | Resultados de API, estado remoto, carga, errores y mutaciones. |
| Estado local de React | Elementos transitorios como apertura de diálogos, borradores de filtros y selección de variantes. |

El [router](../apps/web/src/router/AppRouter.tsx), [MainLayout](../apps/web/src/layouts/MainLayout/MainLayout.tsx), [PLP](../apps/web/src/pages/PLP/PLP.tsx) y [PDP](../apps/web/src/pages/PDP/PDP.tsx) componen las vistas. Los estilos usan CSS Modules y [tokens](../apps/web/src/styles/tokens.css) compartidos.

### Consultas obsoletas y autocompletado

[useProducts](../apps/web/src/hooks/useProducts.ts) selecciona catálogo o búsqueda según el término. Cada contexto tiene una clave que incorpora los parámetros comerciales; catálogo y búsqueda tienen claves independientes.

TanStack Query provee un `AbortSignal` que se transmite al cliente HTTP. El cambio de contexto cancela o desvincula las solicitudes anteriores. El listado conserva temporalmente datos de filtros mediante `keepPreviousData`, pero distingue los resultados provisionales de la consulta vigente.

El autocompletado utiliza un debounce y una consulta diferenciada para limitar peticiones y mostrar tarjetas de productos. El usuario puede consultar todos los resultados, abrir una PDP o agregar directamente un producto cuando su SKU está resuelto.

**Referencias:** [useSearchAutocomplete](../apps/web/src/hooks/useSearchAutocomplete.ts), [useCatalogSearch](../apps/web/src/hooks/useCatalogSearch.ts), [catalog.keys](../apps/web/src/queries/catalog.keys.ts), [search.keys](../apps/web/src/queries/search.keys.ts), [integración de búsqueda](../apps/web/src/test/search.integration.test.tsx).

### Estado compartible

[useCatalogFilters](../apps/web/src/hooks/useCatalogFilters.ts), [usePagination](../apps/web/src/hooks/usePagination.ts) y [useCatalogToolbar](../apps/web/src/hooks/useCatalogToolbar.ts) administran sus parámetros sin eliminar los que pertenecen a otros casos de uso. [useShareLink](../apps/web/src/hooks/useShareLink.ts) captura la URL de catálogo con su contexto. Compartir no crea un carrito nuevo ni almacena una copia adicional en LocalStorage o SessionStorage.

El enlace recupera el mismo carrito persistido cuando contiene `orderFormId`; las recomendaciones se consultan nuevamente. El enlace no lleva el catálogo completo ni los productos serializados.

## 10. Carrito, actualización optimista y recuperación

El [CartProvider](../apps/web/src/contexts/CartProvider.tsx) coordina la apertura del mini-carrito, la identificación del carrito y las operaciones comunes. TanStack Query mantiene el estado remoto compartido entre todos los componentes.

```mermaid
sequenceDiagram
    participant U as Usuario
    participant W as Frontend / TanStack Query
    participant A as API carrito
    participant D as PostgreSQL
    U->>W: Modificar cantidad de un SKU
    Note over W: Validar cantidad y resolver carrito
    opt Carrito todavía no existe
        W->>A: POST /api/cart
        A->>D: Crear OrderForm
        A-->>W: UUID del carrito
        Note over W: Asociar orderFormId a la URL
    end
    Note over W: Guardar snapshot y aplicar cambio optimista
    W->>A: PATCH cantidad absoluta
    A->>D: Validar disponibilidad y persistir
    alt Operación confirmada
        D-->>A: Estado persistido
        A-->>W: OrderForm confirmado
        Note over W: Reemplazar caché y actualizar recomendaciones
    else Operación rechazada
        A-->>W: Error comercial o HTTP
        Note over W: Restaurar snapshot y mostrar aviso
    end
    W-->>U: Estado coherente del carrito
```

La secuencia evita que la interfaz quede indefinidamente en un estado optimista que el servidor no aceptó. El backend continúa siendo la autoridad sobre stock, precio y cantidades. Las operaciones pendientes se coordinan para evitar mutaciones concurrentes desde los mismos controles.

Las recomendaciones se recalculan después de confirmar un cambio comercial. Se cancelan consultas correspondientes al contexto anterior y se invalidan las recomendaciones asociadas al carrito. En caso de rechazo se restaura la información anterior, sin consolidar sugerencias de un estado que nunca fue confirmado.

**Referencias:** [useCartMutation.ts](../apps/web/src/hooks/useCartMutation.ts), [cartOptimistic.ts](../apps/web/src/utils/cartOptimistic.ts), [useCartQuery.ts](../apps/web/src/hooks/useCartQuery.ts), [cart.service.ts](../apps/api/src/modules/cart/services/cart.service.ts), [order-form.schema.ts](../packages/shared/src/cart/order-form.schema.ts), [pruebas de coordinación carrito y recomendaciones](../apps/web/src/hooks/cart-recommendations.test.tsx).

El `orderFormId` es un UUID compartible, no una autorización de acceso. Quien posee el enlace puede consultar o modificar ese carrito de demostración. Este mecanismo es deliberadamente limitado al MVP sin datos personales ni pagos.

## 11. Infraestructura y arranque

El archivo [compose.yaml](../compose.yaml) configura tres servicios permanentes: web, API y PostgreSQL. Cuatro servicios temporales inicializan el entorno; un servicio E2E separado ejecuta pruebas.

```mermaid
flowchart LR
    I["install"] --> W["web :5173"]
    I --> M["migrate"]
    DB["db: PostgreSQL 16 healthy"] --> M
    M --> S["seed"]
    S --> E["embeddings"]
    E --> A["api :3000"]
    W --> T["e2e: perfil test"]
    A --> T
    A --> DB
```

| Servicio | Responsabilidad |
| --- | --- |
| install | Instala las dependencias con lockfile congelado y compila shared. |
| migrate | Aplica migraciones y genera el cliente Prisma. |
| seed | Inicializa catálogo, definiciones de filtros e intenciones. |
| embeddings | Genera o reutiliza vectores de productos e intenciones. |
| web | Servidor Vite de desarrollo en puerto 5173. |
| api | Backend Express en puerto 3000. |
| db | Base PostgreSQL con pgvector y volumen persistente. |
| e2e | Imagen Playwright con navegador y dependencias de ejecución. Se habilita bajo el perfil de pruebas. |

Los volúmenes preservan datos de PostgreSQL, node_modules y el store de pnpm, que incluye la caché del modelo. Los servicios de inicialización que terminan con código 0 han cumplido su función; no tienen que permanecer en ejecución.

**Modos de inicialización:**

- `CATALOG_SEED_MODE=auto`: modo normal; usa los mecanismos de carga y respaldo del catálogo.
- `CATALOG_SEED_MODE=fallback`: usa el snapshot versionado, útil para reproducibilidad.
- `EMBEDDING_INIT_MODE=auto`: carga/genera embeddings cuando corresponda; la primera ejecución puede requerir la descarga del modelo.
- `EMBEDDING_INIT_MODE=skip`: omite la generación inicial de vectores; no equivale a desactivar toda inferencia. Facilita escenarios de CI o un arranque degradado.

El arranque automático está definido por Docker Compose. El frontend puede estar disponible antes de que finalice la inicialización del backend; la comprobación de salud se realiza mediante `GET /health`. Si falla la generación de embeddings durante la inicialización automática, la API espera la finalización correcta de ese servicio. Los fallos de inferencia durante una consulta se gestionan separadamente por los motores y sus modos de fallback.

La infraestructura actual está destinada a desarrollo, prueba y evaluación local; no es un despliegue de producción. Se han comprobado la inicialización del catálogo desde respaldo, la generación real de vectores y arranques sucesivos. La documentación no presupone que se haya medido el tiempo de arranque completamente limpio con descarga del modelo.

## 12. Estrategia de calidad y CI

La solución combina pruebas en diferentes fronteras de la arquitectura:

| Nivel | Herramientas y objetivo |
| --- | --- |
| Backend | Vitest para lógica, Supertest para contratos HTTP, integración con PostgreSQL para persistencia, filtros y vectores controlados. |
| Frontend | Vitest, Testing Library y jsdom para componentes, utilidades, hooks, servicios e integración de vistas. |
| E2E | Playwright para flujos de tienda, carrito, variantes, recomendaciones, búsquedas y enlaces compartidos. |
| Accesibilidad | Interacciones de teclado y foco; comprobaciones automatizadas con axe-core en los escenarios existentes. |
| Typecheck / lint / build | Compilación TypeScript, ESLint del frontend y compilaciones en los workflows correspondientes. |

Los E2E ejecutan tres proyectos Chromium con distintos dispositivos y tamaños de viewport: escritorio 1440 × 900, tablet 820 × 1180 y móvil 375 × 667. Estas ejecuciones no constituyen una certificación en todos los navegadores o dispositivos.

GitHub Actions ejecuta tres workflows en PR y en main:

- [Backend CI](../.github/workflows/backend.yml).
- [Frontend CI](../.github/workflows/frontend.yml).
- [E2E & Accessibility CI](../.github/workflows/e2e.yml).

Los workflows generan reportes, evalúan el resultado de los pasos de calidad y publican evidencias. La infraestructura E2E de CI utiliza el catálogo fallback y omite la generación inicial de embeddings para evitar depender de la descarga del modelo. Las pruebas de la lógica vectorial utilizan entradas controladas; eso verifica comportamiento e integración, pero no mide la calidad estadística del modelo real.

El cierre funcional registró **346 pruebas backend, 564 frontend y 239 ejecuciones E2E aprobadas**, con 10 omisiones condicionadas por resolución y cero fallos. El detalle de evidencias, criterios del reto y alcance se consolida en el [informe final](INFORME-FINAL.md).

## 13. Límites y evolución técnica

| Situación actual | Posible evolución, no implementada |
| --- | --- |
| Catálogo de 500 productos; búsqueda vectorial exacta. | Evaluación de índices aproximados, presupuestos de recursos y estrategia de actualización a mayor escala. |
| Relevancia heurística e intenciones comerciales definidas manualmente. | Conjuntos etiquetados, métricas de recuperación y ranking, evaluación de calidad y señales de compra reales. |
| Modelo E5 preentrenado en CPU. | Evaluar alternativas, versionado operativo, observabilidad y actualizaciones del modelo. |
| Carrito compartible mediante UUID sin autenticación. | Identidad, control de acceso, expiración y políticas para compartir en un entorno multiusuario. |
| API y base de datos de demostración. | Infraestructura productiva, observabilidad, seguridad y evaluación de capacidad. |
| No se procesa una venta real. | Checkout, pagos, logística, promociones e integración comercial si el producto lo requiere. |

Las auditorías independientes de rendimiento, seguridad y carga no forman parte de esta entrega. Tampoco hay entrenamiento propio del modelo, personalización por histórico ni medición de aumento del ticket promedio. La arquitectura demuestra el funcionamiento del enfoque y proporciona una base para evaluar esas hipótesis a futuro.

---

[Volver al README](../README.md) · [Manual funcional](../MANUAL.md) · [Informe final](INFORME-FINAL.md)
