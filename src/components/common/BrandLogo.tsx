import { cn } from '@/lib/utils'

interface BrandLogoProps {
  compact?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function BrandLogo({
  compact = false,
  size = 'md',
  className,
}: BrandLogoProps) {
  const iconSize =
    size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-9 w-9' : 'h-8 w-8'
  const textSize =
    size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-[15px]'

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-[10px] border border-border bg-[#090909] shrink-0',
          iconSize,
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="h-[70%] w-[70%]" fill="none">
          <path
            d="M9.5 8.5V21.5C9.5 22.6046 10.3954 23.5 11.5 23.5H22.5"
            stroke="#F5F5F5"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="16.5"
            y="8.5"
            width="6"
            height="6"
            rx="1.8"
            className="fill-accent"
          />
        </svg>
      </span>
      {!compact && (
        <span
          className={cn(
            'font-semibold tracking-[0.06em] text-foreground',
            textSize,
          )}
        >
          LOCKIN
        </span>
      )}
    </span>
  )
}
