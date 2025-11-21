import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, AlertCircle, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useNavigate } from 'react-router-dom';
import { useCreateWave } from '@/hooks/useNebulaPredictWave';
import { useToast } from '@/hooks/use-toast';
import { parseEther } from 'viem';
import { useAccount } from 'wagmi';

const CreatePrediction = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { address, isConnected } = useAccount();
  const { createWave, isPending, isConfirming, isSuccess, error } = useCreateWave();

  const [waveId, setWaveId] = useState('');
  const [entryFee, setEntryFee] = useState('0.01');
  const [duration, setDuration] = useState('7');
  const [checkpoints, setCheckpoints] = useState(['Day 1', 'Day 2']);

  const addCheckpoint = () => {
    if (checkpoints.length < 10) {
      setCheckpoints([...checkpoints, `Day ${checkpoints.length + 1}`]);
    }
  };

  const removeCheckpoint = (index: number) => {
    if (checkpoints.length > 2) {
      setCheckpoints(checkpoints.filter((_, i) => i !== index));
    }
  };

  const updateCheckpoint = (index: number, value: string) => {
    const newCheckpoints = [...checkpoints];
    newCheckpoints[index] = value;
    setCheckpoints(newCheckpoints);
  };

  const handleSubmit = async () => {
    if (!isConnected) {
      toast({
        title: 'Wallet Not Connected',
        description: 'Please connect your wallet to create a wave',
        variant: 'destructive',
      });
      return;
    }

    if (!waveId || !entryFee || !duration) {
      toast({
        title: 'Invalid Input',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    try {
      const entryFeeWei = parseEther(entryFee);
      const durationSeconds = BigInt(Number(duration) * 24 * 60 * 60); // days to seconds

      createWave(waveId, entryFeeWei, durationSeconds, checkpoints);

      toast({
        title: 'Creating Wave',
        description: 'Transaction submitted, waiting for confirmation...',
      });
    } catch (err) {
      console.error(err);
      toast({
        title: 'Error',
        description: 'Failed to create wave',
        variant: 'destructive',
      });
    }
  };

  // Handle success
  useEffect(() => {
    if (isSuccess) {
      toast({
        title: 'Wave Created!',
        description: `Wave ${waveId} has been created successfully`,
      });
      setTimeout(() => navigate('/'), 2000);
    }
  }, [isSuccess]);

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="container mx-auto px-4 max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {/* Header */}
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-bold gradient-text-primary">Create Prediction Wave</h1>
            <p className="text-muted-foreground">
              Set up a new prediction market with FHE encryption
            </p>
          </div>

          {!isConnected && (
            <Card className="p-4 bg-yellow-500/10 border-yellow-500/50">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-yellow-600" />
                <p className="text-yellow-600 dark:text-yellow-400">
                  Please connect your wallet to create a prediction wave
                </p>
              </div>
            </Card>
          )}

          {/* Form */}
          <Card className="p-8">
            <div className="space-y-6">
              {/* Wave ID */}
              <div>
                <Label htmlFor="waveId">Wave ID</Label>
                <Input
                  id="waveId"
                  placeholder="e.g., btc-week-1"
                  value={waveId}
                  onChange={(e) => setWaveId(e.target.value)}
                  className="mt-2"
                  disabled={isPending || isConfirming}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Unique identifier for your prediction wave
                </p>
              </div>

              {/* Entry Fee */}
              <div>
                <Label htmlFor="entryFee">Entry Fee (ETH)</Label>
                <Input
                  id="entryFee"
                  type="number"
                  step="0.001"
                  min="0.001"
                  placeholder="0.01"
                  value={entryFee}
                  onChange={(e) => setEntryFee(e.target.value)}
                  className="mt-2"
                  disabled={isPending || isConfirming}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Minimum: 0.001 ETH
                </p>
              </div>

              {/* Duration */}
              <div>
                <Label htmlFor="duration">Duration (Days)</Label>
                <Input
                  id="duration"
                  type="number"
                  min="1"
                  max="10"
                  placeholder="7"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="mt-2"
                  disabled={isPending || isConfirming}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  How long until predictions lock
                </p>
              </div>

              {/* Checkpoints */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Prediction Checkpoints</Label>
                  <span className="text-xs text-muted-foreground">
                    {checkpoints.length}/10
                  </span>
                </div>

                <div className="space-y-3">
                  {checkpoints.map((checkpoint, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={checkpoint}
                        onChange={(e) => updateCheckpoint(index, e.target.value)}
                        placeholder={`Checkpoint ${index + 1}`}
                        disabled={isPending || isConfirming}
                      />
                      {checkpoints.length > 2 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => removeCheckpoint(index)}
                          disabled={isPending || isConfirming}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                {checkpoints.length < 10 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addCheckpoint}
                    className="w-full mt-3 border-dashed"
                    disabled={isPending || isConfirming}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Checkpoint
                  </Button>
                )}

                <p className="text-xs text-muted-foreground mt-2">
                  Players will predict Bull/Bear for each checkpoint
                </p>
              </div>

              {/* Submit Button */}
              <Button
                onClick={handleSubmit}
                disabled={!isConnected || isPending || isConfirming}
                className="w-full glow-primary"
              >
                {isPending || isConfirming ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {isPending ? 'Waiting for approval...' : 'Confirming transaction...'}
                  </>
                ) : (
                  'Create Wave'
                )}
              </Button>

              {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/50 rounded-lg">
                  <p className="text-sm text-red-600 dark:text-red-400">
                    Error: {error.message}
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Info Card */}
          <Card className="p-6 bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
            <h3 className="font-semibold mb-2">How it works</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>• Players submit encrypted predictions (Bull/Bear) for each checkpoint</li>
              <li>• All predictions remain private until the wave locks</li>
              <li>• After locking, predictions are revealed using FHE decryption</li>
              <li>• Random outcomes are generated and winners split the prize pool</li>
            </ul>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default CreatePrediction;
