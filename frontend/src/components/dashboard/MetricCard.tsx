import type { ComponentType, SVGProps } from 'react';

interface MetricCardProps {
  label: string;
  value: string;
  change: string;
  positive?: boolean;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  accent?: 'green' | 'orange' | 'blue' | 'purple';
}

export function MetricCard({ label, value, change, positive = true, icon: Icon, accent = 'green' }: Readonly<MetricCardProps>) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${accent}`}><Icon /></div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small className={positive ? 'positive' : 'negative'}>{positive ? '↗' : '↘'} {change}</small>
    </article>
  );
}
