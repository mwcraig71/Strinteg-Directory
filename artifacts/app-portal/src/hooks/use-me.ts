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
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}
