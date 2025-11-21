import { bytesToHex, getAddress } from 'viem';

type ClearValue = string | number | bigint;

type PublicDecryptPayload = {
  clearValues?: Record<string, ClearValue>;
  values?: Record<string, ClearValue>;
  abiEncodedClearValues?: `0x${string}`;
  abiEncoded?: `0x${string}`;
  decryptionProof?: `0x${string}`;
  proof?: `0x${string}`;
};

type EncryptedInput = {
  add8: (value: number) => void;
  add64: (value: bigint) => void;
  encrypt: () => Promise<{ handles: Uint8Array[]; inputProof: Uint8Array }>;
};

type RelayerInstance = {
  createEncryptedInput: (contractAddress: string, userAddress: string) => EncryptedInput;
  publicDecrypt: (handles: readonly `0x${string}`[]) => Promise<PublicDecryptPayload>;
};

type RelayerSdkModule = {
  initSDK: () => Promise<void>;
  createInstance: (config: Record<string, unknown>) => Promise<RelayerInstance>;
  SepoliaConfig: Record<string, unknown>;
};

declare global {
  interface Window {
    RelayerSDK?: RelayerSdkModule;
    relayerSDK?: RelayerSdkModule;
    ethereum?: unknown;
    okxwallet?: { provider?: unknown } & Record<string, unknown>;
  }
}

let fheInstance: RelayerInstance | null = null;
let initPromise: Promise<RelayerInstance> | null = null;

export function isFheReady(): boolean {
  return fheInstance !== null;
}

export function resetFheInstance(): void {
  fheInstance = null;
  initPromise = null;
}

function getSdk(): RelayerSdkModule {
  if (typeof window === 'undefined') {
    throw new Error('FHE SDK can only be initialized in browser environment');
  }

  const sdk = window.RelayerSDK || window.relayerSDK;
  if (!sdk) {
    throw new Error('RelayerSDK not detected. Please ensure the official script is included in index.html');
  }
  return sdk;
}

function getProvider(): unknown {
  if (typeof window === 'undefined') return null;
  return window.ethereum || window.okxwallet?.provider || window.okxwallet || null;
}

export async function ensureFheInstance(): Promise<RelayerInstance> {
  if (fheInstance) return fheInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const provider = getProvider();
      if (!provider) {
        throw new Error('Wallet provider not found. Please connect your browser wallet first');
      }

      const sdk = getSdk();
      const { initSDK, createInstance, SepoliaConfig } = sdk;
      await initSDK();
      fheInstance = await createInstance({
        ...SepoliaConfig,
        network: provider,
      });
      return fheInstance;
    } catch (err) {
      fheInstance = null;
      initPromise = null;
      throw err;
    }
  })();

  return initPromise;
}

export async function encryptDirection(params: {
  contractAddress: string;
  userAddress: string;
  value: bigint;
}) {
  const instance = await ensureFheInstance();
  const contract = getAddress(params.contractAddress);
  const input = instance.createEncryptedInput(contract, getAddress(params.userAddress));
  input.add64(params.value);

  const { handles, inputProof } = await input.encrypt();
  if (!handles.length) {
    throw new Error('FHE SDK did not return valid handles');
  }
  const handle = bytesToHex(handles[0]) as `0x${string}`;
  const proof = bytesToHex(inputProof) as `0x${string}`;

  return { handle, proof };
}

export async function encryptPicks(params: {
  contractAddress: string;
  userAddress: string;
  picks: number[];
}) {
  console.log('[FHE] encryptPicks called with:', params.picks);
  const instance = await ensureFheInstance();
  const contract = getAddress(params.contractAddress);
  const input = instance.createEncryptedInput(contract, getAddress(params.userAddress));

  for (const pick of params.picks) {
    input.add8(pick);
  }

  const { handles, inputProof } = await input.encrypt();
  console.log('[FHE] Encrypted picks, handles count:', handles.length);

  if (handles.length !== params.picks.length) {
    throw new Error(`FHE SDK returned ${handles.length} handles, expected ${params.picks.length}`);
  }

  const encryptedPicks = handles.map((h) => bytesToHex(h) as `0x${string}`);
  const proof = bytesToHex(inputProof) as `0x${string}`;

  console.log('[FHE] Encrypted picks:', encryptedPicks);
  console.log('[FHE] Proof:', proof.slice(0, 66) + '...');

  return { encryptedPicks, proof };
}

export async function publicDecryptHandles(handles: readonly `0x${string}`[]) {
  if (!handles.length) {
    throw new Error('No handles to decrypt');
  }

  const instance = await ensureFheInstance();
  const result = await instance.publicDecrypt(handles);

  const clearValueMap = result?.clearValues || result?.values || {};
  const abiEncoded = (result?.abiEncodedClearValues || result?.abiEncoded || '0x') as `0x${string}`;
  const proof = (result?.decryptionProof || result?.proof || '0x') as `0x${string}`;

  const clearValues = handles.map((handle) => {
    const value = clearValueMap?.[handle];
    if (typeof value === 'bigint') return value;
    if (typeof value === 'number') return BigInt(value);
    if (typeof value === 'string') {
      try {
        return BigInt(value);
      } catch {
        return 0n;
      }
    }
    return 0n;
  });

  return {
    abiEncoded,
    proof,
    clearValues,
  };
}
