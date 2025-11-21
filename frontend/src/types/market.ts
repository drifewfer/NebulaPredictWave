export type MarketStatus = 'active' | 'revealing' | 'completed' | 'pending';
export type PredictionDirection = 'bull' | 'bear' | null;

export interface Market {
  id: string;
  symbol: string;
  name: string;
  icon: string;
  status: MarketStatus;
  prizePool: string;
  totalPredictions: number;
  bullPercentage: number;
  bearPercentage: number;
  endTime: Date;
  weekNumber: number;
  onChain?: boolean;
  waveId?: string;
  entryFeeWei?: bigint;
  lockTime?: Date;
  revealPending?: boolean;
  exposuresReady?: boolean;
}

export interface Prediction {
  id: string;
  marketId: string;
  direction: PredictionDirection;
  amount: string;
  timestamp: Date;
  encrypted: boolean;
  revealed: boolean;
}

export interface DecryptionLog {
  id: string;
  timestamp: Date;
  address: string;
  result: 'bull' | 'bear';
  reward: string;
}
