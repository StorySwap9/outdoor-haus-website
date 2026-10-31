import Image from "next/image";

type PlaceholderImageProps = {
  src: string;
  alt: string;
  sizes: string;
  label?: string;
  showLabel?: boolean;
  priority?: boolean;
  quality?: number;
  imageClassName?: string;
};

export function PlaceholderImage({
  src,
  alt,
  sizes,
  label = "Placeholder",
  showLabel = true,
  priority = false,
  quality,
  imageClassName = "object-center",
}: PlaceholderImageProps) {
  return (
    <>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        preload={priority}
        {...(typeof quality === "number" ? { quality } : {})}
        className={`object-cover ${imageClassName} transition-transform duration-500 ease-out group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100`}
      />
      {showLabel ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 z-10 border border-charcoal/15 bg-sand px-2.5 py-1 text-[0.65rem] font-medium tracking-[0.18em] text-charcoal uppercase"
        >
          {label}
        </span>
      ) : null}
    </>
  );
}
