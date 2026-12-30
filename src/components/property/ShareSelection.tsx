'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

interface ShareSelection {
  shares: number;
  setShares: (shares: number) => void;
}

const ShareSelectionContext = createContext<ShareSelection | null>(null);

/** Lets the yield calculator light up the visitor's shares in the property photo. */
export function ShareSelectionProvider({ children }: { children: ReactNode }) {
  const [shares, setShares] = useState(1);
  const value = useMemo(() => ({ shares, setShares }), [shares]);
  return <ShareSelectionContext.Provider value={value}>{children}</ShareSelectionContext.Provider>;
}

/** The shared selection, or null outside a provider. */
export function useShareSelection(): ShareSelection | null {
  return useContext(ShareSelectionContext);
}
