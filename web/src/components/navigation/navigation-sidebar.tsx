import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";

const routes = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: 'ChartPie'
  },
  {
    label: 'Analysis',
    href: '/analysis',
    icon: 'Search'
  },
  {
    label: 'Reports',
    href: '/reports',
    icon: 'FileText'
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: 'Settings'
  }
];

export function NavigationSidebar() {
  const pathname = usePathname();

  return (
    <div className="space-y-4 py-4 flex flex-col h-full bg-gray-900 text-white">
      <div className="px-3 py-2 flex-1">
        <Link href="/dashboard">
          <div className="flex items-center mb-8">
            <h1 className="text-2xl font-bold">TradeWiz</h1>
          </div>
        </Link>
        <ScrollArea className="flex-1">
          {routes.map((route) => (
            <Button
              key={route.href}
              variant={pathname === route.href ? "default" : "ghost"}
              className={cn(
                "w-full justify-start mb-1",
                pathname === route.href && "bg-white/10"
              )}
              asChild
            >
              <Link href={route.href}>
                <div className="flex items-center gap-x-2">
                  <span>{route.label}</span>
                </div>
              </Link>
            </Button>
          ))}
        </ScrollArea>
      </div>
    </div>
  );
}