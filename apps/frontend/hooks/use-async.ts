import { useState, useCallback } from "react";
import { useToastStore } from "@/components/ui/toast";

/**
 * Generic hook for async operations with loading state and error handling.
 * Wraps any async function with loading/error management.
 */
export function useAsync<TArgs extends unknown[], TResult = void>(
  fn: (...args: TArgs) => Promise<TResult>,
  options?: { successMessage?: string }
) {
  const [loading, setLoading] = useState(false);
  const toast = useToastStore();

  const execute = useCallback(async (...args: TArgs): Promise<TResult | undefined> => {
    setLoading(true);
    try {
      const result = await fn(...args);
      if (options?.successMessage) toast.add(options.successMessage, "success");
      return result;
    } catch (e: unknown) {
      toast.add(e instanceof Error ? e.message : "Operation failed", "error");
      return undefined;
    } finally {
      setLoading(false);
    }
  }, [fn, options?.successMessage, toast]);

  return { execute, loading };
}
