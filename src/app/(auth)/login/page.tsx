import { loginAction } from "@/app/actions/auth";
import { Logo } from "@/components/brand/logo";

async function submitLogin(formData: FormData) {
  "use server";
  await loginAction(formData);
}

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
      <form action={submitLogin} className="w-full max-w-md space-y-5 rounded-3xl border border-white bg-white p-8 shadow-xl">
        <Logo />
        <div>
          <h1 className="mt-6 text-2xl font-bold">Sign in</h1>
          <p className="text-sm text-slate-500">Restaurant Operations Made Simple.</p>
        </div>
        <input name="email" type="email" required placeholder="Email" className="h-12 w-full rounded-xl border px-4" />
        <input name="password" type="password" required placeholder="Password" className="h-12 w-full rounded-xl border px-4" />
        <button className="h-12 w-full rounded-xl bg-navy-900 font-semibold text-white">Sign in</button>
        <a href="/register" className="block text-center text-sm text-sky-700">Create a restaurant account</a>
      </form>
    </main>
  );
}
