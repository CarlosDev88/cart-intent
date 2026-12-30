# CartIntent — Manual de usuario

**Versión:** MVP 0.1.0 · Diciembre de 2026  
**Autor:** Carlos Rueda

CartIntent es un prototipo funcional de comercio electrónico que ayuda a encontrar productos y descubrir artículos que complementan una compra. Este manual explica cómo recorrer la tienda, utilizar sus herramientas de búsqueda y filtrado, gestionar el carrito y compartir una selección con otra persona. No requiere conocimientos de programación.

[▶ Ver demostración funcional de CartIntent (aprox. 4 minutos)](https://youtu.be/HgbSmLWZm3g) · [Volver al README](README.md)

## Contenido

- [1. Acceso y navegación](#1-acceso-y-navegación)
- [2. Explorar el catálogo](#2-explorar-el-catálogo)
- [3. Buscar productos](#3-buscar-productos)
- [4. Filtrar resultados](#4-filtrar-resultados)
- [5. Ordenar, cambiar la vista y navegar entre páginas](#5-ordenar-cambiar-la-vista-y-navegar-entre-páginas)
- [6. Consultar el detalle de un producto](#6-consultar-el-detalle-de-un-producto)
- [7. Elegir variantes](#7-elegir-variantes)
- [8. Administrar el carrito](#8-administrar-el-carrito)
- [9. Descubrir productos complementarios](#9-descubrir-productos-complementarios)
- [10. Compartir una búsqueda y su carrito](#10-compartir-una-búsqueda-y-su-carrito)
- [11. Uso en celulares, tabletas y con teclado](#11-uso-en-celulares-tabletas-y-con-teclado)
- [12. Mensajes y situaciones frecuentes](#12-mensajes-y-situaciones-frecuentes)
- [13. Recorrido de demostración](#13-recorrido-de-demostración)
- [14. Alcance y limitaciones](#14-alcance-y-limitaciones)

## 1. Acceso y navegación

Una vez que la aplicación esté en funcionamiento, abre [http://localhost:5173](http://localhost:5173) en el navegador. Las instrucciones para ponerla en marcha se encuentran en el [README](README.md).

En la parte superior de la tienda encontrarás:

- **CartIntent:** permite regresar al catálogo principal.
- **Buscador:** localiza productos desde cualquier pantalla de la tienda.
- **Supermercado, Electro y Hogar y decoración:** accesos de navegación por departamentos comerciales.
- **Carrito:** permite consultar los productos agregados; su indicador muestra el número de unidades.

La tienda utiliza pesos colombianos (COP). Los precios, las imágenes y la disponibilidad corresponden al catálogo de demostración y no constituyen ofertas comerciales vigentes.

## 2. Explorar el catálogo

Al ingresar se muestra **Todos los productos**. El catálogo de la demostración contiene 500 productos, distribuidos en diferentes departamentos, como supermercado, moda, tecnología y hogar.

![Catálogo principal con 500 resultados, filtros, controles de presentación y tarjetas de productos](docs/images/catalog.png)

*Figura 1. Catálogo principal en escritorio.*

Cada tarjeta presenta la imagen, el nombre, la marca o categoría cuando está disponible, el precio y una acción comercial:

- **Agregar al carrito:** incorpora una unidad cuando el producto no requiere elegir otra opción.
- **Elegir opciones:** abre la ficha de productos que tienen variantes.
- Un precio anterior tachado indica que existe un precio de referencia superior al actual.

Selecciona la imagen o el nombre de un producto para consultar sus detalles. El número de resultados refleja el conjunto de productos que coincide con la selección actual, no solamente los visibles en la pantalla.

## 3. Buscar productos

### 3.1. Búsqueda por palabras y significado

1. Escribe el nombre, una característica o una descripción breve en **¿Qué estás buscando?**.
2. Pulsa Enter o selecciona el icono de lupa.
3. Consulta el listado de resultados.
4. Si lo necesitas, utiliza los filtros para precisar la selección.

La búsqueda tiene en cuenta tanto las palabras escritas como su significado. Por ejemplo, puedes escribir «agua mineral» para localizar productos relacionados, aunque su nombre no coincida exactamente con esa expresión.

Cuando no se encuentran coincidencias con todos los términos, la tienda puede mostrar alternativas relacionadas y comunicarlo mediante un mensaje. Esto no significa que todos los resultados cumplan todas las características solicitadas.

![Resultados para camiseta roja con aviso de coincidencias relacionadas](docs/images/search.png)

*Figura 2. Búsqueda de «camiseta roja»: la tienda avisa que muestra resultados relacionados porque no encontró coincidencias con todos los términos. Algunas prendas son de otros colores.*

Para exigir una característica concreta, utiliza el filtro correspondiente cuando esté disponible. El botón con una X del buscador permite borrar el texto y salir de la búsqueda.

### 3.2. Autocompletado con productos

Mientras escribes, aparece una selección de productos relacionados debajo del buscador, siempre que existan resultados.

![Autocompletado de camiseta roja con tarjetas de producto, acciones de compra y enlace al listado completo](docs/images/autocomplete.png)

*Figura 3. Vista previa de resultados desde el buscador.*

Puedes:

- Desplazarte horizontalmente por las tarjetas.
- Ver los precios antes de entrar al listado completo.
- Abrir la ficha de un artículo mediante su imagen o nombre.
- Pulsar **Agregar al carrito** cuando el producto no necesita elegir una variante.
- Pulsar **Elegir opciones** si requiere una talla, un color u otra variante.
- Seleccionar **Ver todos los productos** (el botón muestra el total encontrado) para abrir la página de resultados.

Durante una nueva búsqueda, la tienda evita presentar como actuales las respuestas de consultas anteriores. Espera a que aparezcan los resultados del texto que acabas de escribir.

## 4. Filtrar resultados

Los filtros permiten reducir el catálogo o los resultados de una búsqueda sin volver a escribir el término. Las opciones se adaptan a los productos que pueden corresponder a la selección.

| Filtro | Para qué sirve |
| --- | --- |
| Departamento | Acotar a una división comercial. |
| Categoría | Refinar el tipo de producto dentro del catálogo. |
| Marca | Seleccionar uno o varios fabricantes o marcas. |
| Precio | Definir un intervalo de precios. |
| Color | Elegir colores cuando existen productos con ese atributo. |
| Talla | Elegir tallas cuando existen productos con ese atributo. |

1. Abre la sección de filtro que necesitas.
2. Marca la opción deseada. Puedes combinar diferentes grupos de filtros.
3. Para el precio, ajusta el rango mediante el deslizador o los campos correspondientes y confirma el intervalo con su botón **Aplicar**.
4. Revisa el contador de resultados y las tarjetas.
5. Desmarca una opción para retirarla o pulsa **Limpiar filtros** para quitar las selecciones.

![Catálogo filtrado por Ropa y Accesorios y categoría Hombre](docs/images/filters.png)

*Figura 4. Selección de departamento y categoría con tres productos coincidentes.*

Los números junto a las opciones indican cuántos productos corresponden a ellas en el contexto de los filtros. El catálogo no obliga a elegir talla o color en búsquedas donde esos atributos no aplican.

En escritorio, los filtros de selección se aplican directamente. En celulares y tabletas, pulsa **Filtrar**, realiza los cambios en el panel y confirma con **Filtrar** para aplicarlos. Cerrar el panel sin confirmar descarta los cambios pendientes; **Limpiar filtros** elimina inmediatamente los filtros aplicados.

Si necesitas cambiar de departamento y la categoría actual limita las alternativas visibles, desmarca primero el departamento o utiliza **Limpiar filtros**.

## 5. Ordenar, cambiar la vista y navegar entre páginas

En la barra de controles del catálogo puedes organizar los resultados.

- **Predeterminado:** mantiene el orden propuesto por el sistema.
- **Menor precio / Mayor precio:** ordena los artículos por su precio.
- **Nombre A-Z / Nombre Z-A:** ordena alfabéticamente.
- **Vista en cuadrícula:** muestra tarjetas en columnas.
- **Vista en lista:** muestra los productos en filas.

Utiliza la paginación al pie de los resultados para avanzar o retroceder entre páginas. En cada página se muestran hasta 20 productos. Cambiar la vista no altera los productos encontrados; ordenar o refinar la selección puede regresar a la primera página.

La búsqueda, los filtros, la página, el orden y la vista pueden conservarse en la dirección del navegador. En el catálogo también puedes copiar el enlace compartible para recuperar ese contexto.

## 6. Consultar el detalle de un producto

Selecciona un producto para abrir su ficha individual.

![Detalle de un portátil HP con galería, precio, disponibilidad, cantidad y recomendaciones de accesorios](docs/images/product-detail.png)

*Figura 5. Detalle de producto con galería de imágenes y recomendaciones complementarias.*

En esta pantalla puedes:

1. Consultar el nombre, marca, referencia, precio y disponibilidad.
2. Seleccionar miniaturas para cambiar la imagen principal.
3. Pulsar **Ampliar imagen** para examinarla con mayor detalle.
4. Consultar la descripción y especificaciones, cuando el producto dispone de esa información.
5. Elegir la cantidad, y las variantes cuando correspondan.
6. Pulsar **Agregar al carrito**.
7. Explorar la sección **Completa tu compra**, cuando existen recomendaciones válidas.

Pulsa **Volver a resultados** para regresar al listado desde el cual llegaste. Así puedes continuar explorando la selección anterior.

## 7. Elegir variantes

Algunos productos, especialmente ropa y calzado, tienen diferentes tallas o colores. Cada combinación puede tener un precio o una disponibilidad propios.

![Selector de color y talla con variante disponible y talla S deshabilitada](docs/images/sku-selection.png)

*Figura 6. Selección de color y talla de un bóxer; la talla M está seleccionada.*

1. Desde el catálogo pulsa **Elegir opciones**.
2. Selecciona el color.
3. Selecciona una talla disponible.
4. Comprueba el mensaje de disponibilidad.
5. Indica la cantidad y pulsa **Agregar al carrito**.

Si una combinación no está disponible, la opción puede aparecer deshabilitada. Cambia el color o la talla para consultar alternativas. El botón de agregar se habilita cuando la selección corresponde a una variante disponible y la cantidad es válida.

Si no es necesario seleccionar una dimensión, la tienda puede resolverla automáticamente. En determinados productos, la elección se presenta como una lista de variantes en lugar de una combinación de talla y color.

Puedes agregar dos variantes distintas del mismo producto al carrito; se administran como artículos independientes.

## 8. Administrar el carrito

Pulsa el icono de carrito en la parte superior para abrir **Tu carrito**. La información permanece coordinada con el catálogo, las fichas de producto y el autocompletado.

![Carrito con tres productos, cantidades y subtotal de 57.470 pesos colombianos](docs/images/minicart.png)

*Figura 7. Carrito con leche, pan y huevos, una unidad de cada producto.*

### Agregar, modificar y eliminar

- Pulsa **Agregar al carrito** o **Agregar** desde una tarjeta, una ficha o una recomendación.
- Usa **+** y **−** para aumentar o reducir las unidades.
- Usa el icono de papelera para eliminar un artículo.
- Consulta el subtotal de cada artículo, el total de unidades y el subtotal general.
- Pulsa **Seguir comprando** o la X para cerrar el panel sin perder los productos.

Los cambios se muestran inmediatamente. Si una operación no puede completarse —por ejemplo, porque no hay stock suficiente— la tienda informa del problema y recupera el estado anterior confirmado del carrito.

### Conservar la compra

El carrito se conserva al navegar entre pantallas y al recargar la página mientras se mantenga el enlace asociado al carrito. Puedes recuperarlo en otro navegador mediante ese mismo enlace, siempre que ambos tengan acceso a la misma instalación del sistema.

La disponibilidad de los artículos puede cambiar. Si una variante está agotada, desactivada o no tiene suficientes unidades, revisa el aviso y reduce la cantidad cuando sea posible o elimina el artículo afectado.

## 9. Descubrir productos complementarios

El objetivo central de CartIntent es facilitar la venta cruzada: sugerir artículos que aporten valor a la compra actual, en lugar de ofrecer únicamente productos parecidos.

### Desde una ficha de producto

1. Abre la ficha de un artículo.
2. Busca la sección **Completa tu compra**.
3. Explora las recomendaciones con las flechas o el desplazamiento cuando haya más opciones.
4. Consulta sus precios y, cuando se muestre, el motivo de la recomendación.
5. Agrega el artículo o abre su ficha para seleccionar una variante.

Por ejemplo, la ficha de un portátil puede mostrar ratones como accesorios complementarios, como se observa en la figura 5.

### Desde el carrito

1. Añade uno o varios productos.
2. Abre **Tu carrito**.
3. Desplázate hasta **Completa tu compra**.
4. Revisa la sugerencia y su explicación.
5. Pulsa **Agregar** si te interesa.

![Recomendación de queso mozzarella como complemento del pan en el carrito](docs/images/recommendations.png)

*Figura 8. El carrito recomienda queso mozzarella y explica que complementa el pan tajado seleccionado.*

Las recomendaciones se actualizan según los productos consultados o agregados al carrito. El sistema evita ofrecer como complemento un artículo que ya está en la selección y descarta productos que no están disponibles. Cuando no encuentra complementos suficientemente relacionados, puede no mostrar sugerencias; no es necesario completar la sección con productos arbitrarios.

## 10. Compartir una búsqueda y su carrito

La función **Compartir** está disponible en el catálogo y en los resultados de búsqueda, no en la ficha de producto.

![Diálogo Compartir búsqueda con enlace, advertencia sobre el carrito y opciones de copia](docs/images/share.png)

*Figura 9. Diálogo para compartir el contexto del catálogo y un carrito existente.*

1. Realiza una búsqueda o configura los filtros, el orden, la vista y la página que deseas compartir.
2. Agrega productos al carrito si quieres compartir también la compra.
3. Pulsa **Compartir**.
4. Revisa el enlace de la búsqueda.
5. Pulsa **Copiar enlace** o **Compartir en otras apps** si tu navegador admite esa opción.
6. La persona que abre el enlace puede recuperar el contexto de exploración y, cuando existe, el mismo carrito.

Si el navegador no permite copiar automáticamente, selecciona el texto del enlace y cópialo de forma manual.

**Importante:** el enlace de un carrito compartido concede acceso a sus productos y permite modificarlos; no es una copia independiente ni un carrito privado. Compártelo solo con las personas apropiadas. Si todavía no existe un carrito, compartir la búsqueda no crea uno automáticamente. Las recomendaciones disponibles se calculan a partir del contexto recuperado; el enlace no congela una lista de sugerencias.

Los enlaces de una instalación local (`localhost`) funcionan desde navegadores que pueden alcanzar esa instalación. Para compartirlos con personas en otros equipos, la aplicación tendría que estar disponible en una dirección accesible para ellas.

## 11. Uso en celulares, tabletas y con teclado

CartIntent adapta su interfaz al tamaño de pantalla y mantiene las acciones principales disponibles.

![Vista móvil del catálogo en lista, con buscador, carrito y controles de filtrado y ordenamiento](docs/images/mobile.png)

*Figura 10. Catálogo en un celular, con controles de filtro, compartir, ordenar y cambiar el tipo de vista.*

En pantallas pequeñas:

- El buscador y el carrito siguen accesibles en la cabecera.
- Los filtros se abren desde el botón **Filtrar**.
- Puedes cambiar el orden y alternar entre cuadrícula y lista.
- El autocompletado y las recomendaciones permiten explorar artículos horizontalmente.
- Los paneles de detalle y carrito se adaptan al espacio disponible.

También puedes recorrer los controles con Tab y Mayús + Tab, activar botones con Enter o Espacio y cerrar los diálogos que lo permiten mediante Escape. La interfaz utiliza nombres accesibles para sus controles y devuelve el foco cuando se cierran determinados paneles.

## 12. Mensajes y situaciones frecuentes

| Situación | Qué hacer |
| --- | --- |
| La aplicación está cargando | Espera a que termine la consulta. Los resultados pueden actualizarse después de buscar, filtrar o cambiar de página. |
| No se encontraron productos | Verifica el término, prueba otra descripción o limpia los filtros. |
| Resultados relacionados con una búsqueda incompleta | Lee el aviso; precisa el término o utiliza filtros para aplicar condiciones concretas. |
| No se pudieron cargar los productos o el detalle | Pulsa **Reintentar** cuando aparezca, o vuelve a abrir la pantalla después de comprobar que la aplicación está funcionando. |
| El botón Agregar al carrito está deshabilitado | Selecciona una variante disponible, corrige la cantidad o espera a que finalice una operación en curso. |
| No hay stock suficiente | Reduce la cantidad si es posible o elimina el producto. Comprueba los mensajes del carrito. |
| Una modificación del carrito fue rechazada | Revisa el aviso. La tienda recupera el estado confirmado anterior; vuelve a intentar la operación con una cantidad válida. |
| No se muestran recomendaciones | Puede no haber complementos pertinentes y disponibles para el contexto actual. Continúa explorando o cambia la selección. |
| No se pudo copiar el enlace | Selecciona y copia manualmente el texto del enlace. |
| El enlace no abre en otro equipo | Comprueba que el equipo pueda acceder a la misma instalación del sistema. |

## 13. Recorrido de demostración

Para conocer las funcionalidades principales en pocos minutos:

1. Abre el catálogo y utiliza el buscador con «camiseta roja».
2. Explora las sugerencias y abre todos los resultados; observa el aviso si la búsqueda devuelve alternativas relacionadas.
3. Prueba una combinación de departamento, categoría y marca. Cambia el orden y la vista.
4. Abre un producto con variantes, elige talla y color disponibles y agrégalo al carrito.
5. Regresa al catálogo, limpia la búsqueda y agrega artículos complementarios de supermercado, por ejemplo pan, leche y huevos.
6. Abre el carrito y consulta **Completa tu compra**. Puedes explorar una sugerencia de queso para el pan si aparece en el contexto actual.
7. Ajusta una cantidad y elimina un producto para observar los cambios en los subtotales.
8. Regresa al listado, selecciona **Compartir** y abre el enlace en otra pestaña o navegador conectado al mismo sistema.
9. Comprueba que puedes recuperar la búsqueda, los filtros y el carrito compartido.

También puedes seguir el [video de demostración completo](https://youtu.be/HgbSmLWZm3g). Los resultados específicos, las sugerencias, los precios y el stock pueden variar según los datos disponibles.

## 14. Alcance y limitaciones

CartIntent es un **MVP demostrativo**, centrado en la exploración del catálogo, la búsqueda inteligente, el carrito y las recomendaciones contextuales de productos complementarios.

No incluye cuentas de clientes, autenticación, pagos, checkout, despacho, facturación ni gestión administrativa del comercio. El subtotal del carrito es informativo y no representa una compra realizada.

El catálogo y las recomendaciones ilustran cómo la venta cruzada podría ayudar a aumentar el valor de una compra; no se ha medido un incremento real de ventas. La calidad de los resultados depende de la información de los productos, las reglas comerciales y su disponibilidad.

---

[Inicio del proyecto](README.md) · [Documentación de arquitectura](docs/ARQUITECTURA.md) · [Informe final](docs/INFORME-FINAL.md)
