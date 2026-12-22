type TextType = "text/plain" | "text/markdown";

export function textResponse(body: string, type: TextType): Response {
  return new Response(`${body.trimEnd()}\n`, { headers: { "content-type": `${type}; charset=utf-8` } });
}
