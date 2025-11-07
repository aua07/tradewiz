import * as React from 'react';
import { Sidebar } from './sidebar';
import { CommandPalette } from '../command-palette';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [isCollapsed, setIsCollapsed] = React.useState(false);

  return (
    <div className="flex h-screen bg-background">
      <Sidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />
      <main className="flex-1 overflow-y-auto p-8">{children}</main>
      <CommandPalette />
    </div>
  );
}