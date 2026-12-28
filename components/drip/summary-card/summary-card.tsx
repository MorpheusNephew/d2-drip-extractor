import styles from "./summary-card.module.css";
interface SummaryCardProps {
  label: string;
  value: number | string;
  color: "blue" | "cyan" | "purple" | "gold" | "emerald" | "amber" | "rose";
  subtitle?: string;
  gradient?: boolean;
}

export function SummaryCard({
  label,
  value,
  color,
  subtitle,
  gradient = false,
}: SummaryCardProps) {
  return (
    <div className={styles.card} data-color={color}>
      <div className={styles.label}>{label}</div>
      <div className={styles.value} data-gradient={gradient}>
        {value}
      </div>
      {subtitle && <div className={styles.subtitle}>{subtitle}</div>}
    </div>
  );
}
