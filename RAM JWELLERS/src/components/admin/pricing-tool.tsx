"use client";

import { useFormState, useFormStatus } from "react-dom";
import { getCalculatedPrice, type PricingState } from "@/app/actions/pricing";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Calculator, Loader, Terminal } from "lucide-react";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

const initialState: PricingState = {
  error: null,
  data: null,
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : <Calculator className="mr-2 h-4 w-4" />}
      Calculate Price
    </Button>
  );
}

export function PricingTool() {
  const [state, formAction] = useFormState(getCalculatedPrice, initialState);
  const { toast } = useToast();

  useEffect(() => {
    if (state.error) {
      toast({
        variant: "destructive",
        title: "Calculation Error",
        description: state.error,
      });
    }
  }, [state.error, toast]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Automated Pricing Tool</CardTitle>
        <CardDescription>
          Calculate sell price and profit based on current market conditions.
        </CardDescription>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="marketBuyPricePerGram">Market Buy Price /gm (₹)</Label>
              <Input
                id="marketBuyPricePerGram"
                name="marketBuyPricePerGram"
                type="number"
                step="0.01"
                placeholder="e.g., 7000"
                defaultValue="7000"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="desiredMarginPercentage">Desired Margin (%)</Label>
              <Input
                id="desiredMarginPercentage"
                name="desiredMarginPercentage"
                type="number"
                step="0.1"
                placeholder="e.g., 2.5"
                defaultValue="2.5"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gstPercentage">GST (%)</Label>
              <Input
                id="gstPercentage"
                name="gstPercentage"
                type="number"
                step="0.1"
                placeholder="e.g., 3"
                defaultValue="3"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="referralRewardPerGram">Referral Reward /gm (₹)</Label>
              <Input
                id="referralRewardPerGram"
                name="referralRewardPerGram"
                type="number"
                step="1"
                placeholder="e.g., 50"
                defaultValue="50"
                required
              />
            </div>
          </div>
          <div className="flex items-center justify-center">
            {state.data ? (
              <div className="w-full space-y-4">
                <Alert>
                  <Terminal className="h-4 w-4" />
                  <AlertTitle className="font-headline">Calculation Result</AlertTitle>
                  <AlertDescription className="space-y-2 mt-2">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Calculated Sell Price:</span>
                      <span className="font-bold text-lg text-primary">
                        ₹{state.data.calculatedSellPricePerGram.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                     <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Profit per Gram:</span>
                      <span className="font-bold text-lg text-green-600">
                        ₹{state.data.profitPerGram.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </AlertDescription>
                </Alert>
              </div>
            ) : (
                 <div className="w-full h-full flex flex-col items-center justify-center bg-muted/50 rounded-lg p-8 text-center">
                    <Calculator className="h-12 w-12 text-muted-foreground" />
                    <p className="mt-4 text-sm text-muted-foreground">
                        Results will be displayed here after calculation.
                    </p>
                </div>
            )}
          </div>
        </CardContent>
        <CardFooter className="border-t pt-6">
          <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  );
}

