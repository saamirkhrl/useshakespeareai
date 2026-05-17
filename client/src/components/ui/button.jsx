import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Button variant configurations using class-variance-authority
 * Defines different visual styles and sizes for buttons
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive shadow-md hover:shadow-xl",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-blue-600 via-indigo-500 to-indigo-700 text-white shadow-lg hover:from-indigo-800 hover:to-blue-900 hover:shadow-2xl transition-all duration-200",
        destructive:
          "bg-destructive text-white shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline:
          "border bg-background shadow-xs hover:bg-gray-200 hover:text-gray-900 dark:bg-input/30 dark:border-input dark:hover:bg-input/50",
        secondary: "bg-gray-800 text-white shadow-md hover:bg-gray-900",
        ghost: "hover:bg-gray-200 hover:text-gray-900 dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
        darkgradient:
          "bg-gradient-to-r from-gray-800 via-indigo-900 to-gray-700 text-white shadow-lg hover:from-indigo-900 hover:to-gray-800 hover:shadow-2xl transition-all duration-200",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

/**
 * Button component with variant support
 * @param {string} className - Additional CSS classes
 * @param {string} variant - Button variant (default, destructive, outline, etc.)
 * @param {string} size - Button size (default, sm, lg, icon)
 * @param {boolean} asChild - Whether to render as child component
 * @param {Object} props - Additional button props
 */
function Button({ className, variant, size, asChild = false, ...props }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
