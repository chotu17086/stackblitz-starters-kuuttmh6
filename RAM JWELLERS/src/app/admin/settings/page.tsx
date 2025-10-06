import { PricingTool } from "@/components/admin/pricing-tool";

export default function AdminSettingsPage() {
  return (
    <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-headline mb-6">Rate Settings & Pricing</h1>
        <PricingTool />
    </div>
  );
}

