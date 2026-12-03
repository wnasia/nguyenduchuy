import { useEffect } from "react";

export const SITE_URL = "https://nguyenduchuy.io.vn";

export interface PageMeta {
  /** Full document title (Vietnamese). */
  title: string;
  /** Meta description (Vietnamese), ideally <= 160 chars. */
  description?: string;
  /** Canonical path, e.g. "/stories" or "/story/my-slug". "/" or "" = home. Query strings are never included. */
  path: string;
  /** og:type, defaults to "website". */
  type?: "website" | "article";
  /** Absolute or relative image URL for og:image / twitter:image. Falls back to the default from index.html. */
  image?: string | null;
  /** Emit robots noindex,nofollow (private/utility pages, 404). */
  noindex?: boolean;
}

const upsertMeta = (attr: "name" | "property", key: string, content: string | null) => {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (content === null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

const upsertCanonical = (href: string) => {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
};

/** Resolves a possibly-relative URL against the site origin. */
export const absoluteUrl = (url: string) => {
  try {
    return new URL(url, SITE_URL).href;
  } catch {
    return url;
  }
};

// og:image / twitter:image defaults as shipped in index.html, captured on first use.
let defaultOgImage: string | null | undefined;
let defaultTwitterImage: string | null | undefined;
const readMeta = (attr: "name" | "property", key: string) =>
  document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)?.getAttribute("content") ?? null;

export const canonicalUrl = (path: string) => {
  const clean = path.split(/[?#]/)[0].replace(/\/+$/, "");
  return clean ? `${SITE_URL}${clean.startsWith("/") ? clean : `/${clean}`}` : SITE_URL;
};

/**
 * Sets title, description, canonical, Open Graph / Twitter text tags and robots
 * for the current route. og:image is intentionally left to index.html.
 */
export const usePageMeta = ({ title, description, path, type = "website", noindex = false, image }: PageMeta) => {
  useEffect(() => {
    if (defaultOgImage === undefined) {
      defaultOgImage = readMeta("property", "og:image");
      defaultTwitterImage = readMeta("name", "twitter:image");
    }
    const url = canonicalUrl(path);
    document.title = title;
    upsertCanonical(url);
    upsertMeta("property", "og:title", title);
    upsertMeta("name", "twitter:title", title);
    upsertMeta("property", "og:url", url);
    upsertMeta("property", "og:type", type);
    if (description) {
      upsertMeta("name", "description", description);
      upsertMeta("property", "og:description", description);
      upsertMeta("name", "twitter:description", description);
    }
    const ogImage = image ? absoluteUrl(image) : defaultOgImage ?? null;
    const twImage = image ? absoluteUrl(image) : defaultTwitterImage ?? null;
    upsertMeta("property", "og:image", ogImage);
    upsertMeta("name", "twitter:image", twImage);
    upsertMeta("name", "robots", noindex ? "noindex, nofollow" : null);
  }, [title, description, path, type, noindex, image]);
};
