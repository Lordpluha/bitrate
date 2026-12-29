import { Popover as PopoverPrimitive } from '@base-ui/react/popover'
import { type ComponentProps, isValidElement } from 'react'

import { cn } from '@/lib/utils'

const Popover = PopoverPrimitive.Root

const PopoverTrigger = ({
  asChild = false,
  children,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Trigger> & { asChild?: boolean }) => {
  if (asChild) {
    if (!isValidElement<Record<string, unknown>>(children)) {
      throw new Error('PopoverTrigger with asChild requires a single React element')
    }
    return <PopoverPrimitive.Trigger {...props} render={children} />
  }

  return <PopoverPrimitive.Trigger {...props}>{children}</PopoverPrimitive.Trigger>
}

const PopoverClose = ({
  asChild = false,
  children,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Close> & { asChild?: boolean }) => {
  if (asChild) {
    if (!isValidElement<Record<string, unknown>>(children)) {
      throw new Error('PopoverClose with asChild requires a single React element')
    }
    return <PopoverPrimitive.Close {...props} render={children} />
  }

  return <PopoverPrimitive.Close {...props}>{children}</PopoverPrimitive.Close>
}

const PopoverContent = ({
  ref,
  className,
  positionerClassName,
  align = 'center',
  sideOffset = 4,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Popup> &
  Pick<ComponentProps<typeof PopoverPrimitive.Positioner>, 'sideOffset' | 'align'> & {
    positionerClassName?: string
  }) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Positioner
      align={align}
      className={positionerClassName}
      sideOffset={sideOffset}
    >
      <PopoverPrimitive.Popup
        ref={ref}
        className={cn(
          'z-50 w-72 rounded-md border border-overlay-border bg-overlay-surface p-4 text-overlay-foreground shadow-md outline-hidden origin-[--transform-origin] transition-[opacity,scale] data-starting-style:opacity-0 data-starting-style:scale-95 data-ending-style:opacity-0 data-ending-style:scale-95',
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Positioner>
  </PopoverPrimitive.Portal>
)
PopoverContent.displayName = 'PopoverContent'

export { Popover, PopoverClose, PopoverContent, PopoverTrigger }
