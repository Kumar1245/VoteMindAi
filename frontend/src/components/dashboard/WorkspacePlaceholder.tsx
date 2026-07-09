import { ArrowRightIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

interface WorkspacePlaceholderProps {
  eyebrow: string;
  title: string;
  description: string;
  features: string[];
}

export function WorkspacePlaceholder({ eyebrow, title, description, features }: Readonly<WorkspacePlaceholderProps>) {
  return (
    <div className="overview-page">
      <section className="page-heading">
        <div><span className="eyebrow"><i /> {eyebrow}</span><h1>{title}</h1><p>{description}</p></div>
      </section>
      <section className="capability-grid !p-0">
        {features.map((feature, index) => (
          <article key={feature} className="!bg-[var(--surface)]">
            <span className="capability-number">0{index + 1}</span>
            <h2>{feature}</h2>
            <p>This workflow is included in the product architecture and ready for its domain API integration.</p>
            <Link href="/dashboard/settings" className="text-link mt-5">Configure workflow <ArrowRightIcon /></Link>
          </article>
        ))}
      </section>
    </div>
  );
}
