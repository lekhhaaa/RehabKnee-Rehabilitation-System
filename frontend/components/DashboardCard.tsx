interface DashboardCardProps {
  title: string;
  value: string | number;
  description?: string;
  accent?: string;
  icon?: string;
}

export default function DashboardCard({ title, value, description, accent = "#3b82f6", icon }: DashboardCardProps) {
  return (
    <div 
      className="bg-slate-900 border-b-4 border-orange-300 fade-in transition-all duration-300 hover:-translate-y-1 hover:shadow-lg" 
      style={{ 
        padding: "1.5rem",
        borderRadius: "18px",
        boxShadow: "0 12px 20px rgba(255, 170, 120, 0.12), 0 8px 15px rgba(255, 170, 120, 0.08)"
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.5rem" }}>
            {title}
          </p>
          <p style={{ fontSize: "2rem", fontWeight: 800, color: "var(--text-primary)", lineHeight: 1 }}>
            {value}
          </p>
          {description && (
            <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "0.4rem" }}>
              {description}
            </p>
          )}
        </div>
        {icon && (
          <div style={{
            width: 44, height: 44,
            background: `${accent}22`,
            border: `1px solid ${accent}44`,
            borderRadius: 12,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "1.3rem",
          }}>
            {icon}
          </div>
        )}
      </div>
      <div style={{ marginTop: "1rem", height: 3, borderRadius: 2, background: `linear-gradient(90deg, ${accent}, transparent)` }} />
    </div>
  );
}
