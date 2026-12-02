import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { Slot } from 'radix-ui'

/**
 * BUTTON (DESIGN.md section 5, vantive-ui skill section 3)
 *
 * Pill shape means pressable. One `primary` per view. 44px is the smallest
 * size. Disabled is a muted fill, never opacity alone: put a line of text
 * nearby saying why.
 */
const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-full border-2 font-control font-bold whitespace-nowrap transition-[background-color,border-color,box-shadow,transform] duration-160 ease-brand outline-none select-none active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:border-muted disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none motion-reduce:active:scale-100 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'border-primary bg-primary text-primary-foreground shadow-button hover:border-primary-hover hover:bg-primary-hover hover:shadow-button-hover',
        secondary: 'border-input bg-background text-primary hover:bg-accent',
        quiet: 'border-transparent bg-transparent text-primary hover:bg-accent',
        destructive:
          'border-destructive bg-destructive text-destructive-foreground hover:brightness-90',
        chrome:
          'border-chrome-foreground bg-chrome-foreground text-chrome hover:border-chrome-muted hover:bg-chrome-muted focus-visible:ring-chrome-ring focus-visible:ring-offset-chrome',
      },
      size: {
        lg: "h-13 px-6 text-base [&_svg:not([class*='size-'])]:size-5",
        md: "h-11 px-5 text-[0.9375rem] [&_svg:not([class*='size-'])]:size-4",
        icon: "size-11 border-transparent bg-accent text-foreground shadow-none hover:border-transparent hover:bg-selected hover:shadow-none [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

/** Vantive's chevron, three times, for forward actions ("Confirm and send ›››"). */
function ForwardMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 33 12"
      className="h-3 w-[33px]"
      data-slot="forward-mark"
      fill="currentColor"
    >
      {[0, 11, 22].map((x) => (
        <path
          key={x}
          d={`M${x} 0h4.2l5.8 6-5.8 6H${x}l5.8-6z`}
          className="transition-transform duration-160 ease-brand [@media(hover:hover)]:group-hover/button:translate-x-0.5"
          style={{ transitionDelay: `${x * 4}ms` }}
        />
      ))}
    </svg>
  )
}

function Button({
  className,
  variant = 'primary',
  size = 'md',
  asChild = false,
  forward = false,
  children,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** Adds the trailing chevrons. Use on actions that move the user forward. */
    forward?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn('group/button', buttonVariants({ variant, size, className }))}
      {...props}
    >
      {forward && !asChild ? (
        <>
          {children}
          <ForwardMark />
        </>
      ) : (
        children
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
