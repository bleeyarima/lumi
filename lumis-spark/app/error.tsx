"use client";
export default function Error({ reset }: { reset: () => void }) {
  return <div className="wrap py-24 text-center"><h1 className="h1">Something went wrong</h1><button onClick={reset} className="btn mt-6">Try again</button></div>;
}
