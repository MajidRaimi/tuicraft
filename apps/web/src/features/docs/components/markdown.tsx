import Link from "next/link";
import type { ComponentProps } from "react";
import Markdown, { type Components } from "react-markdown";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "@/shared/ui/code-block";
import { isExternal, resolveDocHref } from "../links";

interface HastText {
  type: string;
  value?: string;
  children?: HastText[];
  properties?: { className?: unknown };
}

function textOf(node: HastText | undefined): string {
  if (!node) return "";
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(textOf).join("");
}

function languageOf(node: HastText | undefined): string | undefined {
  const classes = node?.properties?.className;
  const list = Array.isArray(classes) ? classes : [];
  const match = list.find((name): name is string => typeof name === "string" && name.startsWith("language-"));
  return match?.slice("language-".length);
}

function Pre({ node }: ComponentProps<"pre"> & { node?: HastText | undefined }) {
  const code = node?.children?.find((child) => child.type === "element");
  return <CodeBlock code={textOf(code)} language={languageOf(code)} />;
}

function Anchor({ href, children }: ComponentProps<"a">) {
  const target = resolveDocHref(href);
  if (!target) return <span>{children}</span>;
  if (isExternal(target)) return <a href={target}>{children}</a>;
  return <Link href={target}>{children}</Link>;
}

const COMPONENTS: Components = {
  pre: Pre,
  a: Anchor,
};

export function MarkdownContent({ source }: { source: string }) {
  return (
    <div className="prose-doc">
      <Markdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSlug]} components={COMPONENTS}>
        {source}
      </Markdown>
    </div>
  );
}
