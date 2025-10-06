'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useUser, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, limit, orderBy, serverTimestamp, doc, runTransaction } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeftRight, Loader2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function SellPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();

  const [isLoading, setIsLoading] = useState(false);
  const [inrAmount, setInrAmount] = useState('');
  const [gramAmount, setGramAmount] = useState('');
  const [activeTab, setActiveTab] = useState('grams');

  const goldRateQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'goldRates'), orderBy('timestamp', 'desc'), limit(1));
  }, [firestore]);
  
  const { data: goldRates, isLoading: isRateLoading } = useCollection(goldRateQuery);
  const currentGoldRate = goldRates?.[0];
  const sellRate = currentGoldRate?.ratePerGram ?? 0; // User sells at the base 'rate'

  const walletRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid, 'wallets', user.uid);
  }, [firestore, user]);

  const { data: wallet, isLoading: isWalletLoading } = useDoc(walletRef);
  const availableGrams = wallet?.grams ?? 0;

  const handleInrChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInrAmount(value);
    if (sellRate > 0) {
      const grams = parseFloat(value) / sellRate;
      setGramAmount(isNaN(grams) ? '' : grams.toFixed(4));
    }
  };

  const handleGramChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setGramAmount(value);
    if (sellRate > 0) {
      const inr = parseFloat(value) * sellRate;
      setInrAmount(isNaN(inr) ? '' : inr.toFixed(2));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !firestore || !sellRate) {
      toast({ variant: 'destructive', title: 'Error', description: 'User not logged in or rate unavailable.' });
      return;
    }
    
    const finalGrams = parseFloat(gramAmount);
    const finalAmount = parseFloat(inrAmount);

    if (isNaN(finalGrams) || finalGrams <= 0 || finalGrams > availableGrams) {
      toast({ variant: 'destructive', title: 'Invalid Input', description: 'You cannot sell more gold than you own.' });
      return;
    }

    setIsLoading(true);

    try {
      const userWalletRef = doc(firestore, 'users', user.uid, 'wallets', user.uid);
      const transactionRef = doc(collection(firestore, 'users', user.uid, 'transactions'));

      await runTransaction(firestore, async (transaction) => {
        const walletDoc = await transaction.get(userWalletRef);
        if (!walletDoc.exists() || walletDoc.data().grams < finalGrams) {
          throw new Error("Insufficient balance.");
        }

        const newGrams = walletDoc.data().grams - finalGrams;
        transaction.update(userWalletRef, { grams: newGrams });

        transaction.set(transactionRef, {
          userId: user.uid,
          type: 'Sell',
          grams: finalGrams,
          amount: finalAmount,
          pricePerGram: sellRate,
          timestamp: serverTimestamp(),
          status: 'Completed'
        });
      });

      toast({
        title: 'Sale Successful!',
        description: `You have sold ${finalGrams.toFixed(4)} gm of gold. The amount will be credited to your bank account.`,
      });
      router.push('/dashboard/wallet');

    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Sale Failed', description: error.message || 'An unexpected error occurred.' });
    } finally {
      setIsLoading(false);
    }
  };

  const rateDisplay = isRateLoading ? 'Loading...' : `₹${sellRate.toLocaleString('en-IN')}/gm`;

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
          <ArrowLeftRight />
          Sell Digital Gold
        </CardTitle>
        <CardDescription>
          Live Sell Rate (24K): <span className="font-bold text-primary">{rateDisplay}</span>. You have <span className="font-bold text-primary">{availableGrams.toFixed(4)} gm</span> available.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="grams">By Weight (gm)</TabsTrigger>
              <TabsTrigger value="rupees">By Amount (₹)</TabsTrigger>
            </TabsList>
            <TabsContent value="grams" className="pt-4">
              <div className="space-y-2">
                <Label htmlFor="gramAmount">Gold to Sell (gm)</Label>
                <div className="flex gap-2">
                  <Input
                    id="gramAmount"
                    type="number"
                    step="0.0001"
                    placeholder={`Max ${availableGrams.toFixed(4)}`}
                    value={gramAmount}
                    onChange={handleGramChange}
                    disabled={isLoading || isRateLoading || isWalletLoading}
                    required
                  />
                  <Button variant="secondary" type="button" onClick={() => setGramAmount(availableGrams.toString())}>Max</Button>
                </div>
              </div>
            </TabsContent>
            <TabsContent value="rupees" className="pt-4">
              <div className="space-y-2">
                <Label htmlFor="inrAmount">Amount in Rupees (₹)</Label>
                <Input
                  id="inrAmount"
                  type="number"
                  placeholder="e.g., 5000"
                  value={inrAmount}
                  onChange={handleInrChange}
                  disabled={isLoading || isRateLoading || isWalletLoading}
                  required
                />
              </div>
            </TabsContent>
          </Tabs>

          <Card className="mt-6 bg-muted/50">
            <CardHeader>
                <CardTitle className="text-lg font-headline">Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Gold to Sell:</span>
                    <span className="font-medium">{parseFloat(gramAmount || '0').toFixed(4)} gm</span>
                </div>
                <div className="flex justify-between font-bold text-base mt-2 pt-2 border-t">
                    <span>Amount to Receive:</span>
                    <span className="text-primary">₹{parseFloat(inrAmount || '0').toLocaleString('en-IN')}</span>
                </div>
            </CardContent>
          </Card>

        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" disabled={isLoading || isRateLoading || isWalletLoading || !inrAmount || !gramAmount || parseFloat(gramAmount) <= 0}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              'Confirm Sale'
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
