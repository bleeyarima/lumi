import { StorePage, type StoreParams } from "@/components/StorePage";

export const metadata = { title: "Fashion Store", description: "Women's clothing, dresses, tops, casual wear and accessories from Lumi Fashion Hub.", alternates: { canonical: "/fashion" } };

export default async function Page({ searchParams }: { searchParams: Promise<StoreParams> }) {
  return <StorePage section="fashion" title="Lumi Fashion Hub" intro="Women's clothing, dresses, tops, casual wear and accessories." params={await searchParams} />;
}
