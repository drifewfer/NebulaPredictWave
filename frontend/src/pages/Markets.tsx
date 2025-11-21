import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { MarketCard } from '@/components/markets/MarketCard';
import { MarketFilters } from '@/components/markets/MarketFilters';
import { mockMarkets } from '@/data/mockMarkets';
import {
  useBatchCheckpointSummaries,
  useBatchPlayerLists,
  useBatchWaveSummaries,
  useListWaves,
} from '@/hooks/useNebulaPredictWave';
import { CONTRACT_ADDRESSES } from '@/config/contracts';
import { extractAssetFromWaveId, ORDERED_ASSETS, WEEKLY_ASSETS } from '@/config/assets';
import { formatEther } from 'viem';
import { Market } from '@/types/market';

const Markets = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Fetch waves from contract
  const { data: waveIdsResult, isLoading: isLoadingWaves, error: wavesError } = useListWaves();
  const waveIds = (waveIdsResult as string[] | undefined) ?? [];
  const { data: waveSummaries } = useBatchWaveSummaries(waveIds);
  const { data: checkpointSummaries } = useBatchCheckpointSummaries(waveIds);
  const { data: playerLists } = useBatchPlayerLists(waveIds);
  const contractDeployed = CONTRACT_ADDRESSES.NebulaPredictWave !== '0x0000000000000000000000000000000000000000';

  const chainMarkets = useMemo<Market[]>(() => {
    if (!waveIds.length || !waveSummaries) return [];

    const computeWeekNumber = (lockDate: Date) => {
      const firstDayOfYear = new Date(lockDate.getFullYear(), 0, 1);
      const pastDays = (lockDate.valueOf() - firstDayOfYear.valueOf()) / 86400000;
      return Math.ceil((pastDays + firstDayOfYear.getDay() + 1) / 7);
    };

    return waveIds
      .map((waveId, idx) => {
        const summary = waveSummaries[idx]?.result as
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
        if (!summary) return null;

        const checkpoints = checkpointSummaries?.[idx]?.result as
          | Array<{
              label: string;
              bullExposure: string;
              bearExposure: string;
              revealedBull: bigint;
              revealedBear: bigint;
              picksBull: bigint;
              picksBear: bigint;
            }>
          | undefined;

        const players = playerLists?.[idx]?.result as string[] | undefined;

        const [creator, entryFee, lockTime, prizePool, cancelled, settled, revealPending, exposuresReady] =
          summary;

        const lockDate = new Date(Number(lockTime) * 1000);
        const { assetId, weekLabel } = extractAssetFromWaveId(waveId);
        if (!assetId) return null;
        const meta = WEEKLY_ASSETS[assetId];
        const weekNumber = weekLabel ? Number(weekLabel) : computeWeekNumber(lockDate);

        const bullCount =
          checkpoints?.reduce((sum, cp) => sum + Number(cp.picksBull ?? 0n), 0) ?? 0;
        const bearCount =
          checkpoints?.reduce((sum, cp) => sum + Number(cp.picksBear ?? 0n), 0) ?? 0;
        const totalVotes = bullCount + bearCount;
        const bullPercentage = totalVotes > 0 ? Math.round((bullCount / totalVotes) * 100) : 50;
        const bearPercentage = 100 - bullPercentage;

        let status: Market['status'] = 'active';
        const now = Date.now();
        if (cancelled) {
          status = 'completed';
        } else if (settled) {
          status = 'completed';
        } else if (now > lockDate.getTime()) {
          status = exposuresReady ? 'revealing' : 'pending';
        }

        return {
          id: waveId,
          waveId,
          symbol: meta.symbol,
          name: meta.name,
          icon: meta.icon,
          status,
          prizePool: Number(formatEther(prizePool)).toFixed(4),
          totalPredictions: players?.length ?? 0,
          bullPercentage,
          bearPercentage,
          endTime: lockDate,
          weekNumber,
          onChain: true,
          entryFeeWei: entryFee,
          lockTime: lockDate,
          revealPending,
          exposuresReady,
        } as Market;
      })
      .filter((market): market is Market => Boolean(market));
  }, [waveIds, waveSummaries, checkpointSummaries, playerLists]);

  // Debug logging
  console.log('Contract Address:', CONTRACT_ADDRESSES.NebulaPredictWave);
  console.log('Wave IDs:', waveIds);
  console.log('Is Loading:', isLoadingWaves);
  console.log('Error:', wavesError);
  console.log('Chain Markets:', chainMarkets.length);

  const marketsToDisplay = chainMarkets.length > 0 ? chainMarkets : mockMarkets;

  const filteredMarkets = marketsToDisplay.filter((market) => {
    const matchesSearch =
      market.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      market.symbol.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || market.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Contract Status Banner */}
        {!contractDeployed && (
          <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/50 rounded-lg">
            <p className="text-yellow-600 dark:text-yellow-400 text-center">
              ⚠️ Contract not deployed yet. Showing mock data for demonstration purposes.
              <br />
              <span className="text-sm">Connect to Sepolia testnet and deploy the contract to enable real interactions.</span>
            </p>
          </div>
        )}

        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12 space-y-4"
        >
          <h1 className="text-5xl md:text-6xl font-bold">
            <span className="gradient-text-primary">Market Prediction</span>
            <br />
            <span className="text-foreground">Powered by FHE</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Predict weekly crypto market trends with fully homomorphic encryption. 
            Your predictions stay private until reveal.
          </p>
          <div className="flex gap-4 justify-center pt-4">
            <div className="text-center">
              <p className="text-3xl font-bold text-primary">{marketsToDisplay.length}</p>
              <p className="text-sm text-muted-foreground">Active Markets</p>
            </div>
            <div className="w-px bg-border" />
            <div className="text-center">
              <p className="text-3xl font-bold text-bull">
                {marketsToDisplay.reduce((sum, m) => sum + m.totalPredictions, 0).toLocaleString()}
              </p>
              <p className="text-sm text-muted-foreground">Total Predictions</p>
            </div>
            <div className="w-px bg-border" />
            <div className="text-center">
              <p className="text-3xl font-bold gradient-text-primary">
                {marketsToDisplay.reduce((sum, m) => sum + parseFloat(m.prizePool), 0).toFixed(1)} ETH
              </p>
              <p className="text-sm text-muted-foreground">Total Pools</p>
            </div>
          </div>
        </motion.div>

        {/* Filters */}
        <div className="mb-8">
          <MarketFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
          />
        </div>

        {/* Market Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMarkets.map((market, index) => (
            <MarketCard key={market.id} market={market} index={index} />
          ))}
        </div>

        {filteredMarkets.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <p className="text-xl text-muted-foreground">No markets found</p>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Markets;
