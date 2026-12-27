import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[68vh] flex flex-col items-center justify-center text-center px-6 py-24 space-y-5 bg-[#f5f5f7]">
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#86868b]">404</p>
      <h1 className="font-display text-[36px] sm:text-[52px] leading-[1.06] font-semibold tracking-[-0.035em] text-[#1d1d1f] max-w-xl">
        The page you&apos;re looking for can&apos;t be found.
      </h1>
      <p className="text-[15px] text-[#6e6e73] max-w-md">
        Return to the CloudWise Advisor to model your workload or inspect a saved scenario.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link href="/" className="btn-primary">
          Back to Advisor
        </Link>
        <Link href="/compare" className="btn-secondary">
          Compare Scenarios
        </Link>
      </div>
    </div>
  );
}
