// Define la base de conocimiento del motor de recomendaciones.
// Permite relacionar productos con las intenciones utilizando
// información del catálogo, sin depender de UUID fijos.

export interface IntentProductSelector {
    categoryNames?: string[];
    nameIncludes?: string[];
    weight: number;
}

export interface ShoppingIntentDefinition {
    key: string;
    name: string;
    description: string;
    anchors: IntentProductSelector[];
    complements: IntentProductSelector[];
}

// Selecciona productos según uno o varios términos de su nombre.

function byName(
    ...nameIncludes: string[]
): IntentProductSelector {
    return {
        nameIncludes,
        weight: 1,
    };
}

// Selecciona productos pertenecientes a categorías específicas.

function byCategory(
    ...categoryNames: string[]
): IntentProductSelector {
    return {
        categoryNames,
        weight: 1,
    };
}

// Permite combinar categorías y nombres para obtener
// coincidencias más precisas dentro del catálogo.

function inCategory(
    categoryNames: string[],
    ...nameIncludes: string[]
): IntentProductSelector {
    return {
        categoryNames,
        nameIncludes,
        weight: 1,
    };
}

// Representa una señal secundaria de menor relevancia.
// No debe activar una intención de compra por sí sola.

function weak(
    selector: IntentProductSelector,
): IntentProductSelector {
    return {
        ...selector,
        weight: 0.35,
    };
}

function intent(
    key: string,
    name: string,
    description: string,
    anchors: IntentProductSelector[],
    complements: IntentProductSelector[],
): ShoppingIntentDefinition {
    return {
        key,
        name,
        description,
        anchors,
        complements,
    };
}

// Selectores reutilizables para productos que participan
// en diferentes intenciones de compra.

const food = {
    groundBeef: byName("molida de res"),
    spaghetti: byName("spaghetti"),
    fettuccine: byName("fettuccine"),
    tomato: byName("tomate chonto"),
    garlic: byName("ajo malla"),
    onion: byName("cebolla cabezona"),
    parmesan: byName("queso parmesano"),
    cream: byName("crema de leche"),
    chicken: byName(
        "filete de pechuga",
        "trozos de pechuga",
        "churrasco de pollo",
    ),
    shrimp: byName("camaron"),
    rice: byName("arroz"),
    carrot: byName("zanahoria"),
    corn: byName("maiz tierno"),
    lentils: byName("lenteja"),
    beans: byName("frijol"),
    chickpeas: byName("garbanzo"),
    avocado: byName("aguacate"),
    plantain: byName("platano"),
    lemon: byName("limon tahiti"),
    lettuce: byName("lechuga"),
    tuna: inCategory(
        [
            "Enlatados Y Conservas",
            "Enlatados y envasados",
        ],
        "atun",
    ),
    vinegar: byName("vinagre"),
    potato: byName("papa capira", "papa criolla"),
    fries: byName("papas a la francesa"),
    salt: byName("sal refisal"),
    oil: byCategory("Aceite", "Girasol"),
    sausage: byName("salchicha"),
    ketchup: byName("salsa de tomate"),
    eggs: byCategory("Huevos"),
    arepa: byCategory("Arepas"),
    mozzarella: byName("mozzarella", "mozarella"),
    butter: byCategory("Mantequillas"),
    bread: byName("pan tajado"),
    ham: byName("jamon"),
    milk: byName("leche entera", "leche deslactosada"),
    banana: byName("banano"),
    blueberries: byName("arandanos"),
    strawberry: byName("fresa congelada"),
    yogurt: byName("yogurt griego"),
    oats: byName("avena en hojuelas"),
    sugar: byName("azucar blanca", "azucar morena"),
    coffee: byName("cafe tostado"),
    cookies: byName("galleta"),
    toast: byName("tostada"),
    chocolate: byCategory("Chocolate De Mesa"),
};

export const SHOPPING_INTENTS: ShoppingIntentDefinition[] = [

    // --------------------------------------------------
    // ALIMENTACIÓN - 24 INTENCIONES
    // --------------------------------------------------

    intent(
        "pasta-bolognese",
        "Preparar pasta boloñesa",
        "Preparación de espaguetis con carne molida, tomate, ajo y queso parmesano.",
        [
            food.groundBeef,
            weak(food.tomato),
            weak(food.spaghetti),
        ],
        [
            food.spaghetti,
            food.tomato,
            food.garlic,
            food.parmesan,
        ],
    ),

    intent(
        "creamy-chicken-pasta",
        "Preparar pasta cremosa con pollo",
        "Preparación de fettuccine con pechuga de pollo, crema de leche y parmesano.",
        [
            food.chicken,
            weak(food.fettuccine),
        ],
        [
            food.fettuccine,
            food.cream,
            food.parmesan,
        ],
    ),

    intent(
        "shrimp-pasta",
        "Preparar pasta con camarones",
        "Preparación de pasta con camarones, ajo y crema de leche.",
        [food.shrimp],
        [
            food.fettuccine,
            food.garlic,
            food.cream,
        ],
    ),

    intent(
        "chicken-rice",
        "Preparar arroz con pollo",
        "Preparación de arroz con pollo, zanahoria y maíz tierno.",
        [
            food.chicken,
            weak(food.rice),
        ],
        [
            food.rice,
            food.carrot,
            food.corn,
        ],
    ),

    intent(
        "lentil-lunch",
        "Preparar almuerzo con lentejas",
        "Preparación de lentejas acompañadas de arroz, tomate y cebolla.",
        [food.lentils],
        [
            food.rice,
            food.onion,
            food.tomato,
        ],
    ),

    intent(
        "bean-lunch",
        "Preparar almuerzo con fríjoles",
        "Preparación de fríjoles con arroz, aguacate y plátano.",
        [food.beans],
        [
            food.rice,
            food.avocado,
            food.plantain,
        ],
    ),

    intent(
        "chickpea-salad",
        "Preparar ensalada de garbanzos",
        "Ensalada de garbanzos con tomate, cebolla y limón.",
        [food.chickpeas],
        [
            food.tomato,
            food.onion,
            food.lemon,
        ],
    ),

    intent(
        "tuna-salad",
        "Preparar ensalada de atún",
        "Ensalada de atún con lechuga, tomate y maíz tierno.",
        [food.tuna],
        [
            food.lettuce,
            food.tomato,
            food.corn,
        ],
    ),

    intent(
        "fresh-salad",
        "Preparar ensalada fresca",
        "Ensalada de lechuga, tomate, aguacate y vinagre.",
        [
            food.lettuce,
            weak(food.tomato),
        ],
        [
            food.tomato,
            food.avocado,
            food.vinegar,
        ],
    ),

    intent(
        "barbecue",
        "Preparar una parrillada",
        "Parrillada de carne, chorizo, papas y acompañamientos.",
        [
            byName("carne de res para asar"),
            byName("chorizo santarrosano"),
        ],
        [
            byName("chorizo santarrosano"),
            food.potato,
            food.salt,
        ],
    ),

    intent(
        "pork-and-potatoes",
        "Preparar cerdo con papas",
        "Preparación de lomo o chuleta de cerdo con papas y ajo.",
        [
            byName("lomo de cerdo", "chuleta de cerdo"),
        ],
        [
            food.potato,
            food.garlic,
            food.oil,
        ],
    ),

    intent(
        "salmon-vegetables",
        "Preparar salmón con verduras",
        "Preparación de filetes de salmón con verduras y limón.",
        [
            byName("filete de salmon", "filetes de salmon"),
        ],
        [
            food.lemon,
            byName("mix de verduras"),
            food.oil,
        ],
    ),

    intent(
        "fish-and-plantain",
        "Preparar pescado con plátano",
        "Preparación de tilapia o basa acompañada de plátano y limón.",
        [
            byName("filetes de tilapia", "postas de basa"),
        ],
        [
            food.plantain,
            food.lemon,
            food.oil,
        ],
    ),

    intent(
        "sausage-fries",
        "Preparar salchipapas",
        "Preparación de salchipapas con salchichas, papas francesas y salsa de tomate.",
        [food.sausage],
        [
            food.fries,
            food.ketchup,
        ],
    ),

    intent(
        "crispy-chicken",
        "Preparar pollo crocante",
        "Preparación de nuggets o pollo apanado con papas y salsa.",
        [
            byName(
                "nuggets de pollo",
                "milanesa de pollo",
                "pinchos de pollo apanado",
            ),
        ],
        [
            food.fries,
            food.ketchup,
        ],
    ),

    intent(
        "fried-plantain",
        "Preparar patacones",
        "Preparación de patacones con plátano, aceite y sal.",
        [food.plantain],
        [
            food.oil,
            food.salt,
        ],
    ),

    intent(
        "scrambled-eggs",
        "Preparar huevos pericos",
        "Desayuno de huevos revueltos con tomate, cebolla y arepas.",
        [food.eggs],
        [
            food.tomato,
            food.onion,
            food.arepa,
        ],
    ),

    intent(
        "cheese-arepas",
        "Preparar arepas con queso",
        "Desayuno o merienda de arepas con queso mozzarella y mantequilla.",
        [food.arepa],
        [
            food.mozzarella,
            food.butter,
        ],
    ),

    intent(
        "sandwich",
        "Preparar sándwiches",
        "Preparación de sándwiches con pan tajado, jamón, queso y lechuga.",
        [
            food.bread,
            byName("jamon sandwich"),
        ],
        [
            food.bread,
            food.ham,
            food.mozzarella,
            food.lettuce,
        ],
    ),

    intent(
        "oatmeal-breakfast",
        "Preparar desayuno con avena",
        "Desayuno de avena en hojuelas con leche, banano y arándanos.",
        [food.oats],
        [
            food.milk,
            food.banana,
            food.blueberries,
        ],
    ),

    intent(
        "fruit-smoothie",
        "Preparar batidos de frutas",
        "Preparación de batidos de fresa o banano con leche y yogur.",
        [
            food.strawberry,
            food.banana,
        ],
        [
            food.milk,
            food.yogurt,
        ],
    ),

    intent(
        "coffee-snack",
        "Preparar merienda con café",
        "Merienda de café acompañado de galletas, tostadas y azúcar.",
        [food.coffee],
        [
            food.cookies,
            food.toast,
            food.sugar,
        ],
    ),

    intent(
        "chocolate-breakfast",
        "Preparar desayuno con chocolate",
        "Desayuno de chocolate caliente con leche, pan y queso.",
        [food.chocolate],
        [
            food.milk,
            food.bread,
            food.mozzarella,
        ],
    ),

    intent(
        "natilla",
        "Preparar natilla",
        "Preparación de natilla casera con mezcla de natilla, leche y azúcar.",
        [
            byName("mezcla para natilla", "mezcla natilla"),
        ],
        [
            food.milk,
            food.sugar,
        ],
    ),

    // --------------------------------------------------
    // TECNOLOGÍA - 5 INTENCIONES
    // --------------------------------------------------

    intent(
        "laptop-work",
        "Trabajar con computador portátil",
        "Equipar un computador portátil con mouse y accesorios de trabajo.",
        [
            byName(
                "computador portatil",
                "portatil hp",
                "portatil lenovo",
                "macbook",
            ),
        ],
        [
            byCategory("Mouse"),
        ],
    ),

    intent(
        "pc-gaming",
        "Equipar computador gaming",
        "Equipar un computador portátil gaming con diadema y mouse.",
        [
            byName("portatil gaming"),
        ],
        [
            byName("diadema usb gamer"),
            byCategory("Mouse"),
        ],
    ),

    intent(
        "playstation-5-gaming",
        "Jugar videojuegos de PlayStation 5",
        "Complementar videojuegos de PlayStation 5 con controles DualSense compatibles.",
        [
            byName("juego play station 5"),
        ],
        [
            inCategory(
                ["Accesorios Videojuegos"],
                "dualsense",
                "control play station 5",
            ),
        ],
    ),

    intent(
        "desktop-computer",
        "Equipar computador de escritorio",
        "Equipar un computador All In One con teclado y mouse.",
        [
            byCategory("All In One"),
        ],
        [
            byCategory("Teclados", "Mouse"),
        ],
    ),

    intent(
        "home-office",
        "Equipar oficina en casa",
        "Organizar una oficina en casa con escritorio, computador, impresora y periféricos.",
        [
            byName("escritorio"),
            byName("computador portatil", "aio lenovo"),
        ],
        [
            byName("escritorio"),
            byCategory(
                "Impresoras y Multifuncionales",
                "Teclados",
                "Mouse",
            ),
        ],
    ),

    // --------------------------------------------------
    // MODA - 7 INTENCIONES
    // --------------------------------------------------

    intent(
        "men-casual-outfit",
        "Atuendo casual masculino",
        "Combinar camisetas y polos masculinos con pantalones y medias.",
        [
            byName(
                "polo hombre",
                "camiseta cuello v en algodon masculino",
            ),
        ],
        [
            byName(
                "pantalon hombre",
                "pantalon regular fit",
                "medias hombre",
            ),
        ],
    ),

    intent(
        "women-casual-outfit",
        "Atuendo casual femenino",
        "Combinar camisetas y blusas femeninas con pantalones.",
        [
            inCategory(
                ["Blusas Y Camisas"],
                "camiseta mujer",
            ),
        ],
        [
            byName("pantalon tipo culotte"),
        ],
    ),

    intent(
        "boys-outfit",
        "Atuendo infantil masculino",
        "Combinar camisetas y camisas para niños con joggers infantiles.",
        [
            inCategory(
                ["Camisas Y Camisetas"],
                "camiseta hugo",
                "camiseta marcos",
                "camisa maxi",
                "camisa tiago",
                "camiseta polo alan",
            ),
        ],
        [
            byName(
                "jogger cintura",
                "jogger en tejido de punto",
            ),
        ],
    ),

    intent(
        "girls-outfit",
        "Atuendo infantil femenino",
        "Combinar camisetas y blusas para niñas con jeans y faldas.",
        [
            inCategory(
                ["Camisas Y Camisetas"],
                "blusa ari",
                "blusa liz",
                "camiseta blanca nina",
                "camiseta elena",
                "camiseta paola",
                "camiseta roci",
                "lopuz gef",
            ),
        ],
        [
            byName(
                "jean cargo con bolsillos",
                "falda short",
            ),
        ],
    ),

    intent(
        "men-underwear",
        "Ropa interior masculina",
        "Complementar bóxers masculinos con camisetas interiores y medias.",
        [
            byCategory("Boxers"),
        ],
        [
            byName(
                "camiseta esqueleto",
                "camiseta manga sisa blanco",
                "medias hombre",
            ),
        ],
    ),

    intent(
        "women-underwear",
        "Ropa interior femenina",
        "Complementar brasieres femeninos con pantys.",
        [
            byCategory("Brasieres"),
        ],
        [
            inCategory(
                ["Pantys Y Fajas"],
                "panty",
                "brasilera",
            ),
        ],
    ),

    intent(
        "sportswear",
        "Vestimenta deportiva",
        "Combinar camisetas deportivas con pantalonetas, bermudas y medias.",
        [
            inCategory(
                ["Ropa Deportiva"],
                "camiseta",
            ),
        ],
        [
            inCategory(
                ["Ropa Deportiva"],
                "bermuda",
                "pantalon",
            ),
            byName("medias deportivas"),
        ],
    ),

    // --------------------------------------------------
    // HOGAR Y ELECTRODOMÉSTICOS - 8 INTENCIONES
    // --------------------------------------------------

    intent(
        "laundry",
        "Lavado de ropa",
        "Equipar una rutina de lavado de ropa con lavadora, detergente y suavizante.",
        [
            byCategory("Lavadoras", "Lavadoras-Secadoras"),
        ],
        [
            byCategory("Detergentes", "Suavizantes"),
            byName(
                "detergente liquido",
                "suavizante floral",
            ),
        ],
    ),

    intent(
        "home-organization",
        "Organizar el hogar",
        "Organización de objetos del hogar mediante canastos y cajas organizadoras.",
        [
            byName("canasto simil rattan"),
        ],
        [
            byCategory("Cajas Organizadoras"),
        ],
    ),

    intent(
        "dishwashing",
        "Lavar la vajilla",
        "Limpieza de vajilla y utensilios con lavaloza, portaesponja y toallas.",
        [
            byName("lavaloza", "lavaplatos liquido"),
        ],
        [
            byName("porta esponja", "toalla de cocina"),
        ],
    ),

    intent(
        "kitchen-cleaning",
        "Limpiar la cocina",
        "Limpieza de superficies de cocina con desengrasante y toallas de papel.",
        [
            byName("desengrasante"),
        ],
        [
            byName(
                "toalla cocina",
                "toalla de cocina",
            ),
        ],
    ),

    intent(
        "home-cleaning",
        "Limpiar el hogar",
        "Limpieza general de pisos y manejo de residuos del hogar.",
        [
            byName("limpia pisos"),
        ],
        [
            byName("bolsa hogar", "bolsa papelera"),
        ],
    ),

    intent(
        "table-setting",
        "Equipar la mesa",
        "Preparar una mesa con vajilla, vasos e individuales.",
        [
            byCategory("Vajillas"),
        ],
        [
            byCategory("Cristalería", "Textil Cocina"),
        ],
    ),

    intent(
        "social-gathering",
        "Organizar una reunión",
        "Preparar una reunión con platos desechables, vasos, tenedores y servilletas.",
        [
            inCategory(
                ["Desechables"],
                "plato",
            ),
        ],
        [
            inCategory(
                ["Desechables"],
                "vaso",
                "tenedor",
            ),
            byName("servilleta"),
        ],
    ),

    intent(
        "air-fryer",
        "Cocinar con freidora de aire",
        "Preparación de papas francesas, nuggets y alimentos apanados en freidora de aire.",
        [
            byCategory("Freidoras De Aire"),
        ],
        [
            food.fries,
            byName(
                "nuggets de pollo",
                "milanesa de pollo",
            ),
        ],
    ),

    // --------------------------------------------------
    // CUIDADO PERSONAL - 4 INTENCIONES
    // --------------------------------------------------

    intent(
        "body-care",
        "Cuidado corporal",
        "Rutina de cuidado corporal con jabón líquido, crema corporal y toalla.",
        [
            byCategory("Jabonería"),
        ],
        [
            byCategory("Cremas Corporales", "Toallas"),
        ],
    ),

    intent(
        "hair-care",
        "Cuidado y arreglo del cabello",
        "Rutina de cuidado del cabello con shampoo y accesorios de peinado.",
        [
            byCategory("Shampoo"),
        ],
        [
            byCategory("Planchas Para El Cabello"),
        ],
    ),

    intent(
        "baby-care",
        "Higiene infantil",
        "Rutina de higiene infantil con shampoo para bebé y toallas húmedas.",
        [
            byCategory("Higiene Infantil"),
        ],
        [
            byName(
                "toallas humedas little angels",
                "toallitas humedas little angels",
            ),
        ],
    ),

    intent(
        "personal-accessories",
        "Organizar accesorios personales",
        "Organizar artículos personales mediante cosmetiqueras y joyeros.",
        [
            byName("cosmetiquera"),
        ],
        [
            byName("joyero compacto"),
        ],
    ),

    // --------------------------------------------------
    // MASCOTAS - 2 INTENCIONES
    // --------------------------------------------------

    intent(
        "cat-care",
        "Alimentación y cuidado de gatos",
        "Cuidado de gatos mediante alimento específico para felinos y arena sanitaria.",
        [
            byName(
                "whiskas",
                "felix",
                "mirringo",
                "don kat",
            ),
        ],
        [
            byName("arena unikat"),
        ],
    ),

    intent(
        "dog-feeding",
        "Alimentación de perros",
        "Complementar alimento seco de perros adultos con alimento húmedo compatible.",
        [
            inCategory(
                ["Alimento Seco"],
                "chunky",
                "dog chow",
            ),
        ],
        [
            inCategory(
                ["Alimento Húmedo"],
                "pedigree",
                "wow can",
            ),
        ],
    ),
];