'use client';

import { PricingTool } from "@/components/admin/pricing-tool";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { DollarSign, Users, Package, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking } from "@/firebase";
import { collection, collectionGroup, query, where, doc, serverTimestamp, getDocs, runTransaction } from "firebase/firestore";
import type { RedeemRequest, Transaction, User } from "@/lib/data";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";

export default function AdminDashboardPage() {
    const firestore = useFirestore();
    const { toast } = useToast();

    const [stats, setStats] = useState({
        totalRevenue: 0,
        totalUsers: 0,
        totalGoldSold: 0,
        totalProfit: 0,
    });
    const [statsLoading, setStatsLoading] = useState(true);

    const redeemRequestsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collectionGroup(firestore, 'redeemRequests'), where('status', '==', 'Pending'));
    }, [firestore]);

    const { data: pendingRedemptions, isLoading: isRedemptionLoading } = useCollection<RedeemRequest>(redeemRequestsQuery);

    useEffect(() => {
        async function fetchStats() {
            if (!firestore) return;
            setStatsLoading(true);
            try {
                const usersQuery = query(collection(firestore, 'users'));
                const usersSnapshot = await getDocs(usersQuery);
                const totalUsers = usersSnapshot.size;

                const transactionsQuery = query(collectionGroup(firestore, 'transactions'), where('status', '==', 'Completed'));
                const transactionsSnapshot = await getDocs(transactionsQuery);

                let totalRevenue = 0;
                let totalGoldSold = 0;
                let totalCost = 0;

                transactionsSnapshot.forEach(doc => {
                    const txn = doc.data() as Transaction;
                    if (txn.type === 'Buy') {
                        totalRevenue += txn.amount;
                        totalGoldSold += txn.grams;
                        // Assuming cost is the base rate, not the sell rate
                        totalCost += txn.grams * (txn.pricePerGram / 1.055); // simplified cost assumption
                    }
                });

                const totalProfit = totalRevenue - totalCost;

                setStats({
                    totalRevenue,
                    totalUsers,
                    totalGoldSold,
                    totalProfit
                });
            } catch (error) {
                console.error("Error fetching stats:", error);
                toast({ variant: "destructive", title: "Error", description: "Could not load dashboard statistics." });
            } finally {
                setStatsLoading(false);
            }
        }
        fetchStats();
    }, [firestore, toast]);


    const handleApproval = async (request: RedeemRequest, newStatus: 'Approved' | 'Rejected') => {
        if (!firestore || !request.userId || !request.id) return;

        const requestRef = doc(firestore, 'users', request.userId, 'redeemRequests', request.id);
        const walletRef = doc(firestore, 'users', request.userId, 'wallets', request.userId);
        const transactionRef = collection(firestore, 'users', request.userId, 'transactions');

        try {
            if (newStatus === 'Approved') {
                 await runTransaction(firestore, async (transaction) => {
                    const walletDoc = await transaction.get(walletRef);
                    if (!walletDoc.exists() || walletDoc.data().grams < request.grams) {
                        throw new Error("Insufficient gold in user's wallet.");
                    }

                    const newBalance = walletDoc.data().grams - request.grams;
                    transaction.update(walletRef, { grams: newBalance });
                    
                    transaction.update(requestRef, { 
                        status: newStatus,
                        approvalTimestamp: serverTimestamp(),
                    });

                    // Create a corresponding transaction
                    transaction.set(doc(transactionRef), {
                        userId: request.userId,
                        type: 'Redeem',
                        grams: request.grams,
                        amount: 0, // No monetary exchange for redemption itself
                        pricePerGram: 0,
                        timestamp: serverTimestamp(),
                        status: 'Completed'
                    });
                });
            } else { // Rejected
                updateDocumentNonBlocking(requestRef, { 
                    status: newStatus,
                    approvalTimestamp: serverTimestamp(),
                });
            }

            toast({
                title: `Request ${newStatus}`,
                description: `The redemption request for ${request.grams}gm has been ${newStatus.toLowerCase()}.`,
            });
        } catch (error: any) {
            console.error("Error handling approval:", error);
            toast({
                variant: 'destructive',
                title: 'Approval Failed',
                description: error.message || "An unexpected error occurred.",
            });
        }
    };
    
    const isLoading = statsLoading || isRedemptionLoading;

    return (
        <div className="flex flex-col gap-8">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Total Revenue" value={`₹${stats.totalRevenue.toLocaleString('en-IN')}`} description={statsLoading ? "Loading..." : "+20.1% from last month"} icon={DollarSign} />
                <StatCard title="Total Users" value={stats.totalUsers.toString()} description={statsLoading ? "Loading..." : "+180 this month"} icon={Users} />
                <StatCard title="Total Gold Sold" value={`${stats.totalGoldSold.toFixed(2)} gm`} description={statsLoading ? "Loading..." : "+12.5 gm from last month"} icon={Package} />
                <StatCard title="Total Profit" value={`₹${stats.totalProfit.toLocaleString('en-IN')}`} description={statsLoading ? "Loading..." : "+15% from last month"} icon={DollarSign} />
            </div>

            <div className="grid gap-8 lg:grid-cols-5">
                <div className="lg:col-span-3">
                    <PricingTool />
                </div>
                <div className="lg:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="font-headline">Redemption Approvals</CardTitle>
                            <CardDescription>Verify and approve in-store redemptions.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>User ID</TableHead>
                                        <TableHead>Grams</TableHead>
                                        <TableHead>Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {isLoading && <TableRow><TableCell colSpan={3} className="text-center"><Loader2 className="mx-auto animate-spin" /></TableCell></TableRow>}
                                    {!isLoading && (!pendingRedemptions || pendingRedemptions.length === 0) ? (
                                        <TableRow>
                                            <TableCell colSpan={3} className="text-center">No pending redemptions.</TableCell>
                                        </TableRow>
                                    ) : (
                                        pendingRedemptions?.map(req => (
                                        <TableRow key={req.id}>
                                            <TableCell className="font-mono text-xs">{req.userId.substring(0,10)}...</TableCell>
                                            <TableCell>{req.grams.toFixed(2)}</TableCell>
                                            <TableCell className="flex gap-2">
                                                <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => handleApproval(req, 'Approved')}>
                                                    <CheckCircle className="h-4 w-4 text-green-500"/>
                                                </Button>
                                                <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => handleApproval(req, 'Rejected')}>
                                                    <XCircle className="h-4 w-4 text-red-500"/>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    )))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
