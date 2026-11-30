"use client";

import ReactMarkdown from "react-markdown";

export default function MarkdownRenderer({ text }: { text: string }) {
  return (
    <ReactMarkdown
      components={{
        img: () => null,
        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        ),
      }}
    >
      {text}
    </ReactMarkdown>
  );
}
