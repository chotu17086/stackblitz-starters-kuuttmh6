'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useUser, useDoc, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { doc, collection, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Gem, Loader2, QrCode } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export default function RedeemPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gramAmount, setGramAmount] = useState('');
  const [showRedeemCode, setShowRedeemCode] = useState(false);
  const [redeemCode, setRedeemCode] = useState('');
  const [submittedGrams, setSubmittedGrams] = useState(0);

  const walletRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid, 'wallets', user.uid);
  }, [firestore, user]);

  const { data: wallet, isLoading: isWalletLoading } = useDoc(walletRef);
  const availableGrams = wallet?.grams ?? 0;

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const numericValue = parseFloat(value);
    if (numericValue > availableGrams) {
      setGramAmount(availableGrams.toFixed(4));
    } else if (numericValue < 0) {
        setGramAmount('0');
    } else {
      setGramAmount(value);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'User not logged in.' });
      return;
    }

    const finalGrams = parseFloat(gramAmount);
    if (isNaN(finalGrams) || finalGrams <= 0 || finalGrams > availableGrams) {
      toast({ variant: 'destructive', title: 'Invalid Amount', description: 'Please enter a valid amount to redeem.' });
      return;
    }

    setIsSubmitting(true);
    
    try {
      const code = `RD-${user.uid.substring(0, 4).toUpperCase()}-${Date.now().toString().slice(-6)}`;
      
      const redeemRequestRef = collection(firestore, 'users', user.uid, 'redeemRequests');
      const redeemRequestData = {
        userId: user.uid,
        user: {
            displayName: user.displayName,
            email: user.email,
        },
        grams: finalGrams,
        redeemCode: code,
        status: 'Pending',
        requestTimestamp: serverTimestamp(),
      };

      addDocumentNonBlocking(redeemRequestRef, redeemRequestData);
      
      setRedeemCode(code);
      setSubmittedGrams(finalGrams);
      setShowRedeemCode(true);

      toast({
        title: 'Redemption Request Submitted',
        description: `Your request to redeem ${finalGrams} gm has been submitted.`,
      });

    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Redemption Failed', description: error.message || 'An unexpected error occurred.' });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleDialogClose = () => {
    setShowRedeemCode(false);
    setRedeemCode('');
    setGramAmount('');
    setSubmittedGrams(0);
    router.push('/dashboard/wallet');
  }
  
  const isLoading = isWalletLoading || isSubmitting;

  return (
    <>
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
          <Gem />
          Redeem Gold for Jewellery
        </CardTitle>
        <CardDescription>
          Generate a token to redeem your digital gold for physical jewellery in-store.
          You have <span className="font-bold text-primary">{availableGrams.toFixed(4)} gm</span> available.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="gramAmount">Gold to Redeem (gm)</Label>
            <div className="flex gap-2">
              <Input
                id="gramAmount"
                type="number"
                step="0.0001"
                min="0"
                max={availableGrams.toFixed(4)}
                placeholder={`Max ${availableGrams.toFixed(4)}`}
                value={gramAmount}
                onChange={handleAmountChange}
                disabled={isLoading}
                required
              />
              <Button variant="secondary" type="button" onClick={() => setGramAmount(availableGrams.toFixed(4))}>Max</Button>
            </div>
          </div>
           <Card className="mt-6 bg-muted/50">
            <CardHeader>
                <CardTitle className="text-lg font-headline">Redemption Details</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground">
                    This will generate a unique, one-time use code to be presented at our store. The corresponding gold amount will be deducted from your digital wallet upon successful redemption by our staff.
                </p>
            </CardContent>
          </Card>
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" disabled={isLoading || !gramAmount || parseFloat(gramAmount) <= 0}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              'Generate Redemption Code'
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>

    <AlertDialog open={showRedeemCode} onOpenChange={setShowRedeemCode}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-headline text-center text-2xl">Your Redemption Code</AlertDialogTitle>
            <AlertDialogDescription className="text-center">
              Present this code at the Ram Jewellers store to redeem your gold.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col items-center justify-center gap-4 p-6 bg-primary/10 rounded-lg">
            <QrCode className="w-32 h-32 text-primary" />
            <p className="text-4xl font-bold font-mono tracking-widest text-primary">{redeemCode}</p>
            <p className="font-bold text-xl">{submittedGrams.toFixed(4)} gm</p>
          </div>
          <AlertDialogFooter>
            <AlertDialogAction onClick={handleDialogClose}>Done</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
