'use client';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ArrowLeftRight,
  Coins,
  Gem,
  Gift,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import Link from "next/link";
import { useFirestore, useUser, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, limit, orderBy } from "firebase/firestore";
import { doc } from 'firebase/firestore';
import { useDoc } from '@/firebase/firestore/use-doc';
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const walletRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid, 'wallets', user.uid);
  }, [firestore, user]);
  const { data: wallet, isLoading: isWalletLoading } = useDoc(walletRef);

  const goldRateQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'goldRates'), orderBy('timestamp', 'desc'), limit(1));
  }, [firestore]);

  const { data: goldRates, isLoading: isRateLoading } = useCollection(goldRateQuery);
  const currentGoldRate = goldRates?.[0];

  const walletGrams = wallet?.grams ?? 0;
  const walletValue = currentGoldRate ? walletGrams * currentGoldRate.ratePerGram : 0;
  
  // TODO: Implement referral rewards logic
  const referralRewards = 0; 

  const isLoading = isWalletLoading || isRateLoading;

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="col-span-1 lg:col-span-2 bg-primary/10 border-primary/20">
          <CardHeader className="pb-2">
            <CardDescription className="font-headline text-primary">Live Gold Rate (24K)</CardDescription>
             {isLoading ? (
                <Skeleton className="h-10 w-48" />
              ) : (
                <CardTitle className="text-4xl font-bold text-primary">
                ₹{currentGoldRate?.ratePerGram.toLocaleString("en-IN") ?? '...'}
                <span className="text-lg font-normal text-muted-foreground">/gm</span>
                </CardTitle>
              )}
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground flex items-center">
                <TrendingUp className="h-4 w-4 mr-1 text-green-500"/>
                <span>+0.5% vs yesterday</span>
            </div>
          </CardContent>
        </Card>
        <StatCard
          title="Wallet Balance (Grams)"
          value={isLoading ? <Skeleton className="h-6 w-32" /> : `${walletGrams.toLocaleString("en-IN", {maximumFractionDigits: 4})} gm`}
          description={isLoading ? <Skeleton className="h-4 w-24 mt-1" /> : `Value: ₹${walletValue.toLocaleString("en-IN")}`}
          icon={Wallet}
        />
        <StatCard
          title="Referral Rewards"
          value={`₹${referralRewards.toLocaleString("en-IN")}`}
          description="Earned from your network"
          icon={Gift}
        />
      </div>
      
      <div className="space-y-4">
        <h2 className="text-xl font-headline font-semibold">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Link href="/dashboard/buy" passHref>
            <Button size="lg" className="w-full justify-start h-20 text-lg">
              <Coins className="mr-4" size={24} />
              Buy Gold
            </Button>
          </Link>
          <Link href="/dashboard/sell" passHref>
            <Button size="lg" variant="secondary" className="w-full justify-start h-20 text-lg">
              <ArrowLeftRight className="mr-4" size={24} />
              Sell Gold
            </Button>
          </Link>
           <Link href="/dashboard/redeem" passHref>
            <Button size="lg" variant="outline" className="w-full justify-start h-20 text-lg">
              <Gem className="mr-4" size={24} />
              Redeem
            </Button>
          </Link>
        </div>
      </div>
      
      <Card>
        <CardHeader>
            <CardTitle className="font-headline">Today's Special Offer</CardTitle>
            <CardDescription>Don't miss out on this limited-time opportunity!</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="p-6 bg-accent/10 rounded-lg">
                <h3 className="font-bold text-accent font-headline text-lg">Get 2% Extra Gold on purchases above ₹50,000!</h3>
                <p className="text-muted-foreground mt-2">Use code: <span className="font-mono p-1 rounded-md bg-background">GOLDENDEAL</span></p>
                <Link href="/dashboard/buy" passHref>
                  <Button className="mt-4 bg-accent text-accent-foreground hover:bg-accent/90">
                      Buy Now
                  </Button>
                </Link>
            </div>
        </CardContent>
      </Card>

    </div>
  );
}

