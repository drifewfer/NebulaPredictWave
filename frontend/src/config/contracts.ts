const fallbackAddress = '0x0000000000000000000000000000000000000000';
const envAddress = import.meta?.env?.VITE_NEBULA_PREDICT_WAVE_ADDRESS as string | undefined;
const DEPLOYED_ADDRESS = '0x3E569f9F4419cD1ebEb7Ac98B501e6CC256B7F8D' as `0x${string}`;

function normalizeAddress(addr?: string, defaultAddr?: `0x${string}`) {
  if (!addr && defaultAddr) return defaultAddr;
  if (!addr) return fallbackAddress as `0x${string}`;
  const isHexAddress = /^0x[a-fA-F0-9]{40}$/.test(addr);
  return isHexAddress ? (addr as `0x${string}`) : (defaultAddr || fallbackAddress as `0x${string}`);
}

export const CONTRACT_ADDRESSES = {
  NebulaPredictWave: normalizeAddress(envAddress, DEPLOYED_ADDRESS),
} as const;

export const SEPOLIA_CHAIN_ID = 11155111;
