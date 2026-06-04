import type { Metadata } from "next"
import "./globals.css"
import { LocaleHtmlUpdater } from "@/components/locale-html-updater"

export const metadata: Metadata = {
  title: "GarageFlow",
  description: "Auto Service Center Management System",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <LocaleHtmlUpdater />
        {children}
      </body>
    </html>
  )
}
