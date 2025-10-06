import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { MapPin, Phone, Mail, Globe } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-3xl">About Ram Jewellers</CardTitle>
          <CardDescription>Your trusted partner in precious metals for over 50 years.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Established in 1974, Ram Jewellers has been a beacon of trust and quality in the heart of the city. We blend traditional craftsmanship with modern innovation. Our Digital Gold platform is the next step in our journey, making gold investment accessible, secure, and easy for everyone. We believe in transparency and empowering our customers to build their wealth, one gram at a time.
          </p>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Contact Us</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-4">
              <MapPin className="h-5 w-5 mt-1 text-primary" />
              <div>
                <h3 className="font-semibold">Our Store</h3>
                <p className="text-muted-foreground">123 Gold Souk, Main Bazaar, New Delhi, 110001</p>
              </div>
            </div>
            <Separator />
            <div className="flex items-start gap-4">
              <Phone className="h-5 w-5 mt-1 text-primary" />
              <div>
                <h3 className="font-semibold">Phone Support</h3>
                <p className="text-muted-foreground">+91 98765 43210</p>
              </div>
            </div>
            <Separator />
            <div className="flex items-start gap-4">
              <Mail className="h-5 w-5 mt-1 text-primary" />
              <div>
                <h3 className="font-semibold">Email</h3>
                <p className="text-muted-foreground">support@ramjewellers.com</p>
              </div>
            </div>
             <Separator />
            <div className="flex items-start gap-4">
              <Globe className="h-5 w-5 mt-1 text-primary" />
              <div>
                <h3 className="font-semibold">Website</h3>
                <a href="#" className="text-muted-foreground hover:text-primary">www.ramjewellers.com</a>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Legal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>Ram Jewellers Digital Gold is a product of Ram Jewellers Pvt. Ltd.</p>
            <p>All digital gold is stored in secured, insured vaults by our trusted partners.</p>
            <p>Prices are benchmarked against live market rates and include applicable taxes (GST). All transactions are recorded on a secure, immutable ledger.</p>
            <p>CIN: U12345DL1974PTC001234</p>
            <a href="#" className="text-primary hover:underline">Terms of Service</a> | <a href="#" className="text-primary hover:underline">Privacy Policy</a>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

