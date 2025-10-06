"use server";

import { calculateGoldPrice } from "@/ai/flows/automated-pricing-tool";
import { z } from "zod";

const formSchema = z.object({
  marketBuyPricePerGram: z.coerce.number({invalid_type_error: "Please enter a valid number."}).positive({ message: "Market price must be positive." }),
  desiredMarginPercentage: z.coerce.number({invalid_type_error: "Please enter a valid number."}).min(0, { message: "Margin cannot be negative." }),
  gstPercentage: z.coerce.number({invalid_type_error: "Please enter a valid number."}).min(0, { message: "GST cannot be negative." }),
  referralRewardPerGram: z.coerce.number({invalid_type_error: "Please enter a valid number."}).min(0, { message: "Referral reward cannot be negative." }),
});

export type PricingState = {
  error: string | null;
  data: {
    calculatedSellPricePerGram: number;
    profitPerGram: number;
  } | null;
};

export async function getCalculatedPrice(
  prevState: PricingState,
  formData: FormData
): Promise<PricingState> {
  try {
    const data = Object.fromEntries(formData.entries());
    const validatedFields = formSchema.safeParse(data);

    if (!validatedFields.success) {
      const firstError = validatedFields.error.errors[0].message;
      return { error: firstError, data: null };
    }

    const result = await calculateGoldPrice(validatedFields.data);
    return { error: null, data: result };
  } catch (error) {
    console.error("Pricing calculation failed:", error);
    return { error: "An unexpected error occurred while calculating the price.", data: null };
  }
}

