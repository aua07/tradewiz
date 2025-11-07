import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-col items-center gap-8">
      <div className="flex flex-col items-center gap-4">
        <h1 className="text-4xl font-bold">TradeWiz</h1>
        <p className="text-xl">Trade misinvoicing detection platform</p>
        <Button>Get Started</Button>
      </div>
    </div>
  );
}