import '@rainbow-me/rainbowkit/styles.css';
import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { sepolia } from 'wagmi/chains';

export const config = getDefaultConfig({
  appName: 'NebulaPredictWave - FHE Predictions',
  projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || 'c6c9746e38da6ca59d875f5e5cfb1a25',
  chains: [sepolia],
  ssr: false,
});
