'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useUser, useCollection, useMemoFirebase, addDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase';
import { collection, query, limit, orderBy, serverTimestamp, doc, runTransaction, writeBatch } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Coins, Loader2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function BuyPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();

  const [isLoading, setIsLoading] = useState(false);
  const [inrAmount, setInrAmount] = useState('');
  const [gramAmount, setGramAmount] = useState('');
  const [activeTab, setActiveTab] = useState('rupees');

  const goldRateQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'goldRates'), orderBy('timestamp', 'desc'), limit(1));
  }, [firestore]);

  const { data: goldRates, isLoading: isRateLoading } = useCollection(goldRateQuery);
  const currentGoldRate = goldRates?.[0];
  const buyRate = currentGoldRate?.sellRatePerGram ?? 0; // User buys at the 'sell' rate

  const handleInrChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInrAmount(value);
    if (buyRate > 0) {
      const grams = parseFloat(value) / buyRate;
      setGramAmount(isNaN(grams) ? '' : grams.toFixed(4));
    }
  };

  const handleGramChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setGramAmount(value);
    if (buyRate > 0) {
      const inr = parseFloat(value) * buyRate;
      setInrAmount(isNaN(inr) ? '' : inr.toFixed(2));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !firestore || !buyRate) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'User not logged in or rate unavailable.',
      });
      return;
    }
    
    const finalGrams = parseFloat(gramAmount);
    const finalAmount = parseFloat(inrAmount);

    if (isNaN(finalGrams) || finalGrams <= 0) {
      toast({
        variant: 'destructive',
        title: 'Invalid Input',
        description: 'Please enter a valid amount of gold to buy.',
      });
      return;
    }

    setIsLoading(true);

    try {
      // This is a mock payment gateway step. In a real app, this would
      // involve redirecting to a payment provider.
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const walletRef = doc(firestore, 'users', user.uid, 'wallets', user.uid);
      const transactionRef = doc(collection(firestore, 'users', user.uid, 'transactions'));
      
      await runTransaction(firestore, async (transaction) => {
        const walletDoc = await transaction.get(walletRef);
        const currentGrams = walletDoc.exists() ? walletDoc.data().grams : 0;
        const newGrams = currentGrams + finalGrams;

        // Create or update wallet
        transaction.set(walletRef, { userId: user.uid, grams: newGrams }, { merge: true });

        // Record the transaction
        transaction.set(transactionRef, {
          userId: user.uid,
          type: 'Buy',
          grams: finalGrams,
          amount: finalAmount,
          pricePerGram: buyRate,
          timestamp: serverTimestamp(),
          status: 'Completed'
        });
      });

      toast({
        title: 'Purchase Successful!',
        description: `You have successfully purchased ${finalGrams.toFixed(4)} gm of gold.`,
      });
      router.push('/dashboard/wallet');

    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Purchase Failed',
        description: error.message || 'An unexpected error occurred.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const rateDisplay = isRateLoading ? 'Loading...' : `₹${buyRate.toLocaleString('en-IN')}/gm`;

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
          <Coins />
          Buy Digital Gold
        </CardTitle>
        <CardDescription>
          Live Buy Rate (24K): <span className="font-bold text-primary">{rateDisplay}</span>
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="rupees">By Amount (₹)</TabsTrigger>
              <TabsTrigger value="grams">By Weight (gm)</TabsTrigger>
            </TabsList>
            <TabsContent value="rupees" className="pt-4">
              <div className="space-y-2">
                <Label htmlFor="inrAmount">Amount in Rupees (₹)</Label>
                <Input
                  id="inrAmount"
                  type="number"
                  placeholder="e.g., 10000"
                  value={inrAmount}
                  onChange={handleInrChange}
                  disabled={isLoading || isRateLoading}
                  required
                />
              </div>
            </TabsContent>
            <TabsContent value="grams" className="pt-4">
              <div className="space-y-2">
                <Label htmlFor="gramAmount">Gold in Grams (gm)</Label>
                <Input
                  id="gramAmount"
                  type="number"
                  step="0.0001"
                  placeholder="e.g., 1.5"
                  value={gramAmount}
                  onChange={handleGramChange}
                  disabled={isLoading || isRateLoading}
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
                    <span className="text-muted-foreground">Gold to Receive:</span>
                    <span className="font-medium">{parseFloat(gramAmount || '0').toFixed(4)} gm</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">GST (3% included):</span>
                    <span className="font-medium">₹{((parseFloat(inrAmount || '0') / 1.03) * 0.03).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-base mt-2 pt-2 border-t">
                    <span>Total Payable:</span>
                    <span className="text-primary">₹{parseFloat(inrAmount || '0').toLocaleString('en-IN')}</span>
                </div>
            </CardContent>
          </Card>

        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" disabled={isLoading || isRateLoading || !inrAmount || !gramAmount}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              'Proceed to Payment'
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

