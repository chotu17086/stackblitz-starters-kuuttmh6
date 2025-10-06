import { Timestamp } from "firebase/firestore";

export type User = {
  id: string;
  displayName: string;
  email: string;
  photoURL: string;
  dateJoined: Timestamp;
};

export type Wallet = {
  id: string;
  userId: string;
  grams: number;
}

export type Transaction = {
  id: string;
  userId: string;
  type: 'Buy' | 'Sell' | 'Redeem' | 'Referral';
  timestamp: Timestamp;
  grams: number;
  amount: number;
  pricePerGram: number;
  status: 'Completed' | 'Pending' | 'Failed';
};

export type RedeemRequest = {
  id: string;
  userId: string;
  grams: number;
  redeemCode: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Redeemed';
  requestTimestamp: Timestamp;
  approvalTimestamp?: Timestamp;
  adminId?: string;
  user?: {
    displayName: string;
    email: string;
  }
}

export type GoldRate = {
    id: string;
    ratePerGram: number;
    sellRatePerGram: number;
    timestamp: Timestamp;
}


