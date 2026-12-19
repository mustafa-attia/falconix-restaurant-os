import { notFound } from "next/navigation";
import { getPublicTenant, listPublicMenu } from "@/modules/menu/service";
import { formatCurrency } from "@/lib/utils";

export default async function RestaurantMenuPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let tenant;
  try {
    tenant = await getPublicTenant(slug);
  } catch {
    notFound();
  }
  const menu = await listPublicMenu(tenant.id);

  return (
    <main dir={tenant.defaultLanguage === "AR" ? "rtl" : "ltr"} className="min-h-screen bg-slate-50">
      <header className="bg-navy-900 px-6 py-12 text-white">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm text-sky-300">Powered by FalconiX</p>
          <h1 className="mt-2 text-4xl font-bold">{tenant.name}</h1>
          {tenant.description && <p className="mt-3 text-slate-300">{tenant.description}</p>}
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-8">
        {menu.map((category) => (
          <section key={category.id} className="mb-10">
            <h2 className="mb-4 text-2xl font-bold">{tenant.defaultLanguage === "AR" && category.nameAr ? category.nameAr : category.name}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {category.products.map((product) => (
                <article key={product.id} className="overflow-hidden rounded-2xl border bg-white shadow-sm">
                  <div className="h-40 bg-slate-100">
                    {product.image && <img src={product.image} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold">{tenant.defaultLanguage === "AR" && product.nameAr ? product.nameAr : product.name}</h3>
                    {product.description && <p className="mt-1 text-sm text-slate-500">{product.description}</p>}
                    <p className="mt-3 font-bold text-sky-700">{formatCurrency(product.price.toString(), tenant.currency)}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
        {menu.length === 0 && <p className="rounded-2xl bg-white p-10 text-center text-slate-500">Menu is not available yet.</p>}
      </div>
      <footer className="border-t bg-white py-6 text-center text-sm text-slate-500">Powered by FalconiX</footer>
    </main>
  );
}
