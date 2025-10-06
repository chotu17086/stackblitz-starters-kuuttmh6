'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useFirestore, useUser, useCollection, useDoc, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, doc, limit } from "firebase/firestore";
import type { Transaction, Wallet as WalletType } from '@/lib/data';
import { format } from "date-fns";
import { Wallet, TrendingUp, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function WalletPage() {
  const { user } = useUser();
  const firestore = useFirestore();

  const walletRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid, 'wallets', user.uid);
  }, [firestore, user]);
  const { data: wallet, isLoading: isWalletLoading } = useDoc<WalletType>(walletRef);

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'users', user.uid, 'transactions'), orderBy('timestamp', 'desc'));
  }, [firestore, user]);
  const { data: transactions, isLoading: areTxnsLoading } = useCollection<Transaction>(transactionsQuery);

  const goldRateQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'goldRates'), orderBy('timestamp', 'desc'), limit(1));
  }, [firestore]);
  const { data: goldRates, isLoading: isRateLoading } = useCollection(goldRateQuery);
  const currentGoldRate = goldRates?.[0];

  const walletGrams = wallet?.grams ?? 0;
  const walletValue = currentGoldRate ? walletGrams * currentGoldRate.ratePerGram : 0;
  
  const isLoading = isWalletLoading || isRateLoading;

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'Completed': return 'default';
      case 'Pending': return 'secondary';
      case 'Failed': return 'destructive';
      default: return 'outline';
    }
  };

  const getTypeClasses = (type: string) => {
    switch (type) {
      case 'Buy': return 'text-green-600';
      case 'Sell': return 'text-red-600';
      case 'Redeem': return 'text-blue-600';
      case 'Referral': return 'text-yellow-600';
      default: return '';
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline flex items-center gap-2">
            <Wallet />
            My Wallet
          </CardTitle>
          <CardDescription>Your digital gold balance and transaction history.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="p-6 rounded-lg bg-primary/10 border border-primary/20">
                <p className="text-sm font-medium text-primary">Total Gold Balance</p>
                {isLoading ? <Skeleton className="h-9 w-48 mt-1" /> : <p className="text-3xl font-bold">{walletGrams.toFixed(4)} gm</p>}
            </div>
            <div className="p-6 rounded-lg bg-muted/30 border">
                <p className="text-sm font-medium text-muted-foreground">Current Value</p>
                {isLoading ? <Skeleton className="h-9 w-40 mt-1" /> : <p className="text-3xl font-bold">₹{walletValue.toLocaleString('en-IN')}</p>}
                <div className="text-xs text-muted-foreground flex items-center mt-1">
                    <TrendingUp className="h-4 w-4 mr-1 text-green-500"/>
                    <span>Based on live market rates</span>
                </div>
            </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Transaction History</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Grams</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {areTxnsLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    <Loader2 className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              )}
              {!areTxnsLoading && transactions?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">You have no transactions yet.</TableCell>
                </TableRow>
              )}
              {transactions?.map((txn) => (
                <TableRow key={txn.id}>
                  <TableCell className={`font-semibold ${getTypeClasses(txn.type)}`}>{txn.type}</TableCell>
                  <TableCell>{txn.timestamp ? format(txn.timestamp.toDate(), 'PPpp') : 'N/A'}</TableCell>
                  <TableCell className={`${txn.type === 'Sell' || txn.type === 'Redeem' ? 'text-red-600' : 'text-green-600'}`}>
                    {txn.type === 'Sell' || txn.type === 'Redeem' ? '-' : '+'}
                    {txn.grams.toFixed(4)} gm
                  </TableCell>
                  <TableCell>₹{txn.amount.toLocaleString('en-IN')}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(txn.status)}>{txn.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

