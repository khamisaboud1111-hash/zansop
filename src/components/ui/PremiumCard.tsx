import { cn } from "@/utils"

interface PremiumCardProps {
  children: React.ReactNode
  className?: string
  padding?: "none" | "sm" | "md" | "lg"
  hover?: boolean
}

export function PremiumCard({
  children,
  className = "",
  padding = "md",
  hover = true,
}: PremiumCardProps) {
  const paddingMap = {
    none: "p-0",
    sm: "p-4",
    md: "p-6",
    lg: "p-8",
  }

  return (
    <div
      className={cn(
        "rounded-3xl border border-white/15 bg-white/10 backdrop-blur-glass shadow-glass transition-all duration-200",
        hover ? "hover:border-white/25 hover:shadow-glass hover:-translate-y-1" : "",
        paddingMap[padding],
        className
      )}
    >
      {children}
    </div>
  )
}

interface PremiumCardHeaderProps {
  title: string
  subtitle?: string
  className?: string
}

export function PremiumCardHeader({
  title,
  subtitle,
  className,
}: PremiumCardHeaderProps) {
  return (
    <div className={cn("mb-6 text-center", className)}>
      <h3 className="font-display font-bold text-white tracking-tight text-lg">
        {title}
      </h3>
      {subtitle && (
        <p className="mt-1 text-sm text-white/65 tracking-wide">{subtitle}</p>
      )}
    </div>
  )
}
