"use client";

import { lazy, Suspense } from "react";

const MarkdownRenderer = lazy(() => import("./markdown-renderer.js"));

export function MarkdownText({ text }: { text: string }) {
  return (
    <div className="max-w-3xl space-y-4 break-words text-base leading-relaxed text-foreground [&_a]:text-primary [&_a]:underline [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-bold [&_h3]:text-lg [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6 [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground">
      <Suspense fallback={<p className="whitespace-pre-line">{text}</p>}>
        <MarkdownRenderer text={text} />
      </Suspense>
    </div>
  );
}
