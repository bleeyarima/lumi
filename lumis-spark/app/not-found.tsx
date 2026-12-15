import Link from "next/link";
export default function NotFound() {
  return <div className="wrap py-24 text-center"><h1 className="h1">We couldn&rsquo;t find that page</h1><Link href="/" className="btn mt-6">Go home</Link></div>;
}
