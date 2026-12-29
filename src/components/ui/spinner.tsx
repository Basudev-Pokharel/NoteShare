import * as React from 'react';
import { LoaderCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

export const Spinner = React.forwardRef<
  SVGSVGElement,
  React.ComponentProps<typeof LoaderCircle>
>(({ className, ...props }, ref) => {
  return (
    <LoaderCircle
      ref={ref}
      role="status"
      aria-label="Loading"
      className={cn('size-4 animate-spin', className)}
      {...props}
    />
  );
});
Spinner.displayName = 'Spinner';
