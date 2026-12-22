"use client";

import { useEffect, useState } from "react";

class SvgMarkupError extends Error {
  override name = "SvgMarkupError";
}

async function fetchSvg(url: string, signal: AbortSignal): Promise<string> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new SvgMarkupError(`could not load ${url}: HTTP ${response.status}`);
  const markup = await response.text();
  if (!markup.trimStart().startsWith("<svg")) throw new SvgMarkupError(`${url} is not an SVG document`);
  return markup;
}

export function useSvgMarkup(url: string): string | null {
  const [markup, setMarkup] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchSvg(url, controller.signal)
      .then(setMarkup)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) console.error(error);
      });
    return () => controller.abort();
  }, [url]);

  return markup;
}
