import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, ArrowDownRight, Clock, Shield } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  useClaimPrize,
  useClaimRefund,
  useEnterWave,
  useGetCheckpoints,
  useGetPlayers,
  useGetWave,
  useRequestExposureReveal,
  useSettleWave,
  useSubmitExposureReveal,
} from '@/hooks/useNebulaPredictWave';
import { extractAssetFromWaveId, WEEKLY_ASSETS } from '@/config/assets';
import { CONTRACT_ADDRESSES } from '@/config/contracts';
import { formatEther, parseAbiItem, type Hash } from 'viem';
import { Input } from '@/components/ui/input';
import { usePublicClient, useAccount } from 'wagmi';
import { publicDecryptHandles, encryptPicks } from '@/lib/fhe';
import { useToast } from '@/hooks/use-toast';
import { useFHE } from '@/contexts/FHEContext';

const exposureRevealEvent = parseAbiItem(
  'event ExposureRevealRequested(string indexed waveId, bytes32[] handles)'
);

type CheckpointSummary = {
  label: string;
  bullExposure: string;
  bearExposure: string;
  revealedBull: bigint;
  revealedBear: bigint;
  picksBull: bigint;
  picksBear: bigint;
};

const MarketDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: waveData, error: waveError, isLoading: waveLoading } = useGetWave(id || '');
  const { data: checkpointsData } = useGetCheckpoints(id || '');
  const { data: playersData } = useGetPlayers(id || '');
  const {
    enterWave,
    enterWaveAsync,
    isPending: isEntering,
    isConfirming: isEnterConfirming,
    isSuccess: isEnterSuccess,
    error: enterError,
    hash: enterHash
  } = useEnterWave();
  const { address: userAddress } = useAccount();
  const { ready: fheReady, initializing: fheInitializing } = useFHE();
  const [isEncrypting, setIsEncrypting] = useState(false);
  const {
    requestReveal,
    requestRevealAsync,
    isPending: revealPendingTx,
    isConfirming: isRevealConfirming,
    isSuccess: isRevealSuccess,
    error: revealError,
    hash: revealHash
  } = useRequestExposureReveal();
  const {
    submitReveal,
    submitRevealAsync,
    isPending: submitRevealPending,
    isConfirming: isSubmitConfirming,
    isSuccess: isSubmitSuccess,
    error: submitError,
    hash: submitHash
  } = useSubmitExposureReveal();
  const {
    settleWave,
    isPending: settlePending,
    isConfirming: isSettleConfirming,
    isSuccess: isSettleSuccess,
    error: settleError,
    hash: settleHash
  } = useSettleWave();
  const {
    claimPrize,
    isPending: claimPending,
    isConfirming: isClaimConfirming,
    isSuccess: isClaimSuccess,
    error: claimError,
    hash: claimHash
  } = useClaimPrize();
  const {
    claimRefund,
    isPending: refundPending,
    isConfirming: isRefundConfirming,
    isSuccess: isRefundSuccess,
    error: refundError,
    hash: refundHash
  } = useClaimRefund();
  const publicClient = usePublicClient();
  const { toast } = useToast();

  // Helper function to generate Sepolia explorer link
  const getExplorerLink = (txHash: string) => `https://sepolia.etherscan.io/tx/${txHash}`;

  // Debug logging
  console.log('MarketDetail - Wave ID:', id);
  console.log('MarketDetail - Wave Data:', waveData);
  console.log('MarketDetail - Wave Error:', waveError);
  console.log('MarketDetail - Wave Loading:', waveLoading);

  const checkpoints = useMemo<CheckpointSummary[]>(
    () => (checkpointsData as CheckpointSummary[] | undefined) ?? [],
    [checkpointsData]
  );
  const players = (playersData as string[] | undefined) ?? [];

  const [selection, setSelection] = useState<Record<number, 'bull' | 'bear' | null>>({});
  const [decryptionTotals, setDecryptionTotals] = useState('');
  const [decryptionProof, setDecryptionProof] = useState('');
  const [latestHandles, setLatestHandles] = useState<`0x${string}`[]>([]);
  const [isAutoRevealing, setIsAutoRevealing] = useState(false);
  const [autoRevealStage, setAutoRevealStage] = useState<'idle' | 'request' | 'decrypt' | 'submit'>('idle');
  const [autoRevealError, setAutoRevealError] = useState<string | null>(null);

  const fetchHandlesFromLogs = useCallback(async () => {
    if (!publicClient) throw new Error('Missing public RPC client');
    if (!id) throw new Error('Wave ID is missing');

    const logs = await publicClient.getLogs({
      address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
      event: exposureRevealEvent,
      args: { waveId: id },
      fromBlock: 0n,
      toBlock: 'latest',
    });

    if (!logs.length) {
      throw new Error('No exposure request found on-chain. Please request reveal first.');
    }

    const handles = (logs[logs.length - 1]?.args?.handles ?? []) as `0x${string}`[];
    if (!handles.length) throw new Error('Event did not return any handles');
    return handles;
  }, [id, publicClient]);

  const waitForReceipt = useCallback(
    async (hash?: Hash) => {
      if (!hash || !publicClient) return;
      await publicClient.waitForTransactionReceipt({ hash });
    },
    [publicClient]
  );

  useEffect(() => {
    if (checkpoints.length) {
      setSelection((prev) => {
        const next: Record<number, 'bull' | 'bear' | null> = {};
        checkpoints.forEach((_, idx) => {
          next[idx] = prev[idx] ?? null;
        });
        return next;
      });
    }
  }, [checkpoints]);

  // Transaction status tracking - Enter Wave
  useEffect(() => {
    if (enterHash && isEnterConfirming) {
      toast({
        title: 'Transaction Pending',
        description: (
          <div className="flex flex-col gap-1">
            <span>Waiting for confirmation...</span>
            <a
              href={getExplorerLink(enterHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>
        ),
      });
    }
  }, [enterHash, isEnterConfirming, toast]);

  useEffect(() => {
    if (isEnterSuccess && enterHash) {
      toast({
        title: 'Prediction Submitted!',
        description: (
          <div className="flex flex-col gap-1">
            <span>Your encrypted prediction has been recorded on-chain.</span>
            <a
              href={getExplorerLink(enterHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>
        ),
      });
    }
  }, [isEnterSuccess, enterHash, toast]);

  useEffect(() => {
    if (enterError) {
      toast({
        title: 'Transaction Failed',
        description: enterError.message || 'Failed to submit prediction',
        variant: 'destructive',
      });
    }
  }, [enterError, toast]);

  // Transaction status tracking - Request Reveal
  useEffect(() => {
    if (revealHash && isRevealConfirming) {
      toast({
        title: 'Request Reveal Pending',
        description: (
          <div className="flex flex-col gap-1">
            <span>Waiting for confirmation...</span>
            <a
              href={getExplorerLink(revealHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>
        ),
      });
    }
  }, [revealHash, isRevealConfirming, toast]);

  useEffect(() => {
    if (isRevealSuccess && revealHash) {
      toast({
        title: 'Reveal Requested!',
        description: (
          <div className="flex flex-col gap-1">
            <span>Exposure reveal has been requested.</span>
            <a
              href={getExplorerLink(revealHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>
        ),
      });
    }
  }, [isRevealSuccess, revealHash, toast]);

  useEffect(() => {
    if (revealError) {
      toast({
        title: 'Request Reveal Failed',
        description: revealError.message || 'Failed to request reveal',
        variant: 'destructive',
      });
    }
  }, [revealError, toast]);

  // Transaction status tracking - Submit Reveal
  useEffect(() => {
    if (submitHash && isSubmitConfirming) {
      toast({
        title: 'Submit Reveal Pending',
        description: (
          <div className="flex flex-col gap-1">
            <span>Waiting for confirmation...</span>
            <a
              href={getExplorerLink(submitHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>
        ),
      });
    }
  }, [submitHash, isSubmitConfirming, toast]);

  useEffect(() => {
    if (isSubmitSuccess && submitHash) {
      toast({
        title: 'Reveal Submitted!',
        description: (
          <div className="flex flex-col gap-1">
            <span>Exposure reveal proof has been submitted.</span>
            <a
              href={getExplorerLink(submitHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>
        ),
      });
    }
  }, [isSubmitSuccess, submitHash, toast]);

  useEffect(() => {
    if (submitError) {
      toast({
        title: 'Submit Reveal Failed',
        description: submitError.message || 'Failed to submit reveal',
        variant: 'destructive',
      });
    }
  }, [submitError, toast]);

  // Transaction status tracking - Settle Wave
  useEffect(() => {
    if (settleHash && isSettleConfirming) {
      toast({
        title: 'Settle Pending',
        description: (
          <div className="flex flex-col gap-1">
            <span>Waiting for confirmation...</span>
            <a
              href={getExplorerLink(settleHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>
        ),
      });
    }
  }, [settleHash, isSettleConfirming, toast]);

  useEffect(() => {
    if (isSettleSuccess && settleHash) {
      toast({
        title: 'Wave Settled!',
        description: (
          <div className="flex flex-col gap-1">
            <span>The wave has been settled. Winners can now claim prizes.</span>
            <a
              href={getExplorerLink(settleHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>
        ),
      });
    }
  }, [isSettleSuccess, settleHash, toast]);

  useEffect(() => {
    if (settleError) {
      toast({
        title: 'Settle Failed',
        description: settleError.message || 'Failed to settle wave',
        variant: 'destructive',
      });
    }
  }, [settleError, toast]);

  // Transaction status tracking - Claim Prize
  useEffect(() => {
    if (claimHash && isClaimConfirming) {
      toast({
        title: 'Claim Prize Pending',
        description: (
          <div className="flex flex-col gap-1">
            <span>Waiting for confirmation...</span>
            <a
              href={getExplorerLink(claimHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>
        ),
      });
    }
  }, [claimHash, isClaimConfirming, toast]);

  useEffect(() => {
    if (isClaimSuccess && claimHash) {
      toast({
        title: 'Prize Claimed!',
        description: (
          <div className="flex flex-col gap-1">
            <span>Congratulations! Your prize has been sent to your wallet.</span>
            <a
              href={getExplorerLink(claimHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>
        ),
      });
    }
  }, [isClaimSuccess, claimHash, toast]);

  useEffect(() => {
    if (claimError) {
      toast({
        title: 'Claim Prize Failed',
        description: claimError.message || 'Failed to claim prize',
        variant: 'destructive',
      });
    }
  }, [claimError, toast]);

  // Transaction status tracking - Claim Refund
  useEffect(() => {
    if (refundHash && isRefundConfirming) {
      toast({
        title: 'Claim Refund Pending',
        description: (
          <div className="flex flex-col gap-1">
            <span>Waiting for confirmation...</span>
            <a
              href={getExplorerLink(refundHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>
        ),
      });
    }
  }, [refundHash, isRefundConfirming, toast]);

  useEffect(() => {
    if (isRefundSuccess && refundHash) {
      toast({
        title: 'Refund Claimed!',
        description: (
          <div className="flex flex-col gap-1">
            <span>Your refund has been sent to your wallet.</span>
            <a
              href={getExplorerLink(refundHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>
        ),
      });
    }
  }, [isRefundSuccess, refundHash, toast]);

  useEffect(() => {
    if (refundError) {
      toast({
        title: 'Claim Refund Failed',
        description: refundError.message || 'Failed to claim refund',
        variant: 'destructive',
      });
    }
  }, [refundError, toast]);

  // Check if user has already entered this wave - must be before conditional returns
  const hasUserEntered = useMemo(() => {
    if (!userAddress || !players.length) return false;
    return players.some(
      (player) => player.toLowerCase() === userAddress.toLowerCase()
    );
  }, [userAddress, players]);

  const waveSummary = waveData as
    | [
        string,
        bigint,
        bigint,
        bigint,
        boolean,
        boolean,
        boolean,
        boolean,
        boolean,
        bigint
      ]
    | undefined;

  if (waveLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-xl text-muted-foreground">Loading market data...</p>
      </div>
    );
  }

  if (!id || !waveSummary) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-muted-foreground">Market not found</p>
          {waveError && (
            <p className="text-sm text-red-500 mt-2">Error: {waveError.toString()}</p>
          )}
        </div>
      </div>
    );
  }

  const [creator, entryFee, lockTime, prizePool, cancelled, settled, revealPending, exposuresReady, pushAll, winnerCount] =
    waveSummary;

  const waveMeta = extractAssetFromWaveId(id);
  const assetMeta = waveMeta.assetId ? WEEKLY_ASSETS[waveMeta.assetId] : undefined;

  const entryFeeEth = Number(formatEther(entryFee)).toFixed(4);
  const prizePoolEth = Number(formatEther(prizePool)).toFixed(4);
  const lockDate = new Date(Number(lockTime) * 1000);

  const predictionsBull = checkpoints.reduce((sum, cp) => sum + Number(cp.picksBull ?? 0n), 0);
  const predictionsBear = checkpoints.reduce((sum, cp) => sum + Number(cp.picksBear ?? 0n), 0);
  const totalPredictions = predictionsBull + predictionsBear;
  const bullPercentage =
    totalPredictions > 0 ? Math.round((predictionsBull / totalPredictions) * 100) : 50;
  const bearPercentage = 100 - bullPercentage;

  let statusLabel = 'ACTIVE';
  if (cancelled) statusLabel = 'CANCELLED';
  else if (settled) statusLabel = 'COMPLETED';
  else if (Date.now() > lockDate.getTime()) statusLabel = exposuresReady ? 'REVEALING' : 'LOCKED';

  const handleSubmitPrediction = async () => {
    if (!id || !allSelected || !userAddress) {
      toast({
        title: 'Error',
        description: !userAddress ? 'Please connect your wallet first' : 'Please select all predictions',
        variant: 'destructive',
      });
      return;
    }

    if (!fheReady) {
      toast({
        title: 'FHE Not Ready',
        description: fheInitializing ? 'FHE is initializing, please wait...' : 'Please reconnect your wallet to initialize FHE',
        variant: 'destructive',
      });
      return;
    }

    const picks = checkpoints.map((_, idx) => (selection[idx] === 'bear' ? 1 : 0));
    console.log('[Submit] Raw picks:', picks);

    try {
      setIsEncrypting(true);
      toast({
        title: 'Encrypting Predictions',
        description: 'Please wait while your predictions are being encrypted...',
      });

      const { encryptedPicks, proof } = await encryptPicks({
        contractAddress: CONTRACT_ADDRESSES.NebulaPredictWave,
        userAddress,
        picks,
      });

      console.log('[Submit] Encrypted picks:', encryptedPicks);
      console.log('[Submit] Proof:', proof.slice(0, 66) + '...');

      toast({
        title: 'Confirm in Wallet',
        description: 'Please confirm the transaction in your wallet...',
      });

      enterWave(id, encryptedPicks, proof, entryFee);
    } catch (error) {
      console.error('[Submit] FHE encryption failed:', error);
      toast({
        title: 'Encryption Failed',
        description: error instanceof Error ? error.message : 'Failed to encrypt predictions',
        variant: 'destructive',
      });
    } finally {
      setIsEncrypting(false);
    }
  };

  const handleRequestReveal = () => {
    if (!id) return;
    requestReveal(id);
  };

  const handleSubmitReveal = () => {
    if (!id || !decryptionTotals || !decryptionProof) return;
    submitReveal(id, decryptionTotals as `0x${string}`, decryptionProof as `0x${string}`);
  };

  const handleSettle = () => {
    if (!id) return;
    settleWave(id);
  };

  const handleClaimPrize = () => {
    if (!id) return;
    claimPrize(id);
  };

  const handleClaimRefund = () => {
    if (!id) return;
    claimRefund(id);
  };

  const handleAutoReveal = async () => {
    if (!id) return;
    if (!publicClient) {
      setAutoRevealError('Missing publicClient, cannot auto-decrypt');
      return;
    }
    if (Date.now() < lockDate.getTime()) {
      setAutoRevealError('Cannot request reveal before lock time');
      return;
    }
    if (cancelled) {
      setAutoRevealError('This wave is cancelled, cannot decrypt');
      return;
    }
    if (exposuresReady) {
      setAutoRevealError('Exposure reveal already completed');
      return;
    }

    setIsAutoRevealing(true);
    setAutoRevealError(null);

    try {
      if (!revealPending) {
        setAutoRevealStage('request');
        const hash = await requestRevealAsync?.(id);
        if (hash) {
          await waitForReceipt(hash);
        } else {
          requestReveal(id);
        }
      }

      setAutoRevealStage('decrypt');
      const handles = await fetchHandlesFromLogs();
      setLatestHandles(handles);
      const { abiEncoded, proof } = await publicDecryptHandles(handles);
      setDecryptionTotals(abiEncoded);
      setDecryptionProof(proof);

      setAutoRevealStage('submit');
      const submitHash = await submitRevealAsync?.(id, abiEncoded, proof);
      if (submitHash) {
        await waitForReceipt(submitHash);
      } else {
        submitReveal(id, abiEncoded, proof);
      }

      toast({
        title: 'Reveal Submitted Successfully',
        description: 'On-chain status will update shortly.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setAutoRevealError(message);
      toast({
        title: 'Auto Decrypt Failed',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsAutoRevealing(false);
      setAutoRevealStage('idle');
    }
  };

  const getTimeRemaining = () => {
    const now = new Date();
    const diff = lockDate.getTime() - now.getTime();
    
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    
    return {
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
      minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
      seconds: Math.floor((diff % (1000 * 60)) / 1000),
    };
  };

  const timeRemaining = getTimeRemaining();
  const allSelected =
    checkpoints.length === 0
      ? false
      : checkpoints.every((_, idx) => selection[idx] === 'bull' || selection[idx] === 'bear');

  const canSubmitPrediction = allSelected && !isEntering && !isEncrypting && !cancelled && !settled && Date.now() < lockDate.getTime() && !!userAddress && !hasUserEntered;
  const autoRevealLabel =
    autoRevealStage === 'request'
      ? 'Requesting Reveal...'
      : autoRevealStage === 'decrypt'
        ? 'Decrypting...'
        : autoRevealStage === 'submit'
          ? 'Submitting Proof...'
          : 'Auto Decrypt & Submit';

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 space-y-6">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="mb-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Markets
        </Button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <Card className="p-8 bg-gradient-to-br from-card to-card/50 border-border">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center overflow-hidden glow-primary">
                  {assetMeta?.icon ? (
                    <img
                      src={assetMeta.icon}
                      alt={assetMeta.symbol}
                      className="w-10 h-10 object-contain"
                    />
                  ) : (
                    <span className="text-4xl font-bold text-primary">₿</span>
                  )}
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-foreground">{assetMeta?.symbol ?? id}</h1>
                  <p className="text-muted-foreground">
                    {(assetMeta?.name ?? 'Custom Asset')} · Week {waveMeta.weekLabel ?? ''}
                  </p>
                  <p className="text-xs text-muted-foreground">Creator: {creator.slice(0, 6)}…{creator.slice(-4)}</p>
                </div>
              </div>
              <Badge className="bg-bull/20 text-bull border-bull/30 text-lg px-4 py-2">{statusLabel}</Badge>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-8">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Prize Pool</p>
                <p className="text-2xl font-bold gradient-text-primary">{prizePoolEth} ETH</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Entry Fee</p>
                <p className="text-2xl font-bold text-foreground">{entryFeeEth} ETH</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Participants</p>
                <p className="text-2xl font-bold text-foreground">{players.length}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Bull / Bear</p>
                <p className="text-2xl font-bold text-bull">{bullPercentage}%</p>
              </div>
            </div>

            <div className="mt-8 p-6 bg-secondary/50 rounded-xl">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="w-5 h-5 text-primary" />
                <p className="text-sm text-muted-foreground">Time Remaining</p>
              </div>
              <div className="grid grid-cols-4 gap-4">
                {Object.entries(timeRemaining).map(([unit, value]) => (
                  <div key={unit} className="text-center">
                    <p className="text-3xl font-bold text-primary">{value}</p>
                    <p className="text-xs text-muted-foreground uppercase">{unit}</p>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 p-6 space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-2">Make Your Prediction</h2>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Shield className="w-4 h-4" />
                  <span>Encrypted direction stored on-chain until reveal.</span>
                </div>
              </div>

              {checkpoints.map((checkpoint: CheckpointSummary, idx: number) => (
                <div key={idx} className="space-y-3">
                  <p className="text-sm uppercase tracking-wide text-muted-foreground">{checkpoint.label}</p>
                  <div className="grid grid-cols-2 gap-4">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelection((prev) => ({ ...prev, [idx]: 'bull' }))}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        selection[idx] === 'bull'
                          ? 'border-bull bg-bull/10 glow-bull'
                          : 'border-border bg-card hover:border-bull/50'
                      }`}
                    >
                      <ArrowUpRight className="w-6 h-6 text-bull mb-1" />
                      <p className="font-bold text-bull">Bullish</p>
                      <p className="text-xs text-muted-foreground">Price expected to rise</p>
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelection((prev) => ({ ...prev, [idx]: 'bear' }))}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        selection[idx] === 'bear'
                          ? 'border-bear bg-bear/10 glow-bear'
                          : 'border-border bg-card hover:border-bear/50'
                      }`}
                    >
                      <ArrowDownRight className="w-6 h-6 text-bear mb-1" />
                      <p className="font-bold text-bear">Bearish</p>
                      <p className="text-xs text-muted-foreground">Price expected to fall</p>
                    </motion.button>
                  </div>
                </div>
              ))}

              <div className="text-sm text-muted-foreground">
                Entry Fee per position: <span className="font-semibold">{entryFeeEth} ETH</span>
              </div>

              {hasUserEntered && (
                <div className="p-4 bg-bull/10 border border-bull/30 rounded-lg text-center">
                  <p className="text-bull font-medium">You have already entered this wave</p>
                  <p className="text-sm text-muted-foreground mt-1">Your encrypted prediction is recorded on-chain.</p>
                </div>
              )}

              <Button
                size="lg"
                className={`w-full text-lg py-6 ${
                  hasUserEntered
                    ? 'bg-muted text-muted-foreground cursor-not-allowed'
                    : 'bg-primary hover:bg-primary-glow text-primary-foreground glow-primary'
                }`}
                disabled={!canSubmitPrediction || hasUserEntered}
                onClick={handleSubmitPrediction}
              >
                {hasUserEntered
                  ? 'Already Entered'
                  : isEncrypting
                    ? 'Encrypting...'
                    : isEntering
                      ? 'Submitting...'
                      : 'Submit Prediction'}
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                {hasUserEntered
                  ? 'Wait for the reveal phase to see your results.'
                  : `Submit before Sunday 23:59. Predictions lock automatically at ${lockDate.toUTCString()}.`}
              </p>
            </Card>

            <div className="space-y-6">
              <Card className="p-6 space-y-4">
                <h3 className="text-lg font-bold">Current Distribution</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Bull Predictions</span>
                    <span className="font-bold text-bull">{bullPercentage}%</span>
                  </div>
                  <Progress value={bullPercentage} className="h-2" />
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Bear Predictions</span>
                    <span className="font-bold text-bear">{bearPercentage}%</span>
                  </div>
                  <Progress value={bearPercentage} className="h-2" />
                </div>
              </Card>

              <Card className="p-6 space-y-4">
                <h3 className="text-lg font-bold">Wave Status</h3>
                <ul className="text-sm text-muted-foreground space-y-2">
                  <li>• Reveal pending: {revealPending ? 'Yes' : 'No'}</li>
                  <li>• Exposures ready: {exposuresReady ? 'Yes' : 'No'}</li>
                  <li>• Settled: {settled ? 'Yes' : 'No'}</li>
                  <li>• Winners: {Number(winnerCount)}</li>
                </ul>
                <div className="space-y-2">
                  <Button
                    variant="default"
                    className="w-full"
                    onClick={handleAutoReveal}
                    disabled={
                      isAutoRevealing ||
                      exposuresReady ||
                      cancelled ||
                      Date.now() < lockDate.getTime()
                    }
                  >
                    {autoRevealLabel}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleRequestReveal}
                    disabled={revealPendingTx || Date.now() < lockDate.getTime()}
                  >
                    {revealPendingTx ? 'Requesting...' : 'Request Exposure Reveal'}
                  </Button>
                  <Input
                    placeholder="ABI encoded totals (0x...)"
                    value={decryptionTotals}
                    onChange={(e) => setDecryptionTotals(e.target.value)}
                  />
                  <Input
                    placeholder="Decryption proof (0x...)"
                    value={decryptionProof}
                    onChange={(e) => setDecryptionProof(e.target.value)}
                  />
                  {latestHandles.length > 0 && (
                    <div className="border border-dashed border-border/60 rounded-lg p-3 text-xs text-muted-foreground font-mono space-y-1">
                      <p className="text-foreground font-semibold text-xs">Latest Handles</p>
                      {latestHandles.map((handle) => (
                        <p key={handle} className="truncate">
                          {handle}
                        </p>
                      ))}
                    </div>
                  )}
                  {autoRevealError && <p className="text-xs text-destructive">{autoRevealError}</p>}
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleSubmitReveal}
                    disabled={submitRevealPending || !decryptionTotals || !decryptionProof}
                  >
                    {submitRevealPending ? 'Submitting...' : 'Submit Reveal Proof'}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleSettle}
                    disabled={settlePending || !exposuresReady || settled}
                  >
                    {settlePending ? 'Settling...' : 'Settle Wave'}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleClaimPrize}
                    disabled={claimPending || !settled || pushAll}
                  >
                    {claimPending ? 'Claiming...' : 'Claim Prize'}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleClaimRefund}
                    disabled={refundPending || (!cancelled && !pushAll)}
                  >
                    {refundPending ? 'Claiming...' : 'Claim Refund'}
                  </Button>
                </div>
              </Card>
            </div>
          </div>

          <Tabs defaultValue="details" className="w-full">
            <TabsList className="w-full grid grid-cols-3">
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
              <TabsTrigger value="rules">Rules</TabsTrigger>
            </TabsList>
            <TabsContent value="details">
              <Card className="p-6 space-y-4">
                <h3 className="text-lg font-semibold">Wave Structure</h3>
                <p className="text-sm text-muted-foreground">
                  Each week tracks six major crypto assets. Predictions close every Sunday at 23:59 UTC.
                  Exposures are revealed via FHE oracle before settlement.
                </p>
              </Card>
            </TabsContent>
            <TabsContent value="activity">
              <Card className="p-6 text-sm text-muted-foreground">
                Recent participation and reveals will appear here once the contract emits events.
              </Card>
            </TabsContent>
            <TabsContent value="rules">
              <Card className="p-6 space-y-2 text-sm text-muted-foreground">
                <p>• Pay the fixed entry fee per market.</p>
                <p>• Select Bullish/Bearish for each checkpoint.</p>
                <p>• After lock, anyone can request/submit exposure reveal via fhEVM oracle.</p>
                <p>• Settlement divides the prize pool among perfect predictions.</p>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>
    </div>
  );
};

export default MarketDetail;
