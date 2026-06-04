import { defineRouting } from "next-intl/routing"

export const routing = defineRouting({
  locales: ["ar", "en"],
  defaultLocale: "ar",
  localePrefix: "as-needed",
  pathnames: {
    "/": "/",
    "/dashboard": {
      ar: "/dashboard",
      en: "/dashboard",
    },
    "/login": {
      ar: "/login",
      en: "/login",
    },
    "/settings": {
      ar: "/settings",
      en: "/settings",
    },
  },
})

export type Locale = (typeof routing.locales)[number]
