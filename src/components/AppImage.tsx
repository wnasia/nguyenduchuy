import { ImgHTMLAttributes } from "react";

interface AppImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "loading" | "decoding"> {
  src: string;
  alt: string;
  /** Above-the-fold / LCP image: eager load with high fetch priority. Everything else is lazy. */
  priority?: boolean;
}

/**
 * Shared <img>: lazy + async-decoded by default. Pass width/height (or size the
 * parent with aspect-ratio) to avoid layout shift.
 */
const AppImage = ({ priority = false, ...props }: AppImageProps) => {
  // `fetchpriority` is not in React 18's DOM typings; the lowercase attribute is passed through.
  const extra = priority ? ({ fetchpriority: "high" } as Record<string, string>) : {};
  return (
    <img loading={priority ? "eager" : "lazy"} decoding="async" {...extra} {...props} />
  );
};

export default AppImage;
