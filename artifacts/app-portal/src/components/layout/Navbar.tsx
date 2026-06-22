import { Link } from "wouter";
import logoPath from "@assets/strinteg-logo.png";
import { Settings } from "lucide-react";

export function Navbar() {
  return (
    <nav className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <img src={logoPath} alt="Strinteg Logo" className="h-8" />
          <span className="font-serif font-bold text-xl tracking-wide hidden sm:inline-block">App Portal</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link 
            href="/admin" 
            className="text-sm font-medium text-muted-foreground hover:text-accent transition-colors flex items-center gap-2"
            data-testid="link-admin-panel"
          >
            <Settings className="w-4 h-4" />
            Admin
          </Link>
        </div>
      </div>
    </nav>
  );
}
