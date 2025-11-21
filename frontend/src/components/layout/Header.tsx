import { ConnectButton } from '@rainbow-me/rainbowkit';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { TrendingUp } from 'lucide-react';

export const Header = () => {
  return (
    <motion.header 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="border-b border-border bg-card/50 backdrop-blur-xl sticky top-0 z-50"
    >
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
              <TrendingUp className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold gradient-text-primary">FHE Predictor</h1>
              <p className="text-xs text-muted-foreground">Encrypted Market Forecasting</p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link 
              to="/" 
              className="text-sm font-medium text-foreground hover:text-primary transition-colors"
            >
              Markets
            </Link>
            <Link 
              to="/create" 
              className="text-sm font-medium text-foreground hover:text-primary transition-colors"
            >
              Create
            </Link>
            <Link 
              to="/my-predictions" 
              className="text-sm font-medium text-foreground hover:text-primary transition-colors"
            >
              My Predictions
            </Link>
          </nav>

          <ConnectButton />
        </div>
      </div>
    </motion.header>
  );
};
