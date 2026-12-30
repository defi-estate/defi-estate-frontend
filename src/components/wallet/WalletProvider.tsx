'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getAddress, getNetwork, isConnected, requestAccess } from '@stellar/freighter-api';
import { useTranslations } from 'next-intl';
import { TriangleAlert } from 'lucide-react';
import { clearSession } from '@/lib/session';

const EXPECTED_NETWORK = process.env.NEXT_PUBLIC_STELLAR_NETWORK;

/**
 * Set when the user explicitly disconnects, so a page reload does not silently
 * reconnect them through Freighter's remembered permission.
 */
const DISCONNECTED_KEY = 'wallet:disconnected';

export interface WalletContextValue {
  address: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  /** Last connection error, cleared on the next attempt. */
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  networkMismatch: boolean;
  freighterNetwork: string | null;
}

const WalletContext = createContext<WalletContextValue | undefined>(undefined);

function readDisconnectedFlag(): boolean {
  try {
    return localStorage.getItem(DISCONNECTED_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeDisconnectedFlag(value: boolean) {
  try {
    if (value) localStorage.setItem(DISCONNECTED_KEY, 'true');
    else localStorage.removeItem(DISCONNECTED_KEY);
  } catch {
    // Storage may be unavailable (private mode); the flag is best effort.
  }
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const t = useTranslations('wallet');
  const [address, setAddress] = useState<string | null>(null);
  const [freighterNetwork, setFreighterNetwork] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkNetwork = useCallback(async () => {
    try {
      const result = await getNetwork();
      setFreighterNetwork(!result.error && result.network ? result.network : null);
    } catch {
      setFreighterNetwork(null);
    }
  }, []);

  useEffect(() => {
    if (readDisconnectedFlag()) return;
    let cancelled = false;

    async function restore() {
      try {
        const connected = await isConnected();
        if (connected.error || !connected.isConnected) return;
        const result = await getAddress();
        if (!cancelled && !result.error && result.address) {
          setAddress(result.address);
          await checkNetwork();
        }
      } catch {
        // Restoring is best effort; the user can still connect manually.
      }
    }

    void restore();
    return () => {
      cancelled = true;
    };
  }, [checkNetwork]);

  const connect = useCallback(async () => {
    setError(null);
    setIsConnecting(true);
    try {
      const connected = await isConnected();
      if (connected.error || !connected.isConnected) {
        setError(t('notInstalled'));
        return;
      }

      const result = await requestAccess();
      if (result.error || !result.address) {
        setError(t('rejected'));
        return;
      }

      writeDisconnectedFlag(false);
      setAddress(result.address);
      await checkNetwork();
    } catch {
      setError(t('error'));
    } finally {
      setIsConnecting(false);
    }
  }, [checkNetwork, t]);

  const disconnect = useCallback(() => {
    writeDisconnectedFlag(true);
    clearSession();
    setAddress(null);
    setFreighterNetwork(null);
    setError(null);
  }, []);

  const networkMismatch = useMemo(() => {
    if (!address || !freighterNetwork || !EXPECTED_NETWORK) return false;
    return freighterNetwork.toUpperCase() !== EXPECTED_NETWORK.toUpperCase();
  }, [address, freighterNetwork]);

  const value = useMemo<WalletContextValue>(
    () => ({
      address,
      isConnected: address !== null,
      isConnecting,
      error,
      connect,
      disconnect,
      networkMismatch,
      freighterNetwork,
    }),
    [address, isConnecting, error, connect, disconnect, networkMismatch, freighterNetwork],
  );

  return (
    <WalletContext.Provider value={value}>
      {networkMismatch && (
        <div
          role="alert"
          className="bg-accent/15 text-text border-accent/40 flex w-full items-center justify-center gap-2 border-b px-4 py-2 text-center text-sm"
        >
          <TriangleAlert className="text-accent h-4 w-4 shrink-0" aria-hidden />
          {t('networkMismatch', {
            actual: freighterNetwork ?? '',
            expected: EXPECTED_NETWORK ?? '',
          })}
        </div>
      )}
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}
