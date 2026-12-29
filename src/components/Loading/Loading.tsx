import { cn } from '../../lib/utils'
import { Spinner } from "../ui/spinner"

interface LoadingProps {
  className?: string
  text?: string
}

function Loading({ className, text = 'Loading…' }: LoadingProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex h-full w-full min-h-24 items-center justify-center gap-2 text-zinc-500',
        className
      )}
    >
      <Spinner />
      <span className="text-sm">{text}</span>
    </div>
  )
}

export default Loading
