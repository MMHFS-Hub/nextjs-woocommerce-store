type Props = {
  /** A file in /public without its ending, or the full address of a picture. */
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  /** Pictures that are seen first are loaded first. */
  first?: boolean;
};

const isOwn = (src: string) => !/\.\w{3,4}(\?.*)?$/.test(src);

/** A photo as AVIF, whose colours run without steps, and as WebP for older browsers. */
export function Photo({ src, first, alt, ...rest }: Props) {
  const own = isOwn(src);

  return (
    <picture>
      {own && <source type="image/avif" srcSet={`${src}.avif`} />}
      <img
        src={own ? `${src}.webp` : src}
        alt={alt}
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : "auto"}
        decoding="async"
        {...rest}
      />
    </picture>
  );
}
