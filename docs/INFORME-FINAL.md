# CartIntent — Informe final del reto técnico

**Autor:** Carlos Rueda  
**Versión:** MVP 0.1.0 · Diciembre de 2026  
**Base funcional evaluada:** integración de la rama `feat/catalog-search` en `main` (merge `66aff98`, PR #17).

[README](../README.md) · [Manual funcional](../MANUAL.md) · [Arquitectura técnica](ARQUITECTURA.md) · [Video demostrativo](https://youtu.be/HgbSmLWZm3g)

## 1. Resumen ejecutivo

CartIntent demuestra un motor de recomendaciones contextuales para comercio electrónico, orientado a facilitar el descubrimiento de productos complementarios. El MVP integra una tienda funcional con catálogo, búsqueda híbrida, filtros dinámicos y carrito persistente.

El diferencial es el uso de las señales de compra disponibles —producto consultado y productos agregados al carrito— para identificar intenciones comerciales y presentar complementos pertinentes, en lugar de sugerir únicamente artículos similares.

La solución no afirma haber incrementado el ticket promedio: ese es el objetivo comercial que motiva el prototipo y cuya validación requeriría datos de uso real.

La implementación funcional se cerró con una regresión local de **1.149 pruebas automatizadas aprobadas, 10 omisiones condicionadas por resolución y cero fallos en la ejecución final registrada**.

## 2. Alcance entregado

| Bloque | Funcionalidad implementada |
| --- | --- |
| Catálogo | Listado paginado, imágenes, precio, disponibilidad, navegación por departamentos y vistas cuadrícula/lista. |
| Búsqueda | Búsqueda léxica y semántica, sinónimos, alternativas relacionadas, autocompletado de productos y cancelación de consultas obsoletas. |
| Filtros | Departamento, categoría, marca, precio, color y talla; conteos dinámicos y atributos según el catálogo. |
| PDP | Galería, ampliación de imagen, información comercial, variantes, cantidades y recomendaciones. |
| Carrito | Persistencia en PostgreSQL, líneas por SKU, totales, eliminación, actualización optimista, rollback y avisos. |
| Recomendaciones | Complementos de producto y carrito mediante intenciones, reglas comerciales y señal semántica disponible. |
| Compartir | Recuperación de búsqueda, filtros, orden, vista, página y carrito existente mediante URL; copia y mecanismo nativo cuando está disponible. |
| Interfaz | Diseño responsive, estados de carga, error y vacío, interacción con teclado, foco y etiquetas accesibles. |
| Ingeniería | TypeScript estricto, esquemas compartidos, API REST, Docker Compose, pruebas automatizadas y workflows CI. |

El [manual funcional](../MANUAL.md) presenta los recorridos detallados con capturas de la aplicación. La [arquitectura técnica](ARQUITECTURA.md) documenta los datos, la lógica de negocio y la infraestructura.

## 3. Matriz de cumplimiento y evidencias

La matriz se basa en los ocho criterios de aceptación acordados para el reto. Las referencias apuntan a archivos reales del repositorio. La existencia de una prueba y su aprobación son evidencia de los comportamientos que comprueba; no demuestran propiedades que sus aserciones no cubren.

| Requisito | Implementación y evidencia verificable | Estado de evidencia |
| --- | --- | --- |
| **1. TypeScript estricto** | [Configuración web](../apps/web/tsconfig.json), [API](../apps/api/tsconfig.json) y [shared](../packages/shared/tsconfig.json) con `strict: true`. Build y typecheck contemplados en CI. Búsqueda textual de escapes y patrones frecuentes de `any` sin coincidencias en apps/packages. | Configuración y revisión textual verificadas. |
| **2. Validación compartida** | [Esquema de cantidad](../packages/shared/src/cart/order-form.schema.ts), [mutación frontend](../apps/web/src/hooks/useCartMutation.ts), [controlador API](../apps/api/src/modules/cart/controllers/cart.controller.ts), [pruebas del esquema](../apps/api/src/modules/cart/tests/order-form.schema.test.ts) y [pruebas HTTP](../apps/api/src/modules/cart/tests/cart.routes.test.ts). | Contrato y validación en ambas capas; no se afirma una comparación visual del mensaje literal en un formulario frente al error HTTP. |
| **3. Actualización optimista y rollback** | [Mutación y snapshot](../apps/web/src/hooks/useCartMutation.ts), [utilidad optimista](../apps/web/src/utils/cartOptimistic.ts), [pruebas del hook](../apps/web/src/hooks/useCartMutation.test.tsx) y [E2E de carrito](../tests/e2e/cart.spec.ts), con escenarios de respuesta retenida y error inducido. | Verificado en regresión. |
| **4. Estado en URL** | [Filtros](../apps/web/src/hooks/useCatalogFilters.ts), [paginación](../apps/web/src/hooks/usePagination.ts), [búsqueda](../apps/web/src/hooks/useCatalogSearch.ts), [compartir](../apps/web/src/hooks/useShareLink.ts) y E2E de [catálogo](../tests/e2e/catalog.spec.ts), [PDP](../tests/e2e/product-detail.spec.ts), [búsqueda](../tests/e2e/search.spec.ts) y [compartir](../tests/e2e/share.spec.ts). | Verificado por pruebas de navegación, recarga y recuperación en otro contexto. |
| **5. Descartar respuestas obsoletas** | [useProducts](../apps/web/src/hooks/useProducts.ts), [autocompletado](../apps/web/src/hooks/useSearchAutocomplete.ts), [cliente HTTP](../apps/web/src/services/api-client.ts), [integración de búsqueda](../apps/web/src/test/search.integration.test.tsx) y [E2E de filtros](../tests/e2e/filters.spec.ts). | Verificado con solicitudes fuera de orden, debounce y cancelación. |
| **6. Estados carga, error y vacío** | [Pruebas PLP](../apps/web/src/pages/PLP/PLP.test.tsx), [PDP](../apps/web/src/pages/PDP/PDP.test.tsx), [componentes de feedback](../apps/web/src/components/molecules/FeedbackMessage/FeedbackMessage.test.tsx), [E2E búsqueda](../tests/e2e/search.spec.ts) y [recomendaciones](../tests/e2e/recommendations.spec.ts). | Verificado en los escenarios cubiertos. |
| **7. Accesibilidad** | [Estilos globales](../apps/web/src/styles/global.css), [E2E accesibilidad](../tests/e2e/accessibility.spec.ts), [filtros](../tests/e2e/filters.spec.ts), [carrito](../tests/e2e/cart.spec.ts) y [compartir](../tests/e2e/share.spec.ts). Incluye pruebas de teclado, cierre de diálogos, restitución de foco y axe. | Verificado en los escenarios automatizados; el recorrido integral exclusivamente con teclado puede reproducirse mediante la guía de la sección 4. |
| **8. E2E y arranque reproducible** | [Docker Compose](../compose.yaml), [configuración Playwright](../playwright.config.ts), [runner](../scripts/run-e2e.mjs), [workflow CI](../.github/workflows/e2e.yml) y 239 ejecuciones E2E aprobadas. | Regresión y arranques registrados; no se atribuye una prueba de instalación limpia integral con una nueva descarga del modelo a la última regresión. |

### Sobre la validación compartida

`updateOrderFormItemSchema` define una cantidad numérica entera entre 0 y 2.147.483.647. Cero significa eliminación de una línea de carrito. El mensaje común de ese contrato es:

> La cantidad debe ser un número entero entre 0 y 2147483647

El hook de mutación ejecuta ese esquema antes de realizar la petición. La API también utiliza el contrato compartido y mantiene las validaciones comerciales de disponibilidad y stock. Los controles visibles pueden mostrar mensajes adicionales más específicos según su contexto (por ejemplo, una cantidad máxima según stock); el contrato compartido no implica que todos los mensajes de interfaz tengan que ser idénticos.

Para comprobar específicamente la igualdad literal de un mensaje de formulario y una respuesta HTTP, es necesario ejecutar y registrar el mismo caso de entrada inválida en ambas fronteras. No se dispone de esa comparación visual exacta en el registro final; no se sustituye por una afirmación no medida.

## 4. Reproducción de los comportamientos clave

Una vez iniciados web y API siguiendo el README, los escenarios siguientes permiten revisar evidencias sin ejecutar todo el conjunto de pruebas.

### 4.1. Carrito optimista y fallo inducido

El escenario se encuentra en [tests/e2e/cart.spec.ts](../tests/e2e/cart.spec.ts).

```powershell
docker compose run --rm --no-deps e2e node scripts/run-e2e.mjs tests/e2e/cart.spec.ts --grep "updates quantities optimistically before the backend responds|restores optimistic quantities and totals after an API error"
```

La prueba de error utiliza el entorno controlado de Playwright para interceptar el fallo de la API. No necesita introducir un endpoint de fallo artificial en el backend. La secuencia esperada es:

1. Establecer un carrito con un artículo y cantidad conocida.
2. Solicitar un cambio de cantidad y observar la actualización optimista.
3. Inducir el rechazo de la operación.
4. Verificar que cantidades y subtotales regresen al estado confirmado.
5. Comprobar que el error se comunique al usuario y que la operación se pueda recuperar.

La implementación utiliza un snapshot de la caché, reemplaza el estado por la respuesta del servidor en caso de éxito y restaura el snapshot en caso de rechazo. Las recomendaciones se recalculan después de un cambio confirmado.

### 4.2. Respuestas antiguas y filtros

```powershell
docker compose run --rm --no-deps e2e node scripts/run-e2e.mjs tests/e2e/filters.spec.ts --grep "discards obsolete responses arriving out of order"
```

El escenario retiene la primera respuesta de catálogo, limpia/cambia la selección, verifica los resultados de la consulta nueva y libera posteriormente la respuesta anterior. Los resultados y la URL deben permanecer asociados a la selección vigente.

La integración frontend de búsqueda también verifica la limitación y el debounce del autocompletado, la cancelación de consultas obsoletas y el rechazo de respuestas tardías:

```powershell
docker compose exec web corepack pnpm --filter @cart-intent/web exec vitest run src/test/search.integration.test.tsx
```

### 4.3. URL y compra compartida

```powershell
docker compose run --rm --no-deps e2e node scripts/run-e2e.mjs tests/e2e/share.spec.ts tests/e2e/search.spec.ts
```

Los escenarios verifican la conservación de filtros, paginación, orden, vista, búsqueda y carrito existente al compartir con otro contexto de navegador. Incluyen un carrito vacío reutilizable, copia del enlace y mecanismos de recuperación.

![Diálogo de compartición con aviso de que el carrito es editable por quienes tengan el enlace](images/share.png)

### 4.4. Recorrido funcional y revisión manual con teclado

Para una revisión complementaria, utilizar Tab y Mayús + Tab para recorrer controles, Enter/Espacio para activarlos y Escape para cerrar diálogos según corresponda:

1. Introducir un término en el buscador y abrir el listado.
2. Aplicar un filtro y cambiar la página u orden.
3. Acceder a una ficha de producto.
4. Seleccionar una variante disponible y agregarla al carrito.
5. Abrir el carrito, modificar la cantidad y cerrarlo.
6. Abrir el diálogo Compartir en el catálogo y regresar a sus controles.

Comprobar foco visible, orden de navegación comprensible, nombres de controles y devolución del foco cuando corresponda. Esta lista es un procedimiento de revisión reproducible; las pruebas existentes acreditan los aspectos cubiertos por sus aserciones, no una certificación integral de accesibilidad.

## 5. Resultados de calidad

### Regresión funcional final

| Suite | Archivos / configuración | Aprobadas | Fallidas | Omitidas |
| --- | --- | ---: | ---: | ---: |
| Backend: Vitest y Supertest | 25 archivos | 346 | 0 | 0 |
| Frontend: Vitest y Testing Library | 77 archivos | 564 | 0 | 0 |
| Playwright E2E | 3 proyectos de viewport Chromium | 239 | 0 | 10 |
| **Total** | | **1.149** | **0** | **10** |

Estas son ejecuciones aprobadas de las suites locales registradas al cierre del desarrollo. En E2E el mismo escenario puede ejecutarse en más de una resolución; no se presenta el total como número de escenarios únicos. La corrida completa E2E descubrió 249 instancias y registró 239 aprobadas y 10 omitidas en aproximadamente 9,6 minutos. El tiempo corresponde a la suite de pruebas, no a un indicador de rendimiento de la tienda.

La compilación y el lint del frontend también finalizaron correctamente. Los workflows definen las verificaciones de calidad de cada capa.

### Motivo de las diez omisiones

En [filters.spec.ts](../tests/e2e/filters.spec.ts) hay escenarios condicionados por el diseño de la interfaz:

- Seis escenarios específicos del drawer móvil se omiten en escritorio: apertura/cierre, descarte de borrador, confirmación de filtros, limpieza inmediata, botón visible durante scroll y restitución de foco.
- Dos escenarios específicos del sidebar de escritorio se omiten en tablet y móvil: aplicación sin confirmación y expansión/colapso de secciones con teclado. Esto genera cuatro omisiones adicionales.

Estas condiciones dependen de la resolución y no se introdujeron para ignorar defectos de la última regresión.

### Regresiones detectadas y corregidas

Una ejecución completa anterior mostró 235 aprobadas, cuatro fallidas y diez omitidas. Los fallos correspondían a dos escenarios:

1. Cambio de departamento mientras una respuesta antigua de filtros estaba retenida: fallaba en los tres proyectos.
2. Selección de dos variantes del mismo producto: fallaba en tablet.

Se ajustó el flujo del primer test para utilizar el control real de limpiar filtros, manteniendo la respuesta antigua retenida y las aserciones de contexto vigente. En el segundo se esperó la información de producto antes de consultar los controles de variante.

Los dos escenarios se repitieron dos veces en escritorio, tablet y móvil: **12/12 aprobadas**. Posteriormente, la regresión completa terminó con 239 aprobadas, las diez omisiones esperadas y cero fallos. No se eliminó ninguno de esos escenarios ni se aumentaron sus timeouts para sobrepasar el problema.

## 6. Integración continua y trazabilidad

El repositorio dispone de tres workflows de GitHub Actions:

| Workflow | Evidencia |
| --- | --- |
| [Backend CI](../.github/workflows/backend.yml) | Dependencias, shared, base PostgreSQL, migraciones, seed, typecheck, Vitest/Supertest y build. |
| [Frontend CI](../.github/workflows/frontend.yml) | Dependencias, shared, ESLint, TypeScript, pruebas frontend y build. |
| [E2E & Accessibility CI](../.github/workflows/e2e.yml) | Arranque de infraestructura, health, Playwright, axe y reportes. |

Se generan reportes de pruebas y artefactos para inspección de resultados. El gate de cada workflow evalúa los outcomes para evitar que pasos fallidos queden ocultos por la generación posterior del informe.

El catálogo fallback y la omisión de generación inicial de vectores en CI separan la validación automatizada de la disponibilidad de fuentes comerciales externas y de la descarga de pesos del modelo. La inferencia y las consultas vectoriales también se han probado mediante generación real y pruebas controladas durante el desarrollo.

La entrega funcional conserva una historia incremental de ramas y merges. Algunos hitos comprobados en el historial:

| PR | Entregable |
| --- | --- |
| #9 | PLP responsive y paginación sincronizada con URL. |
| #10 | Filtros dinámicos. |
| #11 | Barra de catálogo, ordenamiento y vistas. |
| #12 | Detalle de producto y selección de SKU. |
| #13 | Encabezado, pie de página y navegación. |
| #14 | Carrito sincronizado y mini-carrito responsive. |
| #15 | Estanterías de recomendaciones en PDP y carrito. |
| #16 | Enlaces compartibles. |
| #17 | Búsqueda híbrida y autocompletado de productos. |

El recuento de 1.149 procede de las ejecuciones locales aportadas por el autor. Los resultados individuales de CI y sus reportes se consultan en GitHub; no se supone que sus tiempos o configuración de datos sean idénticos a la ejecución local.

## 7. Evidencias funcionales de inteligencia artificial

Durante la inicialización del catálogo de demostración se registraron 500 embeddings de productos y 50 embeddings de intenciones, todos de 384 dimensiones. La configuración de relaciones produjo 463 relaciones comerciales que alcanzaban 312 productos.

| Caso de uso | Evidencia observada |
| --- | --- |
| Buscar por significado o identidad | Consulta «agua mineral» con productos relacionados. |
| Búsqueda con atributos sin coincidencias completas | Consulta «camiseta roja», con aviso de resultados relacionados. |
| Completar un desayuno | Productos como leche, banano o arándanos complementan un producto de avena cuando existe evidencia suficiente. |
| Complementar tecnología | La PDP de un portátil presenta ratones como candidatos complementarios. |
| Contexto del carrito | Queso mozzarella recomendado explícitamente como complemento del pan. |

![Recomendación contextual de queso para un carrito que contiene pan](images/recommendations.png)

La cifra de relaciones no equivale a una métrica de precisión. No se ha realizado una evaluación estadística de calidad del ranking ni una prueba comercial de conversión.

## 8. Uso responsable de inteligencia artificial durante el desarrollo

Se empleó un asistente de IA generativa como apoyo para planear, proponer implementaciones, preparar pruebas, analizar errores del compilador y de Playwright, y organizar la documentación. El autor integró los cambios, ejecutó las pruebas, revisó las salidas y decidió el alcance y las correcciones. Las propuestas del asistente se consideraron hipótesis de trabajo, no evidencia de funcionamiento.

Ejemplos registrados de revisión y corrección:

| Propuesta o resultado inicial | Hallazgo / decisión del autor | Corrección y evidencia |
| --- | --- | --- |
| Mock asíncrono para una operación de Prisma. | El autor detectó que devolvía una Promise ordinaria, incompatible con la firma PrismaPromise requerida por TypeScript. | Se sustituyó por `mockResolvedValue` en fixtures controladas; registrado durante el PR de filtros. Typecheck y regresión posterior aprobados. |
| Combinar términos de búsqueda con OR de forma general. | Pruebas reales mostraron resultados ajenos, como frijoles rojos ante una consulta de tenis deportivos rojos. | AND entre conceptos y OR dentro de grupos de sinónimos, con ranking y relajación controlada. Evidencia en [parser](../apps/api/src/modules/search/services/query-parser.service.ts), [ranking](../apps/api/src/modules/search/services/search-ranking.service.ts) y [pruebas de búsqueda](../apps/api/src/modules/search/tests). |
| Selector de intención demasiado genérico para «atún». | Incluía alimento para gatos sabor atún e introducía una intención de ensalada incorrecta. | Se restringió el selector de atún de consumo humano mediante categoría y se verificó la regresión. Evidencia en [configuración de intenciones](../apps/api/scripts/recommendations/shopping-intents.config.ts) y [pruebas del recomendador](../apps/api/src/modules/recommendations/tests). |
| Interacción E2E asumida para cambiar filtros y seleccionar variantes. | La última regresión detectó fallos de flujo/sincronización de los tests. | Se corrigieron los pasos sin debilitar las comprobaciones finales; 12 repeticiones focalizadas y 239 E2E finales aprobadas. |

El uso de IA para apoyar el desarrollo es distinto del uso del modelo multilingüe E5 dentro del producto. E5 es un modelo preentrenado para embeddings; no se entrenó una red neuronal propia ni se afirma que genere respuestas de lenguaje natural para el consumidor.

## 9. Limitaciones y alcance excluido

- Sin autenticación, autorización por usuario, pagos, checkout, logística ni datos personales.
- Los carritos compartidos son editables por quienes posean su enlace; el modelo de acceso es demostrativo, no apto para producción.
- Catálogo reducido y calidad de atributos dependiente de las fuentes originales. No se implementó una reclasificación masiva de registros.
- Sin entrenamiento de modelos propios, personalización por histórico ni aprendizaje automático basado en transacciones.
- Sin medición de crecimiento de ticket, conversión o utilización real.
- No se ejecutaron auditorías independientes de rendimiento frontend ni auditorías de carga y seguridad backend como parte de la entrega final. Se mantienen las pruebas funcionales de teclado, accesibilidad y comportamiento existentes.
- La revisión textual de TypeScript confirmó que los patrones buscados no aparecían en apps/packages; no equivale a una auditoría exhaustiva de todos los archivos o reglas de tipos.

Las posibles mejoras están documentadas en [Arquitectura — Límites y evolución técnica](ARQUITECTURA.md#13-límites-y-evolución-técnica).

## 10. Conclusión

El MVP reúne una interfaz comercial funcional y un motor contextual respaldado por una arquitectura Full Stack modular. Los resultados registrados muestran la estabilidad de los escenarios automatizados cubiertos, con pruebas de negocio, integración y navegador. Las decisiones y limitaciones se exponen para facilitar la evaluación reproducible y una defensa técnica del proyecto.

El video de cuatro minutos permite revisar rápidamente la experiencia, el manual explica su uso, y el README reúne la propuesta de valor y las instrucciones necesarias para iniciar la solución.

---

[Volver al README](../README.md) · [Manual funcional](../MANUAL.md) · [Arquitectura técnica](ARQUITECTURA.md)
