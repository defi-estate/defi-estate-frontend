'use client';

import { useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { FlaskConical, KeyRound, Loader2, ShieldAlert, Wallet } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConnectWallet } from '@/components/wallet/ConnectWallet';
import { useWallet } from '@/components/wallet/WalletProvider';
import { useAsyncResult } from '@/hooks/useAsyncResult';
import { readSession } from '@/lib/session';
import { signIn } from '@/lib/sign-in';
import { getCurrentUser, type CurrentUser, type Result } from '@/services/api';

/** The signed-in user for this wallet, or null when a new sign-in is needed. */
async function loadUser(address: string): Promise<Result<CurrentUser | null>> {
  if (readSession()?.publicKey !== address) return { ok: true, data: null };
  const result = await getCurrentUser();
  return !result.ok && result.status === 401 ? { ok: true, data: null } : result;
}

/**
 * Shows its children only to signed-in operators. This is a UX guard: the
 * backend still authorizes every operator request on its own.
 */
export function OperatorGate({ children }: { children: ReactNode }) {
  const t = useTranslations('operator');

  // Demo mode has no backend to sign in to.
  if (process.env.NEXT_PUBLIC_USE_MOCK_API === 'true') {
    return (
      <EmptyState
        icon={FlaskConical}
        title={t('demoTitle')}
        description={t('demoBody')}
        action={<ButtonLink href="/properties">{t('demoAction')}</ButtonLink>}
      />
    );
  }

  return <SignedInOperator>{children}</SignedInOperator>;
}

function SignedInOperator({ children }: { children: ReactNode }) {
  const t = useTranslations('operator');
  const { address } = useWallet();
  const user = useAsyncResult(address, () => loadUser(address ?? ''));
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);

  async function handleSignIn() {
    if (!address) return;
    setSignInError(null);
    setSigningIn(true);
    const result = await signIn(address);
    setSigningIn(false);
    if (result.ok) user.reload();
    else setSignInError(result.message);
  }

  if (user.status === 'idle') {
    return (
      <EmptyState
        icon={Wallet}
        title={t('connectTitle')}
        description={t('connectBody')}
        action={<ConnectWallet />}
      />
    );
  }

  if (user.status === 'loading') {
    return (
      <p className="text-muted" role="status">
        {t('checking')}
      </p>
    );
  }

  if (user.status === 'error') {
    return <Alert variant="error">{t('checkError', { message: user.message })}</Alert>;
  }

  if (!user.data) {
    return (
      <div className="space-y-4">
        {signInError && <Alert variant="error">{t('signInError', { message: signInError })}</Alert>}
        <EmptyState
          icon={KeyRound}
          title={t('signInTitle')}
          description={t('signInBody')}
          action={
            <Button onClick={() => void handleSignIn()} disabled={signingIn}>
              {signingIn && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {signingIn ? t('signingIn') : t('signIn')}
            </Button>
          }
        />
      </div>
    );
  }

  if (user.data.role !== 'operator') {
    return (
      <EmptyState
        icon={ShieldAlert}
        title={t('deniedTitle')}
        description={t('deniedBody')}
        action={<ButtonLink href="/">{t('home')}</ButtonLink>}
      />
    );
  }

  return <>{children}</>;
}
