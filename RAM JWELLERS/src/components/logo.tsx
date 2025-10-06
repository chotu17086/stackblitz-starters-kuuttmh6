import { Gem } from 'lucide-react';

export function Logo({ className }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Gem className="h-8 w-8 text-primary" />
      <div className="flex flex-col">
        <h1 className="text-2xl font-bold font-headline text-foreground leading-none">
          Ram Jewellers
        </h1>
        <p className="text-xs text-muted-foreground -mt-0.5">Digital Gold</p>
      </div>
    </div>
  );
}

