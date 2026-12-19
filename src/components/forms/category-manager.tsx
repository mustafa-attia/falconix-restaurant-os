"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { deleteCategoryAction, saveCategoryAction } from "@/app/actions/menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CategoryManager({
  categories,
  canWrite,
}: {
  canWrite: boolean;
  categories: { id: string; name: string; sortOrder: number; isActive: boolean; _count: { products: number } }[];
}) {
  const [pending, start] = useTransition();
  return (
    <div className="space-y-6">
      {canWrite && (
        <form
          className="flex flex-wrap gap-2 rounded-2xl border bg-white p-4"
          action={(formData) =>
            start(async () => {
              const result = await saveCategoryAction(formData);
              if (!result.ok) toast.error(result.error);
              else toast.success("Category saved");
            })
          }
        >
          <Input name="name" placeholder="Category name" required />
          <Input name="nameAr" placeholder="Arabic name" />
          <Input name="sortOrder" type="number" defaultValue={0} />
          <Button disabled={pending}>Add</Button>
        </form>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {categories.map((category) => (
          <div key={category.id} className="flex items-center justify-between rounded-2xl border bg-white p-4">
            <div>
              <p className="font-medium">{category.name}</p>
              <p className="text-xs text-slate-500">{category._count.products} products</p>
            </div>
            {canWrite && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  start(async () => {
                    const result = await deleteCategoryAction(category.id);
                    if (!result.ok) toast.error(result.error);
                  })
                }
              >
                Delete
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
