import AppHeader from "@/components/AppHeader";
import NavSidebar from "@/components/NavSidebar";
import NavBottom from "@/components/NavBottom";
import QuickAddButton from "@/components/QuickAddButton";
import SwipePageNavigator, { type SwipeRouteItem } from "@/components/SwipePageNavigator";

const APP_ROUTES: SwipeRouteItem[] = [
  { href: "/", label: "Dashboard" },
  { href: "/transaksi", label: "Transaksi" },
  { href: "/dompet", label: "Dompet" },
  { href: "/hutang", label: "Hutang" },
  { href: "/budget", label: "Budget" },
  { href: "/target", label: "Target" },
  { href: "/berulang", label: "Berulang" },
  { href: "/statistik", label: "Statistik" },
  { href: "/pengaturan", label: "Pengaturan" },
];

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <div className="flex">
        <NavSidebar />
        <div className="flex-1 min-w-0 pb-20 lg:pb-0">
          {children}
        </div>
      </div>
      <NavBottom />
      <QuickAddButton />
      <SwipePageNavigator routes={APP_ROUTES} />
    </div>
  );
}