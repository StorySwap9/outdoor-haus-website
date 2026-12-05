import Image from "next/image";

export function hasEmbeddedKitchenTitle(src: string) {
  return src === "/kitchens/cabinet-finishes/OH-K02-signature-olive.webp";
}

export function KitchenRender({ src, alt, sizes }: { src: string; alt: string; sizes: string }) {
  const hasEmbeddedTitle = hasEmbeddedKitchenTitle(src);
  // The title sits entirely on the wall above the kitchen. Frame the image
  // from the bottom to keep the full cabinetry and original proportions.
  return (
    <div className={`relative overflow-hidden bg-sand ${hasEmbeddedTitle ? "aspect-[2.16/1]" : "aspect-[2/1]"}`}>
      <Image src={src} alt={alt} fill sizes={sizes} className={hasEmbeddedTitle ? "object-cover object-bottom" : "object-contain"} />
    </div>
  );
}
