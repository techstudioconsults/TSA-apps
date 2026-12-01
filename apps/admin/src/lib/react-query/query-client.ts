/* eslint-disable @typescript-eslint/no-explicit-any */
// lib/react-query/queryClient.ts
import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      refetchOnWindowFocus: false,
      retry: (failureCount, error: any) => {
        // Signed out, not allowed, or not there: asking again won't change the answer
        if ([401, 403, 404].includes(error?.response?.status)) return false;
        return failureCount < 3;
      },
    },
  },
});
