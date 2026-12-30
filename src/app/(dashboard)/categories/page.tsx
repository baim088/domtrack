import type { Metadata } from "next";
import { getCategories } from "@/features/categories/queries";
import { CategoriesManager } from "@/features/categories/components/categories-manager";

export const metadata: Metadata = {
  title: "Kategori",
};

export default async function CategoriesPage() {
  const categories = await getCategories(true);
  return <CategoriesManager categories={categories} />;
}
