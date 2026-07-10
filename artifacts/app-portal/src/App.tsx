import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Admin from "@/pages/Admin";
import Landing from "@/pages/Landing";
import { useMe } from "@/hooks/use-me";

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#F7BE68",
    colorForeground: "#e8e5e0",
    colorMutedForeground: "#9a9390",
    colorDanger: "#e05252",
    colorBackground: "#1e1c22",
    colorInput: "#2a2830",
    colorInputForeground: "#e8e5e0",
    colorNeutral: "#3d3a45",
    fontFamily: "'Open Sans', sans-serif",
    borderRadius: "4px",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "w-[440px] max-w-full overflow-hidden rounded-lg",
    card: "!shadow-none !border-0 !bg-[#1e1c22] !rounded-none",
    footer: "!shadow-none !border-0 !bg-[#1a1820] !rounded-none",
    headerTitle: "text-[#e8e5e0] font-semibold",
    headerSubtitle: "text-[#9a9390]",
    socialButtonsBlockButtonText: "text-[#e8e5e0]",
    formFieldLabel: "text-[#b8b5b0]",
    footerActionLink: "text-[#F7BE68] hover:text-[#f9cd85]",
    footerActionText: "text-[#9a9390]",
    dividerText: "text-[#9a9390]",
    identityPreviewEditButton: "text-[#F7BE68]",
    formFieldSuccessText: "text-[#75D69C]",
    alertText: "text-[#e8e5e0]",
    logoBox: "mb-2",
    logoImage: "h-10",
    socialButtonsBlockButton: "border-[#3d3a45] bg-[#2a2830] hover:bg-[#322f3a]",
    formButtonPrimary: "bg-[#F7BE68] text-[#1a1820] hover:bg-[#f9cd85] font-semibold",
    formFieldInput: "bg-[#2a2830] border-[#3d3a45] text-[#e8e5e0]",
    footerAction: "bg-[#1a1820]",
    dividerLine: "bg-[#3d3a45]",
    alert: "bg-[#2a2830] border-[#3d3a45]",
    otpCodeFieldInput: "bg-[#2a2830] border-[#3d3a45] text-[#e8e5e0]",
    formFieldRow: "gap-3",
    main: "gap-4",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-4">
        <div className="text-center mb-6">
          <p className="text-sm text-muted-foreground border border-border rounded px-3 py-2 bg-card inline-block">
            This portal is invite-only. Contact your administrator for access.
          </p>
        </div>
        <SignIn
          routing="path"
          path={`${basePath}/sign-in`}
          signUpUrl={`${basePath}/sign-up`}
        />
      </div>
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-4">
        <div className="text-center mb-6">
          <p className="text-sm text-muted-foreground border border-border rounded px-3 py-2 bg-card inline-block">
            Registration is restricted to <span className="text-[#F7BE68]">@strinteg.com</span> email addresses.
          </p>
        </div>
        <SignUp
          routing="path"
          path={`${basePath}/sign-up`}
          signInUrl={`${basePath}/sign-in`}
        />
      </div>
    </div>
  );
}

/** Verifies the signed-in user has a @strinteg.com email via /api/me.
 *  Shows a loading state, then either the children or an access-denied screen. */
function AuthGuard({ children }: { children: React.ReactNode }) {
  const { signOut } = useClerk();
  const { data, error, isLoading, refetch, isRefetching } = useMe();

  if (isLoading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background">
        <div className="text-muted-foreground text-sm animate-pulse">Verifying access…</div>
      </div>
    );
  }

  // Only a 403 means the account's email domain was actually rejected.
  if (error?.status === 403) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 bg-background px-4 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">Access Denied</h1>
          <p className="text-muted-foreground max-w-sm">
            This portal is restricted to <span className="text-[#F7BE68] font-medium">@strinteg.com</span> email
            addresses. Your account does not have permission to access it.
          </p>
        </div>
        <button
          onClick={() => signOut({ redirectUrl: "/" })}
          className="rounded border border-border bg-card px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
        >
          Sign out
        </button>
      </div>
    );
  }

  // Any other failure (expired session token, server error, network blip) is
  // transient — offer a retry instead of a misleading domain-denial message.
  if (error || !data) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 bg-background px-4 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">Something went wrong</h1>
          <p className="text-muted-foreground max-w-sm">
            We couldn&apos;t verify your access just now. This is usually temporary — please try again.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="rounded bg-[#F7BE68] px-4 py-2 text-sm font-semibold text-[#1a1820] hover:bg-[#f9cd85] transition-colors disabled:opacity-60"
          >
            {isRefetching ? "Retrying…" : "Try again"}
          </button>
          <button
            onClick={() => signOut({ redirectUrl: "/" })}
            className="rounded border border-border bg-card px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/apps" />
      </Show>
      <Show when="signed-out">
        <Landing />
      </Show>
    </>
  );
}

function AppsRoute() {
  return (
    <>
      <Show when="signed-in">
        <AuthGuard>
          <Home />
        </AuthGuard>
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

function AdminRoute() {
  return (
    <>
      <Show when="signed-in">
        <AuthGuard>
          <Admin />
        </AuthGuard>
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Welcome back",
            subtitle: "Sign in to access Strinteg App Portal",
          },
        },
        signUp: {
          start: {
            title: "Complete your registration",
            subtitle: "You were invited to join Strinteg App Portal",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <Switch>
            <Route path="/" component={HomeRedirect} />
            <Route path="/apps" component={AppsRoute} />
            <Route path="/admin" component={AdminRoute} />
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />
            <Route component={NotFound} />
          </Switch>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
