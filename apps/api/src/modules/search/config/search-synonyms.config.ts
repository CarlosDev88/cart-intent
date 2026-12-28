// Agrupamos palabras que representan el mismo tipo de producto
// para encontrar coincidencias aunque el usuario utilice
// términos diferentes a los registrados en el catálogo.

export const SEARCH_SYNONYMS = [
    ["tenis", "zapatilla", "zapatillas"],
    ["portatil", "portatiles", "laptop", "laptops", "notebook"],
    ["nevera", "neveras", "refrigerador", "refrigeradores"],
    ["celular", "celulares", "smartphone", "smartphones"],
    ["camiseta", "camisetas", "playera", "remera"],
    ["audifonos", "auriculares"],
    ["gafas", "anteojos"],
    // Tecnología y electrodomésticos
    ["portatil", "portatiles", "laptop", "laptops", "notebook"],
    ["computador", "computadora", "ordenador"],
    ["nevera", "neveras", "refrigerador", "refrigeradores", "frigorifico"],
    ["celular", "celulares", "smartphone", "smartphones"],
    ["audifonos", "auriculares"],
    ["televisor", "televisores", "tv"],
    ["mouse", "raton"],

    // Moda y accesorios
    ["tenis", "zapatilla", "zapatillas"],
    ["camiseta", "camisetas", "playera", "remera"],
    ["jean", "jeans", "vaquero", "vaqueros"],
    ["chaqueta", "campera"],
    ["gafas", "anteojos"],
    ["maleta", "valija"],

    // Alimentos
    ["papa", "papas", "patata", "patatas"],
    ["aguacate", "palta"],
    ["banano", "banana"],
    ["frijol", "frijoles", "frejol", "poroto", "porotos"],
    ["durazno", "melocoton"],
    ["fresa", "frutilla"],
    ["tomate", "jitomate"],
    ["remolacha", "betabel"],

    // Cuidado personal
    ["champu", "shampoo"],

    // Papelería
    ["esfero", "boligrafo"],
] as const;