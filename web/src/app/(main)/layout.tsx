import { Suspense } from 'react';
import { NavigationSidebar } from '@/components/navigation/navigation-sidebar';
import { CommandMenu } from '@/components/command-menu';
import Loading from './loading';

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <div className="h-full">
      <div className="hidden md:flex h-full w-64 z-30 flex-col fixed inset-y-0">
        <NavigationSidebar />
      </div>
      <main className="md:pl-64 h-full">
        <Suspense fallback={<Loading />}>
          {children}
        </Suspense>
      </main>
      <CommandMenu />
    </div>
  );
}