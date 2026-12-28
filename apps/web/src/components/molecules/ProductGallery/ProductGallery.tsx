import { useState } from "react";

import type { Sku } from "@cart-intent/shared";

import { ProductImage } from "../../atoms/ProductImage";
import { Button } from "../../atoms/Button";

import styles from "./ProductGallery.module.css";

interface ProductGalleryProps {
    images: readonly Sku["images"][number][];
    productName: string;
}

// Presenta las imágenes comerciales del producto o SKU.
//
// Permite seleccionar miniaturas y ampliar la imagen
// sin incorporar dependencias externas.

export function ProductGallery({
    images,
    productName,
}: ProductGalleryProps) {
    const [activeIndex, setActiveIndex] = useState(0);
    const [zoomed, setZoomed] = useState(false);

    const image = images[activeIndex] ?? images[0];

    function selectImage(index: number): void {
        setActiveIndex(index);
        setZoomed(false);
    }

    return (
        <section
            className={styles.gallery}
            aria-label="Imágenes del producto"
        >
            <div
                className={[
                    styles.hero,
                    zoomed ? styles.zoomed : "",
                ].filter(Boolean).join(" ")}
            >
                <ProductImage
                    src={image?.url}
                    alt={productName}
                    loading="eager"
                    className={styles.image}
                />
            </div>

            {images.length > 0 && (
                <div className={styles.controls}>
                    <div className={styles.thumbnails}>
                        {images.map((item, index) => (
                            <button
                                key={`${item.url}-${index}`}
                                type="button"
                                className={styles.thumbnail}
                                aria-label={`Mostrar imagen ${index + 1}`}
                                aria-pressed={activeIndex === index}
                                onClick={() => selectImage(index)}
                            >
                                <ProductImage
                                    src={item.url}
                                    alt=""
                                />
                            </button>
                        ))}
                    </div>

                    <Button
                        variant="secondary"
                        aria-pressed={zoomed}
                        onClick={() => setZoomed((value) => !value)}
                    >
                        Ampliar imagen
                    </Button>
                </div>
            )}
        </section>
    );
}