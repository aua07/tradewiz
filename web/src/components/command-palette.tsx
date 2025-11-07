'use client';

import * as React from 'react';
import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { Search, Settings, FileText, Home, CircleDollarSign, BarChart } from 'lucide-react';

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  // Toggle the command palette when ⌘K or Ctrl+K is pressed
  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const navigate = React.useCallback((path: string) => {
    setOpen(false);
    router.push(path);
  }, [router]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50" />
        <Dialog.Content className="fixed left-[50%] top-[50%] max-h-[85vh] w-[90vw] max-w-[450px] translate-x-[-50%] translate-y-[-50%] rounded-md bg-white p-0 shadow-lg">
          <Command className="relative flex h-full w-full flex-col overflow-hidden rounded-md bg-white">
            <div className="flex items-center border-b px-3">
              <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
              <Command.Input
                className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-gray-500"
                placeholder="Type a command or search..."
              />
            </div>
            <Command.List className="scrollbar-none max-h-[300px] overflow-y-auto overflow-x-hidden">
              <Command.Empty className="py-6 text-center text-sm text-gray-500">
                No results found.
              </Command.Empty>
              
              <Command.Group heading="Pages">
                <Command.Item
                  className="aria-selected:bg-gray-100 flex cursor-pointer items-center px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
                  onSelect={() => navigate('/')}
                >
                  <Home className="mr-2 h-4 w-4" />
                  Home
                </Command.Item>
                <Command.Item
                  className="aria-selected:bg-gray-100 flex cursor-pointer items-center px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
                  onSelect={() => navigate('/trades')}
                >
                  <CircleDollarSign className="mr-2 h-4 w-4" />
                  Trades
                </Command.Item>
                <Command.Item
                  className="aria-selected:bg-gray-100 flex cursor-pointer items-center px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
                  onSelect={() => navigate('/analysis')}
                >
                  <BarChart className="mr-2 h-4 w-4" />
                  Analysis
                </Command.Item>
                <Command.Item
                  className="aria-selected:bg-gray-100 flex cursor-pointer items-center px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
                  onSelect={() => navigate('/reports')}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Reports
                </Command.Item>
                <Command.Item
                  className="aria-selected:bg-gray-100 flex cursor-pointer items-center px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
                  onSelect={() => navigate('/settings')}
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </Command.Item>
              </Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}