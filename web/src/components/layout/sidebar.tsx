import * as React from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  BarChart3,
  Settings,
  HelpCircle,
  Menu,
  Home,
  Search,
  FileText,
  Package,
} from 'lucide-react';

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> {
  isCollapsed?: boolean;
  setIsCollapsed?: (collapsed: boolean) => void;
}

export function Sidebar({
  className,
  isCollapsed = false,
  setIsCollapsed,
}: SidebarProps) {
  const toggleSidebar = () => {
    setIsCollapsed?.(!isCollapsed);
  };

  return (
    <div
      className={cn(
        'relative flex h-screen flex-col gap-4 border-r bg-background p-4 pt-8 transition-all duration-300',
        isCollapsed ? 'w-16' : 'w-64',
        className
      )}
    >
      <Button
        variant="ghost"
        size="icon"
        className="absolute -right-4 top-4 hidden h-8 w-8 rounded-full border bg-background md:flex"
        onClick={toggleSidebar}
      >
        <Menu className="h-4 w-4" />
      </Button>
      <div className="flex items-center justify-between">
        {!isCollapsed && <h2 className="text-lg font-semibold">TradeWiz</h2>}
      </div>
      <div className="flex flex-1 flex-col gap-4">
        <nav className="flex flex-1 flex-col gap-2">
          <Button
            variant="ghost"
            className={cn(
              'justify-start',
              isCollapsed ? 'w-full px-2' : 'w-full'
            )}
            asChild
          >
            <a href="/">
              <Home className={cn('h-4 w-4', !isCollapsed && 'mr-2')} />
              {!isCollapsed && 'Home'}
            </a>
          </Button>
          <Button
            variant="ghost"
            className={cn(
              'justify-start',
              isCollapsed ? 'w-full px-2' : 'w-full'
            )}
            asChild
          >
            <a href="/analysis">
              <BarChart3 className={cn('h-4 w-4', !isCollapsed && 'mr-2')} />
              {!isCollapsed && 'Analysis'}
            </a>
          </Button>
          <Button
            variant="ghost"
            className={cn(
              'justify-start',
              isCollapsed ? 'w-full px-2' : 'w-full'
            )}
            asChild
          >
            <a href="/search">
              <Search className={cn('h-4 w-4', !isCollapsed && 'mr-2')} />
              {!isCollapsed && 'Search'}
            </a>
          </Button>
          <Button
            variant="ghost"
            className={cn(
              'justify-start',
              isCollapsed ? 'w-full px-2' : 'w-full'
            )}
            asChild
          >
            <a href="/reports">
              <FileText className={cn('h-4 w-4', !isCollapsed && 'mr-2')} />
              {!isCollapsed && 'Reports'}
            </a>
          </Button>
          <Button
            variant="ghost"
            className={cn(
              'justify-start',
              isCollapsed ? 'w-full px-2' : 'w-full'
            )}
            asChild
          >
            <a href="/products">
              <Package className={cn('h-4 w-4', !isCollapsed && 'mr-2')} />
              {!isCollapsed && 'Products'}
            </a>
          </Button>
        </nav>
        <nav className="flex flex-col gap-2">
          <Button
            variant="ghost"
            className={cn(
              'justify-start',
              isCollapsed ? 'w-full px-2' : 'w-full'
            )}
            asChild
          >
            <a href="/settings">
              <Settings className={cn('h-4 w-4', !isCollapsed && 'mr-2')} />
              {!isCollapsed && 'Settings'}
            </a>
          </Button>
          <Button
            variant="ghost"
            className={cn(
              'justify-start',
              isCollapsed ? 'w-full px-2' : 'w-full'
            )}
            asChild
          >
            <a href="/help">
              <HelpCircle className={cn('h-4 w-4', !isCollapsed && 'mr-2')} />
              {!isCollapsed && 'Help'}
            </a>
          </Button>
        </nav>
      </div>
    </div>
  );
}