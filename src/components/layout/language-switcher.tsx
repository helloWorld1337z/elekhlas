"use client"

import { useParams, usePathname, useRouter } from "next/navigation"
import { Languages } from "lucide-react"
import { Button } from "@/components/ui/button"

const locales = [
  { code: "ar", label: "العربية", dir: "rtl" },
  { code: "en", label: "English", dir: "ltr" },
]

export function LanguageSwitcher() {
  const params = useParams()
  const currentLang = (params.lang as string) || "ar"
  const pathname = usePathname()
  const router = useRouter()

  const nextLocale = locales.find((l) => l.code !== currentLang)
  if (!nextLocale) return null

  const switchTo = (locale: string) => {
    const newPath = pathname.replace(`/${currentLang}`, `/${locale}`)
    router.push(newPath)
    router.refresh()
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => switchTo(nextLocale.code)}
      className="gap-1.5 text-xs"
    >
      <Languages className="h-3.5 w-3.5" />
      {nextLocale.label}
    </Button>
  )
}
