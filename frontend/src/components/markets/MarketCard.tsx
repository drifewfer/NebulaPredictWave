import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDownRight, Clock, Users } from 'lucide-react';
import { Market } from '@/types/market';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useNavigate } from 'react-router-dom';

interface MarketCardProps {
  market: Market;
  index: number;
}

export const MarketCard = ({ market, index }: MarketCardProps) => {
  const navigate = useNavigate();

  const getStatusColor = (status: Market['status']) => {
    switch (status) {
      case 'active':
        return 'bg-bull/20 text-bull border-bull/30';
      case 'revealing':
        return 'bg-primary/20 text-primary border-primary/30';
      case 'completed':
        return 'bg-muted text-muted-foreground border-border';
      case 'pending':
        return 'bg-secondary text-secondary-foreground border-border';
    }
  };

  const getTimeRemaining = () => {
    const now = new Date();
    const diff = market.endTime.getTime() - now.getTime();
    
    if (diff <= 0) return 'Ended';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) return `${days}d ${hours}h`;
    return `${hours}h`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      whileHover={{ y: -8 }}
    >
      <Card 
        className="group relative overflow-hidden cursor-pointer bg-gradient-to-br from-card to-card/50 border-border hover:border-primary/50 transition-all duration-300"
        onClick={() => navigate(`/market/${market.id}`)}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        <div className="relative p-6 space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center overflow-hidden">
                {market.icon ? (
                  <img
                    src={market.icon}
                    alt={market.symbol}
                    className="w-8 h-8 object-contain"
                  />
                ) : (
                  <span className="text-2xl font-bold gradient-text-primary">
                    {market.symbol.substring(0, 1)}
                  </span>
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">{market.symbol}</h3>
                <p className="text-sm text-muted-foreground">{market.name}</p>
              </div>
            </div>
            <Badge className={`${getStatusColor(market.status)} font-medium`}>
              {market.status.toUpperCase()}
            </Badge>
          </div>

          {/* Prize Pool */}
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Total Prize Pool</p>
            <p className="text-2xl font-bold gradient-text-primary">{market.prizePool} ETH</p>
          </div>

          {/* Bull/Bear Distribution */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-1 text-bull">
                <ArrowUpRight className="w-4 h-4" />
                <span className="font-medium">{market.bullPercentage}% Bull</span>
              </div>
              <div className="flex items-center gap-1 text-bear">
                <ArrowDownRight className="w-4 h-4" />
                <span className="font-medium">{market.bearPercentage}% Bear</span>
              </div>
            </div>
            <div className="relative h-2 bg-secondary rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${market.bullPercentage}%` }}
                transition={{ duration: 1, delay: index * 0.1 + 0.3 }}
                className="absolute left-0 h-full bg-gradient-to-r from-bull to-bull/80"
              />
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center justify-between pt-2 border-t border-border/50">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Users className="w-4 h-4" />
              <span className="text-sm">{market.totalPredictions.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span className="text-sm font-medium">{getTimeRemaining()}</span>
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
};
