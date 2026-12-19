import { registerAction } from "@/app/actions/auth";
import { Logo } from "@/components/brand/logo";

async function submitRegister(formData: FormData) {
  "use server";
  await registerAction(formData);
}

export default function RegisterPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
      <form action={submitRegister} className="w-full max-w-lg space-y-4 rounded-3xl bg-white p-8 shadow-xl">
        <Logo />
        <h1 className="text-2xl font-bold">Create your restaurant</h1>
        <input name="restaurantName" required placeholder="Restaurant name" className="h-12 w-full rounded-xl border px-4" />
        <input name="name" required placeholder="Owner name" className="h-12 w-full rounded-xl border px-4" />
        <input name="email" type="email" required placeholder="Email" className="h-12 w-full rounded-xl border px-4" />
        <input name="phone" placeholder="Phone" className="h-12 w-full rounded-xl border px-4" />
        <input name="password" type="password" required minLength={8} placeholder="Password (8+ characters)" className="h-12 w-full rounded-xl border px-4" />
        <select name="language" className="h-12 w-full rounded-xl border px-4">
          <option value="AR">Arabic</option>
          <option value="EN">English</option>
        </select>
        <button className="h-12 w-full rounded-xl bg-navy-900 font-semibold text-white">Create account</button>
      </form>
    </main>
  );
}
