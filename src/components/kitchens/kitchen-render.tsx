import Image from "next/image";

export function KitchenRender({ src, alt, sizes }: { src: string; alt: string; sizes: string }) {
  const signaturePerspective = src.startsWith("/kitchens/cabinet-finishes/OH-K02-signature-");
  return (
    <div className={`relative overflow-hidden bg-sand ${signaturePerspective ? "aspect-video" : "aspect-[2/1]"}`}>
      <Image src={src} alt={alt} fill sizes={sizes} className="object-contain" />
    </div>
  );
}
