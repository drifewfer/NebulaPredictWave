import { useMemo } from 'react';
import { useReadContract, useReadContracts, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { CONTRACT_ADDRESSES, SEPOLIA_CHAIN_ID } from '@/config/contracts';
import { NebulaPredictWaveABI } from '@/config/abis/NebulaPredictWave';

export function useListWaves() {
  return useReadContract({
    address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
    abi: NebulaPredictWaveABI,
    functionName: 'listReplicaWaves',
    chainId: SEPOLIA_CHAIN_ID,
  });
}

export function useGetWave(waveId: string) {
  return useReadContract({
    address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
    abi: NebulaPredictWaveABI,
    functionName: 'getReplicaWave',
    args: [waveId],
    chainId: SEPOLIA_CHAIN_ID,
  });
}

export function useGetCheckpoints(waveId: string) {
  return useReadContract({
    address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
    abi: NebulaPredictWaveABI,
    functionName: 'getReplicaCheckpoints',
    args: [waveId],
    chainId: SEPOLIA_CHAIN_ID,
  });
}

export function useGetPlayers(waveId: string) {
  return useReadContract({
    address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
    abi: NebulaPredictWaveABI,
    functionName: 'getReplicaPlayers',
    args: [waveId],
    chainId: SEPOLIA_CHAIN_ID,
  });
}

export function useBatchWaveSummaries(waveIds?: readonly string[]) {
  const contracts = useMemo(
    () =>
      (waveIds ?? []).map((id) => ({
        address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
        abi: NebulaPredictWaveABI,
        functionName: 'getReplicaWave',
        args: [id],
      })),
    [waveIds]
  );

  return useReadContracts({
    contracts,
    chainId: SEPOLIA_CHAIN_ID,
    query: {
      enabled: !!waveIds && waveIds.length > 0,
    },
  });
}

export function useBatchCheckpointSummaries(waveIds?: readonly string[]) {
  const contracts = useMemo(
    () =>
      (waveIds ?? []).map((id) => ({
        address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
        abi: NebulaPredictWaveABI,
        functionName: 'getReplicaCheckpoints',
        args: [id],
      })),
    [waveIds]
  );

  return useReadContracts({
    contracts,
    chainId: SEPOLIA_CHAIN_ID,
    query: {
      enabled: !!waveIds && waveIds.length > 0,
    },
  });
}

export function useBatchPlayerLists(waveIds?: readonly string[]) {
  const contracts = useMemo(
    () =>
      (waveIds ?? []).map((id) => ({
        address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
        abi: NebulaPredictWaveABI,
        functionName: 'getReplicaPlayers',
        args: [id],
      })),
    [waveIds]
  );

  return useReadContracts({
    contracts,
    chainId: SEPOLIA_CHAIN_ID,
    query: {
      enabled: !!waveIds && waveIds.length > 0,
    },
  });
}

export function useCreateWave() {
  const { data: hash, writeContract, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const createWave = (waveId: string, entryFee: bigint, duration: bigint, labels: string[]) => {
    writeContract({
      address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
      abi: NebulaPredictWaveABI,
      functionName: 'createReplicaWave',
      args: [waveId, entryFee, duration, labels],
    });
  };

  return {
    createWave,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

export function useEnterWave() {
  const { data: hash, writeContract, writeContractAsync, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const enterWave = (
    waveId: string,
    encryptedPicks: `0x${string}`[],
    inputProof: `0x${string}`,
    entryFee: bigint
  ) => {
    writeContract({
      address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
      abi: NebulaPredictWaveABI,
      functionName: 'enterReplicaWave',
      args: [waveId, encryptedPicks, inputProof],
      value: entryFee,
    });
  };

  const enterWaveAsync = (
    waveId: string,
    encryptedPicks: `0x${string}`[],
    inputProof: `0x${string}`,
    entryFee: bigint
  ) =>
    writeContractAsync({
      address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
      abi: NebulaPredictWaveABI,
      functionName: 'enterReplicaWave',
      args: [waveId, encryptedPicks, inputProof],
      value: entryFee,
    });

  return {
    enterWave,
    enterWaveAsync,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

export function useSettleWave() {
  const { data: hash, writeContract, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const settleWave = (waveId: string) => {
    writeContract({
      address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
      abi: NebulaPredictWaveABI,
      functionName: 'settleReplicaWave',
      args: [waveId],
    });
  };

  return {
    settleWave,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

export function useClaimPrize() {
  const { data: hash, writeContract, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const claimPrize = (waveId: string) => {
    writeContract({
      address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
      abi: NebulaPredictWaveABI,
      functionName: 'claimReplicaPrize',
      args: [waveId],
    });
  };

  return {
    claimPrize,
    isPending,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

export function useRequestExposureReveal() {
  const { data: hash, writeContract, writeContractAsync, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const requestReveal = (waveId: string) => {
    writeContract({
      address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
      abi: NebulaPredictWaveABI,
      functionName: 'requestReplicaExposureReveal',
      args: [waveId],
    });
  };

  const requestRevealAsync = (waveId: string) =>
    writeContractAsync({
      address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
      abi: NebulaPredictWaveABI,
      functionName: 'requestReplicaExposureReveal',
      args: [waveId],
    });

  return { requestReveal, requestRevealAsync, isPending, isConfirming, isSuccess, error, hash };
}

export function useSubmitExposureReveal() {
  const { data: hash, writeContract, writeContractAsync, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const submitReveal = (waveId: string, abiEncodedTotals: `0x${string}`, proof: `0x${string}`) => {
    writeContract({
      address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
      abi: NebulaPredictWaveABI,
      functionName: 'submitReplicaExposureReveal',
      args: [waveId, abiEncodedTotals, proof],
    });
  };

  const submitRevealAsync = (waveId: string, abiEncodedTotals: `0x${string}`, proof: `0x${string}`) =>
    writeContractAsync({
      address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
      abi: NebulaPredictWaveABI,
      functionName: 'submitReplicaExposureReveal',
      args: [waveId, abiEncodedTotals, proof],
    });

  return { submitReveal, submitRevealAsync, isPending, isConfirming, isSuccess, error, hash };
}

export function useCancelWave() {
  const { data: hash, writeContract, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const cancelWave = (waveId: string) => {
    writeContract({
      address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
      abi: NebulaPredictWaveABI,
      functionName: 'cancelReplicaWave',
      args: [waveId],
    });
  };

  return { cancelWave, isPending, isConfirming, isSuccess, error, hash };
}

export function useClaimRefund() {
  const { data: hash, writeContract, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const claimRefund = (waveId: string) => {
    writeContract({
      address: CONTRACT_ADDRESSES.NebulaPredictWave as `0x${string}`,
      abi: NebulaPredictWaveABI,
      functionName: 'claimReplicaRefund',
      args: [waveId],
    });
  };

  return { claimRefund, isPending, isConfirming, isSuccess, error, hash };
}
