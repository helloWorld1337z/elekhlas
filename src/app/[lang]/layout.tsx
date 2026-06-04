import { NextIntlClientProvider } from "next-intl"
import { getMessages, getTranslations } from "next-intl/server"
import { routing } from "@/lib/i18n/routing"

const fontAr = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans Arabic', 'Traditional Arabic', sans-serif"
const fontEn = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', sans-serif"

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ lang: locale }))
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  const messages = await getMessages()
  const t = await getTranslations({ locale: lang })

  const isRtl = lang === "ar"
  const dir = isRtl ? "rtl" : "ltr"

  return (
    <NextIntlClientProvider key={lang} locale={lang} messages={messages}>
      <div dir={dir} style={{ fontFamily: isRtl ? fontAr : fontEn, minHeight: "100vh" }}>
        {children}
      </div>
    </NextIntlClientProvider>
  )
}
