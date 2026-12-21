import { BrandLogo } from '@/components/common/BrandLogo'

export function LoadingScreen({ label = 'Loading workspace...' }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <BrandLogo size="md" />
      <div className="mt-6 h-1 w-32 overflow-hidden rounded-full bg-elevated">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-accent" />
      </div>
      <p className="mt-3 text-xs text-muted">{label}</p>
    </div>
  )
}
