'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collectionGroup, query, orderBy } from "firebase/firestore";
import type { Transaction } from '@/lib/data';
import { format } from "date-fns";

export default function AdminTransactionsPage() {
  const firestore = useFirestore();

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collectionGroup(firestore, 'transactions'), orderBy('timestamp', 'desc'));
  }, [firestore]);

  const { data: transactions, isLoading } = useCollection<Transaction>(transactionsQuery);

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'Completed':
        return 'default';
      case 'Pending':
        return 'secondary';
      case 'Failed':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">All Transactions</CardTitle>
        <CardDescription>A complete history of all user transactions in the system.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User ID</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Grams</TableHead>
              <TableHead>Amount (₹)</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={6} className="text-center">Loading transactions...</TableCell>
              </TableRow>
            )}
            {!isLoading && transactions?.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center">No transactions found.</TableCell>
              </TableRow>
            )}
            {transactions?.map((txn) => (
              <TableRow key={txn.id}>
                <TableCell className="font-mono text-xs">{txn.userId}</TableCell>
                <TableCell>{txn.type}</TableCell>
                <TableCell>{txn.timestamp ? format(txn.timestamp.toDate(), "PPpp") : 'N/A'}</TableCell>
                <TableCell>{txn.grams.toFixed(4)} gm</TableCell>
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
  );
}
