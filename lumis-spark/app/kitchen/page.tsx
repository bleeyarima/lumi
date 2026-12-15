import { StorePage, type StoreParams } from "@/components/StorePage";

export const metadata = { title: "Kitchen & Household", description: "Kitchen utensils, appliances, storage and home essentials from Lumi's Spark.", alternates: { canonical: "/kitchen" } };

export default async function Page({ searchParams }: { searchParams: Promise<StoreParams> }) {
  return <StorePage section="kitchen" title="Kitchen & Household" intro="Utensils, appliances, storage and everyday home essentials." params={await searchParams} />;
}
