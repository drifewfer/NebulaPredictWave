import { createContext, PropsWithChildren, useContext, useEffect, useState } from 'react';
import { useAccount } from 'wagmi';
import { ensureFheInstance, resetFheInstance, isFheReady } from '@/lib/fhe';

interface FHEContextValue {
  ready: boolean;
  initializing: boolean;
  error?: string;
}

const FHEContext = createContext<FHEContextValue>({ ready: false, initializing: false });

export function FHEProvider({ children }: PropsWithChildren) {
  const { isConnected } = useAccount();
  const [ready, setReady] = useState(isFheReady());
  const [initializing, setInitializing] = useState(false);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    async function boot() {
      try {
        console.log('[FHEContext] boot() starting...');
        setInitializing(true);
        setError(undefined);
        await ensureFheInstance();
        console.log('[FHEContext] boot() success, setting ready=true');
        setReady(true);
      } catch (err) {
        console.error('[FHEContext] boot() failed:', err);
        setError(err instanceof Error ? err.message : String(err));
        setReady(false);
      } finally {
        setInitializing(false);
        console.log('[FHEContext] boot() finally - initializing set to false');
      }
    }

    console.log('[FHEContext] useEffect - isConnected:', isConnected, 'ready:', ready, 'initializing:', initializing);

    if (isConnected && !ready && !initializing) {
      console.log('[FHEContext] Conditions met, calling boot()');
      boot();
    }

    if (!isConnected && ready) {
      console.log('[FHEContext] Disconnected, resetting FHE');
      resetFheInstance();
      setReady(false);
      setError(undefined);
    }
  }, [isConnected, ready, initializing]);

  return <FHEContext.Provider value={{ ready, initializing, error }}>{children}</FHEContext.Provider>;
}

export function useFHE() {
  return useContext(FHEContext);
}
