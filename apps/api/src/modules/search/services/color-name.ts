// normalizador de colores para pasar de exagecimal los
// skus que tienen colores a palabras

const PALETTE = [
    ["negro", 0, 0, 0],
    ["blanco", 255, 255, 255],
    ["gris", 128, 128, 128],
    ["rojo", 255, 0, 0],
    ["azul", 0, 0, 255],
    ["verde", 0, 128, 0],
    ["amarillo", 255, 255, 0],
    ["naranja", 255, 165, 0],
    ["morado", 128, 0, 128],
    ["rosado", 255, 192, 203],
    ["marrón", 139, 69, 19],
    ["beige", 245, 245, 220],
] as const;

// Identifica el color aproximado más cercano al código hexadecimal.
export function getColorName(value: string): string {
    if (!/^#[0-9a-f]{6}$/i.test(value)) {
        return value;
    }

    const r = parseInt(value.slice(1, 3), 16);
    const g = parseInt(value.slice(3, 5), 16);
    const b = parseInt(value.slice(5, 7), 16);

    let closestColor: string = value;
    let minimumDistance = Infinity;

    for (const [name, red, green, blue] of PALETTE) {
        const distance =
            (r - red) ** 2 +
            (g - green) ** 2 +
            (b - blue) ** 2;

        if (distance < minimumDistance) {
            minimumDistance = distance;
            closestColor = name;
        }
    }

    return `${closestColor} (${value})`;
}