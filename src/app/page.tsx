export default function Home() {
  return (
    <main className="grid min-h-screen place-items-center bg-navy-900 p-6 text-white">
      <div className="max-w-2xl text-center">
        <p className="mb-4 text-sm uppercase tracking-[0.3em] text-sky-300">FalconiX Restaurant OS</p>
        <h1 className="text-4xl font-bold md:text-6xl">Restaurant Operations Made Simple.</h1>
        <p className="mt-6 text-slate-300">One platform for ordering, POS, kitchen operations, and reports.</p>
        <div className="mt-8 flex justify-center gap-3">
          <a href="/login" className="rounded-xl bg-white px-5 py-3 font-semibold text-navy-900">Sign in</a>
          <a href="/register" className="rounded-xl border border-white/30 px-5 py-3 font-semibold">Create restaurant</a>
        </div>
      </div>
    </main>
  );
}
