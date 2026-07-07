"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";

/**
 * Submit button for server-action <form>s that disables itself while the
 * action runs — double-clicking "Retry scoring" fired two ~50s Sonnet calls,
 * and double-clicking "Start station" created two attempts.
 */
export function PendingButton({ children, disabled, ...rest }: ButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={disabled || pending} {...rest}>
      {pending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
      {children}
    </Button>
  );
}
