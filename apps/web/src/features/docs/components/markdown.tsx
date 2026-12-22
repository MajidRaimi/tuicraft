import Link from "next/link";
import type { ComponentProps } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { KEYBOARD_SCROLL_TAB_INDEX } from "@/shared/ui/keyboard-scroll";
import { isExternal, resolveDocHref } from "../links";
import { type HastNode, hastText, rehypeHeadingIds } from "../outline/rehype-heading-ids";
import { DocCode } from "./doc-code";

function languageOf(node: HastNode | undefined): string | undefined {
  const classes = node?.properties?.className;
  const list = Array.isArray(classes) ? classes : [];
  const match = list.find((name): name is string => typeof name === "string" && name.startsWith("language-"));
  return match?.slice("language-".length);
}

function Pre({ node }: ComponentProps<"pre"> & { node?: HastNode | undefined }) {
  const code = node?.children?.find((child) => child.type === "element");
  return <DocCode code={hastText(code)} language={languageOf(code)} />;
}

function Anchor({ href, children }: ComponentProps<"a">) {
  const target = resolveDocHref(href);
  if (!target) return <span>{children}</span>;
  if (isExternal(target)) return <a href={target}>{children}</a>;
  return <Link href={target}>{children}</Link>;
}

function Table({ children }: ComponentProps<"table">) {
  return (
    <div className="doc-table" tabIndex={KEYBOARD_SCROLL_TAB_INDEX}>
      <table>{children}</table>
    </div>
  );
}

const COMPONENTS: Components = {
  pre: Pre,
  a: Anchor,
  table: Table,
};

export function MarkdownContent({ source }: { source: string }) {
  return (
    <div className="doc-prose">
      <Markdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHeadingIds]} components={COMPONENTS}>
        {source}
      </Markdown>
    </div>
  );
}
