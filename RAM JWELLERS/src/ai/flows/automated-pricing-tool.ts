'use server';

/**
 * @fileOverview Automated pricing tool flow that calculates gold buy/sell prices based on market rates, margin, GST, and referral rewards.
 *
 * - calculateGoldPrice - A function that calculates the gold price.
 * - CalculateGoldPriceInput - The input type for the calculateGoldPrice function.
 * - CalculateGoldPriceOutput - The return type for the calculateGoldPrice function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CalculateGoldPriceInputSchema = z.object({
  marketBuyPricePerGram: z.number().describe('The current market buy price of gold per gram in INR.'),
  desiredMarginPercentage: z.number().describe('The desired margin percentage to apply for profit.'),
  gstPercentage: z.number().describe('The Goods and Services Tax (GST) percentage to apply.'),
  referralRewardPerGram: z.number().describe('The referral reward amount to deduct per gram.'),
});
export type CalculateGoldPriceInput = z.infer<typeof CalculateGoldPriceInputSchema>;

const CalculateGoldPriceOutputSchema = z.object({
  calculatedSellPricePerGram: z.number().describe('The calculated sell price of gold per gram, including margin, GST, and referral rewards.'),
  profitPerGram: z.number().describe('The profit per gram after deducting all expenses and rewards.'),
});
export type CalculateGoldPriceOutput = z.infer<typeof CalculateGoldPriceOutputSchema>;

export async function calculateGoldPrice(input: CalculateGoldPriceInput): Promise<CalculateGoldPriceOutput> {
  return calculateGoldPriceFlow(input);
}

const calculateGoldPricePrompt = ai.definePrompt({
  name: 'calculateGoldPricePrompt',
  input: {schema: CalculateGoldPriceInputSchema},
  output: {schema: CalculateGoldPriceOutputSchema},
  prompt: `You are an expert in financial calculations, specifically for gold pricing.

  Given the following information, calculate the final sell price of gold per gram and the profit per gram:

  Market Buy Price: ₹{{marketBuyPricePerGram}}
  Desired Margin Percentage: {{desiredMarginPercentage}}%
  GST Percentage: {{gstPercentage}}%
  Referral Reward per Gram: ₹{{referralRewardPerGram}}

  Calculate the sell price by adding the margin to the market buy price, then adding GST, and finally subtracting the referral reward.

  Ensure the output is accurate and clearly reflects all calculations.

  Profit per gram = calculatedSellPricePerGram - marketBuyPricePerGram

  Return the calculated sell price and profit per gram as numbers. Do not include currency symbols or text.`,
});

const calculateGoldPriceFlow = ai.defineFlow(
  {
    name: 'calculateGoldPriceFlow',
    inputSchema: CalculateGoldPriceInputSchema,
    outputSchema: CalculateGoldPriceOutputSchema,
  },
  async input => {
    const {output} = await calculateGoldPricePrompt(input);
    return output!;
  }
);
