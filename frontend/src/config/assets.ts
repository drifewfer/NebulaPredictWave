export type WeeklyAssetId = 'btc' | 'eth' | 'sol' | 'bnb' | 'xrp' | 'doge';

export const WEEKLY_ASSETS: Record<WeeklyAssetId, { symbol: string; name: string; icon: string }> = {
  btc: {
    symbol: 'BTC',
    name: 'Bitcoin',
    icon: 'https://s2.coinmarketcap.com/static/img/coins/64x64/1.png'
  },
  eth: {
    symbol: 'ETH',
    name: 'Ethereum',
    icon: 'https://s2.coinmarketcap.com/static/img/coins/64x64/1027.png'
  },
  sol: {
    symbol: 'SOL',
    name: 'Solana',
    icon: 'https://s2.coinmarketcap.com/static/img/coins/64x64/5426.png'
  },
  bnb: {
    symbol: 'BNB',
    name: 'BNB',
    icon: 'https://s2.coinmarketcap.com/static/img/coins/64x64/1839.png'
  },
  xrp: {
    symbol: 'XRP',
    name: 'Ripple',
    icon: 'https://s2.coinmarketcap.com/static/img/coins/64x64/52.png'
  },
  doge: {
    symbol: 'DOGE',
    name: 'Dogecoin',
    icon: 'https://s2.coinmarketcap.com/static/img/coins/64x64/74.png'
  },
};

export const ORDERED_ASSETS: WeeklyAssetId[] = ['btc', 'eth', 'sol', 'bnb', 'xrp', 'doge'];

export function extractAssetFromWaveId(waveId: string): { assetId: WeeklyAssetId | null; weekLabel?: string } {
  const normalized = waveId.toLowerCase();
  const found = ORDERED_ASSETS.find((asset) => normalized.startsWith(asset));
  if (!found) return { assetId: null };

  const weekMatch = normalized.match(/week[-_]?(\d+)/);
  return {
    assetId: found,
    weekLabel: weekMatch ? weekMatch[1] : undefined,
  };
}
