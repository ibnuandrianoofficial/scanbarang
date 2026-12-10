import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import { Button, Input, Label } from "@/components/ui";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  async function login(fd: FormData) {
    "use server";
    try {
      await signIn("credentials", { email: String(fd.get("email")), password: String(fd.get("password")), redirectTo: "/dashboard" });
    } catch (e) {
      if (e instanceof AuthError) redirect("/login?error=1");
      throw e;
    }
  }
  return (
    <main className="grid min-h-screen md:grid-cols-[1.1fr_1fr]">
      <section className="hidden flex-col justify-between bg-navy p-12 text-white md:flex">
        <div className="text-sm font-semibold tracking-wide">Warehouse Export Scanner</div>
        <div>
          <h1 className="max-w-md text-4xl font-semibold leading-tight">Setiap karton tercatat sebelum pintu kontainer ditutup.</h1>
          <p className="mt-4 max-w-sm text-slate-300">Scan, cegah double scan, dan pantau muatan tiap kontainer secara langsung.</p>
        </div>
        <div className="h-2 w-full bg-[repeating-linear-gradient(135deg,#f5b700_0_14px,#0b2545_14px_28px)]" />
      </section>
      <section className="flex items-center justify-center p-6">
        <form action={login} className="w-full max-w-sm space-y-4">
          <h2 className="text-2xl font-semibold text-navy">Masuk</h2>
          {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">Email atau kata sandi salah.</p>}
          <div><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" required autoComplete="email" /></div>
          <div><Label htmlFor="password">Kata sandi</Label><Input id="password" name="password" type="password" required autoComplete="current-password" /></div>
          <Button type="submit" className="w-full">Masuk</Button>
        </form>
      </section>
    </main>
  );
}
