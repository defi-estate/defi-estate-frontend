'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Loader2, LogOut, Wallet } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { shortenAddress } from '@/lib/format';
import { useWallet } from '@/components/wallet/WalletProvider';

const MENU_ITEM_CLASS =
  'hover:bg-surface-raised focus-visible:bg-surface-raised flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm focus-visible:outline-none';

export function ConnectWallet() {
  const t = useTranslations('wallet');
  const { address, connect, disconnect, error, isConnecting } = useWallet();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const firstItemRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (error) toast({ variant: 'error', title: error });
  }, [error, toast]);

  useEffect(() => {
    if (!open) return;
    firstItemRef.current?.focus();
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  async function handleCopy() {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
    } catch {
      toast({ variant: 'error', title: t('copyFailed') });
    }
  }

  function handleDisconnect() {
    disconnect();
    setOpen(false);
    toast({ variant: 'info', title: t('disconnected') });
  }

  if (!address) {
    return (
      <Button variant="secondary" onClick={() => void connect()} disabled={isConnecting}>
        {isConnecting ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <Wallet className="h-4 w-4" aria-hidden />
        )}
        {isConnecting ? t('connecting') : t('connect')}
      </Button>
    );
  }

  return (
    <div className="relative flex items-center gap-2" ref={containerRef}>
      <Button
        variant="secondary"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('accountMenu', { address })}
      >
        <Wallet className="h-4 w-4" aria-hidden />
        <span className="font-mono">{shortenAddress(address)}</span>
      </Button>
      {open && (
        <div
          role="menu"
          className="border-border bg-surface absolute top-full right-0 z-50 mt-2 w-56 rounded-md border p-1 shadow-lg"
        >
          <button
            ref={firstItemRef}
            type="button"
            role="menuitem"
            onClick={handleCopy}
            className={MENU_ITEM_CLASS}
          >
            {copied ? (
              <Check className="text-primary h-4 w-4" aria-hidden />
            ) : (
              <Copy className="h-4 w-4" aria-hidden />
            )}
            {copied ? t('copied') : t('copyAddress')}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={handleDisconnect}
            className={MENU_ITEM_CLASS}
          >
            <LogOut className="h-4 w-4" aria-hidden />
            {t('disconnect')}
          </button>
        </div>
      )}
    </div>
  );
}
