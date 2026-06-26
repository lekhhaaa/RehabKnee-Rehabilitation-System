"use client";
import Link from "next/link";

interface SidebarItem {
  label: string;
  key: string;
  icon: string;
  href?: string;
}

interface SidebarProps {
  items: SidebarItem[];
  active: string;
  onSelect?: (key: string) => void;
  title: string;
  isCollapsed?: boolean;
}

export default function Sidebar({ items, active, onSelect, title, isCollapsed }: SidebarProps) {
  const sidebarWidth = isCollapsed ? "50px" : "220px";

  return (
    <aside style={{
      width: sidebarWidth,
      minWidth: sidebarWidth,
      background: "var(--bg-sidebar)",
      borderRight: "1px solid var(--border)",
      display: "flex",
      flexDirection: "column",
      padding: isCollapsed ? "1.25rem 0" : "1.25rem 0.75rem",
      gap: "0.25rem",
      transition: "width 0.3s ease-in-out, padding 0.3s ease-in-out",
      overflow: "hidden",
    }}>
      {!isCollapsed && (
        <>
          <p style={{
            fontSize: "0.7rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            color: "var(--text-muted)",
            padding: "0 0.5rem",
            marginBottom: "0.75rem",
            whiteSpace: "nowrap",
          }}>
            {title}
          </p>
          {items.map((item) => {
            const isActive = active === item.key;
            const className = `sidebar-link ${isActive ? "active font-semibold text-white bg-slate-800 border-l-4 border-orange-500" : "text-gray-400 hover:text-white hover:bg-slate-800"}`;
            const content = (
              <div style={{ 
                display: "flex", 
                alignItems: "center", 
                justifyContent: "flex-start",
                width: "100%",
                gap: "0.75rem",
                paddingLeft: isActive ? "0.5rem" : "0.75rem"
              }}>
                <span style={{ whiteSpace: "nowrap" }}>{item.label}</span>
              </div>
            );

            if (item.href) {
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={className}
                >
                  {content}
                </Link>
              );
            }

            return (
              <button
                key={item.key}
                onClick={() => onSelect && onSelect(item.key)}
                className={className}
              >
                {content}
              </button>
            );
          })}
        </>
      )}
    </aside>
  );
}
