import { useQuery } from "@tanstack/react-query";
import { useUser } from "@clerk/react";

interface MeResponse {
  email: string;
  isAdmin: boolean;
}

async function fetchMe(): Promise<MeResponse> {
  const res = await fetch("/api/me");
  if (!res.ok) throw Object.assign(new Error("fetch /api/me failed"), { status: res.status });
  return res.json();
}

export function useMe() {
  const { isSignedIn, isLoaded } = useUser();

  return useQuery<MeResponse, Error & { status?: number }>({
    queryKey: ["/api/me"],
    queryFn: fetchMe,
    enabled: isLoaded && !!isSignedIn,
    // A 403 is a definitive domain denial — don't retry it. Anything else
    // (401 from a session-token race right after sign-in, 500, network blip)
    // is transient, so retry a couple of times before surfacing an error.
    retry: (failureCount, error) => error.status !== 403 && failureCount < 2,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 3000),
    staleTime: 5 * 60 * 1000,
  });
}
