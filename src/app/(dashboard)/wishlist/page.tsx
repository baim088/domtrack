import type { Metadata } from "next";
import { getWishlistSummary } from "@/features/wishlist/queries";
import { WishlistManager } from "@/features/wishlist/components/wishlist-manager";

export const metadata: Metadata = {
  title: "Wishlist",
};

interface WishlistPageProps {
  searchParams: Promise<{ new?: string }>;
}

export default async function WishlistPage({ searchParams }: WishlistPageProps) {
  const [params, summary] = await Promise.all([searchParams, getWishlistSummary()]);
  return <WishlistManager summary={summary} autoOpenNew={params.new === "1"} />;
}
