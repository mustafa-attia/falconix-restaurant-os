"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { deleteProductAction, saveProductAction } from "@/app/actions/menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";

export function ProductManager({
  products,
  categories,
  canWrite,
  currency,
}: {
  canWrite: boolean;
  currency: string;
  categories: { id: string; name: string }[];
  products: {
    id: string;
    name: string;
    price: string;
    costPrice: string;
    isAvailable: boolean;
    isFeatured: boolean;
    category: { name: string };
  }[];
}) {
  const [pending, start] = useTransition();

  return (
    <div className="space-y-6">
      {canWrite && (
        <form
          className="grid gap-3 rounded-2xl border bg-white p-4 md:grid-cols-2"
          action={(formData) =>
            start(async () => {
              const result = await saveProductAction(formData);
              if (!result.ok) toast.error(result.error);
              else toast.success("Product saved");
            })
          }
        >
          <Input name="name" placeholder="Product name" required />
          <Input name="nameAr" placeholder="Arabic name" />
          <select name="categoryId" className="h-10 rounded-lg border px-3" required>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <Input name="price" placeholder="Price" required />
          <Input name="costPrice" placeholder="Cost price" />
          <Input name="image" placeholder="Image URL" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isFeatured" value="true" /> Featured
          </label>
          <Button disabled={pending}>Create product</Button>
        </form>
      )}
      <div className="overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left">
            <tr>
              <th className="p-3">Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Cost</th>
              <th>Status</th>
              {canWrite && <th></th>}
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-t">
                <td className="p-3 font-medium">{product.name}</td>
                <td>{product.category.name}</td>
                <td>{formatCurrency(product.price, currency)}</td>
                <td>{formatCurrency(product.costPrice, currency)}</td>
                <td>{product.isAvailable ? "Available" : "Hidden"}</td>
                {canWrite && (
                  <td className="p-3">
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        start(async () => {
                          const result = await deleteProductAction(product.id);
                          if (!result.ok) toast.error(result.error);
                        })
                      }
                    >
                      Delete
                    </Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
