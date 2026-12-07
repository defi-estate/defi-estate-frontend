import type { ReactNode } from 'react';
import './globals.css';

/**
 * The real root layout (with <html> and <body>) lives in app/[locale]/layout.tsx
 * so it can set the document language. This one only passes children through,
 * which Next.js requires when the root segment is dynamic.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
