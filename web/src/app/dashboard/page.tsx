import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TickerStream } from '@/components/trades/ticker-stream';
import { TradeLog } from '@/components/trades/trade-log';

export default function DashboardPage() {
  return (
    <div className="container mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Market Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <TickerStream />
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Trade Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <TradeLog />
        </CardContent>
      </Card>
    </div>
  );
}