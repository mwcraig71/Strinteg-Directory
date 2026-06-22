import { useLocation } from "wouter";
import logoPath from "@assets/strinteg-logo.png";

export default function Landing() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full text-center space-y-8">
          <div className="flex justify-center">
            <img src={logoPath} alt="Strinteg Corporation" className="h-12" />
          </div>

          <div className="space-y-3">
            <h1 className="text-4xl font-bold tracking-tight text-foreground">
              App Portal
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              The internal hub for Strinteg engineering applications.
              Access is by invitation only.
            </p>
          </div>

          <div className="border border-border rounded-lg p-6 bg-card space-y-4">
            <p className="text-sm text-muted-foreground">
              If you have received an invitation or already have an account,
              sign in below.
            </p>
            <button
              data-testid="button-sign-in"
              onClick={() => setLocation("/sign-in")}
              className="w-full py-2.5 px-6 rounded font-semibold text-sm bg-[#F7BE68] text-[#1a1820] hover:bg-[#f9cd85] transition-colors"
            >
              Sign In
            </button>
          </div>

          <p className="text-xs text-muted-foreground">
            Don't have access?{" "}
            <span className="text-foreground">
              Contact your Strinteg administrator.
            </span>
          </p>
        </div>
      </div>

      <footer className="border-t border-border py-4 text-center">
        <p className="text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} Strinteg Corporation. Internal use only.
        </p>
      </footer>
    </div>
  );
}
