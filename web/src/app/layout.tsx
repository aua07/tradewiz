import '@/styles/globals.css';
import { Layout } from '@/components/layout/layout';
import Providers from './providers';

export const metadata = {
  title: 'TradeWiz - Trade Misinvoicing Detection',
  description: 'Advanced trade misinvoicing detection using UN COMTRADE data',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Layout>{children}</Layout>
        </Providers>
      </body>
    </html>
  );
}