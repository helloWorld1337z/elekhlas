"use client"

import Link from "next/link"
import { useParams, usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import arMessages from "../../../messages/ar.json"
import enMessages from "../../../messages/en.json"
import {
  LayoutDashboard,
  Users,
  Car,
  Wrench,
  CalendarDays,
  FileText,
  ClipboardList,
  ClipboardCheck,
  Receipt,
  Package,
  Truck,
  ShoppingCart,
  TrendingDown,
  BarChart3,
  Settings,
  UserCog,
} from "lucide-react"

interface NavItem {
  key: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  roles?: string[]
}

const navItems: NavItem[] = [
  { key: "dashboard", href: "/dashboard", icon: LayoutDashboard },
  { key: "customers", href: "/customers", icon: Users },
  { key: "vehicles", href: "/vehicles", icon: Car },
  { key: "service_types", href: "/service-types", icon: Wrench },
  { key: "appointments", href: "/appointments", icon: CalendarDays },
  { key: "job_cards", href: "/job-cards", icon: FileText },
  { key: "workshop", href: "/workshop", icon: ClipboardList },
  { key: "inspection_templates", href: "/inspection-templates", icon: ClipboardCheck },
  { key: "estimates", href: "/estimates", icon: Receipt },
  { key: "invoices", href: "/invoices", icon: FileText },
  { key: "payments", href: "/payments", icon: Receipt },
  { key: "inventory", href: "/inventory", icon: Package },
  { key: "suppliers", href: "/suppliers", icon: Truck },
  { key: "purchases", href: "/purchases", icon: ShoppingCart },
  { key: "expenses", href: "/expenses", icon: TrendingDown },
  { key: "reports", href: "/reports", icon: BarChart3 },
  { key: "users", href: "/users", icon: UserCog, roles: ["admin"] },
  { key: "settings", href: "/settings", icon: Settings, roles: ["admin"] },
]

interface SidebarProps {
  userRole: string
  open?: boolean
  onClose?: () => void
}

export function Sidebar({ userRole, open, onClose }: SidebarProps) {
  const pathname = usePathname()
  const params = useParams()
  const lang = params.lang as string

  const messages = lang === "ar" ? (arMessages as any) : (enMessages as any)
  const navMsgs: Record<string, string> = messages.nav || {}
  const t = (key: string) => navMsgs[key] || key

  const visibleItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(userRole)
  )

  return (
    <>
      {/* Desktop sidebar — always visible */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-garage-sidebar">
        <div className="flex h-14 items-center gap-2 border-b border-white/10 px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-garage-accent text-sm font-bold text-white">
            G
          </div>
          <span className="text-sm font-semibold text-white">GarageFlow</span>
        </div>

        <nav className="flex-1 overflow-y-auto p-2">
          <ul className="space-y-0.5">
            {visibleItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === `/${lang}${item.href}` || pathname.startsWith(`/${lang}${item.href}/`)

              return (
                <li key={item.key}>
                  <Link
                    href={`/${lang}${item.href}`}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-garage-accent/10 text-garage-text-sidebar-active"
                        : "text-garage-text-sidebar hover:bg-garage-sidebar-hover hover:text-white"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{t(item.key)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="text-xs text-garage-muted">
            &copy; 2026 GarageFlow
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      <aside
        className={cn(
          "fixed inset-y-0 z-30 flex w-60 flex-col bg-garage-sidebar transition-transform duration-300 ease-in-out lg:hidden",
          lang === "ar" ? "right-0" : "left-0",
          open
            ? "translate-x-0"
            : lang === "ar"
              ? "translate-x-full"
              : "-translate-x-full"
        )}
      >
        <div className="flex h-14 items-center gap-2 border-b border-white/10 px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-garage-accent text-sm font-bold text-white">
            G
          </div>
          <span className="text-sm font-semibold text-white">GarageFlow</span>
        </div>

        <nav className="flex-1 overflow-y-auto p-2">
          <ul className="space-y-0.5">
            {visibleItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === `/${lang}${item.href}` || pathname.startsWith(`/${lang}${item.href}/`)

              return (
                <li key={item.key}>
                  <Link
                    href={`/${lang}${item.href}`}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-garage-accent/10 text-garage-text-sidebar-active"
                        : "text-garage-text-sidebar hover:bg-garage-sidebar-hover hover:text-white"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{t(item.key)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="text-xs text-garage-muted">
            &copy; 2026 GarageFlow
          </div>
        </div>
      </aside>
    </>
  )
}
