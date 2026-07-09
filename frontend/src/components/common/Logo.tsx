import Link from 'next/link';

export function Logo({ compact = false }: Readonly<{ compact?: boolean }>) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="brand-mark">V</span>
      {!compact && <span className="brand-name !ml-0">VoteMind <b>AI</b></span>}
    </Link>
  );
}
