import type { CSSProperties } from "react";

/**
 * One editorial photograph.
 *
 * The frame clips and the image scales a little on hover; colour is left
 * alone, so a shot of a real office or a real person looks like one. Any
 * softness is added by the section that uses it, not here.
 */
export function Photo({
  src,
  alt = "",
  className = "",
  position,
  eager = false,
}: {
  src: string;
  alt?: string;
  className?: string;
  /** object-position, when a crop would otherwise cut the subject. */
  position?: string;
  eager?: boolean;
}) {
  return (
    <div className={`ph ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        style={position ? ({ objectPosition: position } as CSSProperties) : undefined}
      />
    </div>
  );
}
