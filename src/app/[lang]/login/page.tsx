import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { LoginForm } from "@/components/auth/login-form"

export default async function LoginPage({
  params,
}: {
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect(`/${lang}/dashboard`)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-garage-bg p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-garage-sidebar">
            <span className="text-xl font-bold text-white">G</span>
          </div>
          <h1 className="text-xl font-semibold text-garage-text">
            GarageFlow
          </h1>
          <p className="mt-1 text-sm text-garage-muted">
            Auto Service Center Management
          </p>
        </div>

        <div className="rounded-lg border border-garage-border bg-white p-6 shadow-sm">
          <LoginForm />
        </div>
      </div>
    </div>
  )
}
