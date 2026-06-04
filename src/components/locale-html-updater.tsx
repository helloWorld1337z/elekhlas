"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"

export function LocaleHtmlUpdater() {
  const pathname = usePathname()

  useEffect(() => {
    const locale = pathname?.startsWith("/en") ? "en" : "ar"
    const dir = locale === "ar" ? "rtl" : "ltr"
    document.documentElement.lang = locale
    document.documentElement.dir = dir
  }, [pathname])

  return null
}
