import type { Element, ElementContent, Root, RootContent, Text } from 'hast';

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

function linkify(text: Text): ElementContent[] {
  const parts: ElementContent[] = [];
  let last = 0;
  for (const match of text.value.matchAll(EMAIL)) {
    const index = match.index ?? 0;
    // Keep a sentence's final period outside the link.
    const address = match[0].replace(/\.+$/, '');
    if (index > last) parts.push({ type: 'text', value: text.value.slice(last, index) });
    parts.push({
      type: 'element',
      tagName: 'a',
      properties: { href: `mailto:${address}` },
      children: [{ type: 'text', value: address }],
    });
    last = index + address.length;
  }
  if (parts.length === 0) return [text];
  if (last < text.value.length) parts.push({ type: 'text', value: text.value.slice(last) });
  return parts;
}

function walk(node: Root | Element) {
  const next: (RootContent | ElementContent)[] = [];
  for (const child of node.children) {
    if (child.type === 'text') next.push(...linkify(child));
    else {
      if (child.type === 'element' && child.tagName !== 'a' && child.tagName !== 'code') walk(child);
      next.push(child);
    }
  }
  node.children = next as typeof node.children;
}

/** Rehype plugin: turns plain email addresses into mailto links (never inside links or code). */
export function rehypeLinkEmails() {
  return (tree: Root) => walk(tree);
}
