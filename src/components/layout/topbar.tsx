"use client"

import { useTranslations } from "next-intl"
import { useParams, useRouter } from "next/navigation"
import { Menu, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { LanguageSwitcher } from "./language-switcher"
import { createClient } from "@/lib/supabase/client"

interface TopbarProps {
  user: {
    full_name: string
    role: string
  }
  onMenuClick?: () => void
}

export function Topbar({ user, onMenuClick }: TopbarProps) {
  const t = useTranslations()
  const params = useParams()
  const lang = params.lang as string
  const router = useRouter()

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push(`/${lang}/login`)
    router.refresh()
  }

  const initials = user.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  const roleLabel = t(`user.roles.${user.role}` as any)

  return (
    <header className="flex h-14 items-center justify-between border-b border-garage-border bg-white px-4">
      <div className="flex items-center gap-2">
        {onMenuClick && (
          <Button variant="ghost" size="icon" onClick={onMenuClick} className="lg:hidden">
            <Menu className="h-5 w-5" />
          </Button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <LanguageSwitcher />

        <div className="flex items-center gap-2 border-r border-garage-border pl-3">
          <div className="text-right">
            <div className="text-sm font-medium text-garage-text">{user.full_name}</div>
            <div className="text-xs text-garage-muted">{roleLabel}</div>
          </div>
          <Avatar className="h-8 w-8 border border-garage-border">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </div>

        <Button variant="ghost" size="icon" onClick={handleLogout} title={t("common.logout")}>
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  )
}
