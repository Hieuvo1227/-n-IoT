'use client';

import { CommandPalette, useCommandPalette } from './CommandPalette';

/**
 * CommandPaletteRoot — client component that lives in the root layout.
 * Listens for Ctrl+K globally and renders the palette portal.
 */
export function CommandPaletteRoot() {
  const { isOpen, close } = useCommandPalette();
  return <CommandPalette isOpen={isOpen} onClose={close} />;
}
