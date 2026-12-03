import { useEffect } from "react";

/**
 * Injects a <script type="application/ld+json"> into <head> while mounted.
 * Pass null/undefined to render nothing. `id` keeps one script per purpose.
 */
export const useJsonLd = (id: string, data: Record<string, unknown> | null | undefined) => {
  const json = data ? JSON.stringify(data).replace(/</g, "\u003c") : null;

  useEffect(() => {
    if (!json) return;
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = `jsonld-${id}`;
    el.textContent = json;
    document.head.appendChild(el);
    return () => {
      el.remove();
    };
  }, [id, json]);
};
