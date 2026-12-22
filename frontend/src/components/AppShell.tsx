import { useState } from "react";
import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { Show, UserButton } from "@clerk/react";
import { BookOpen, Feather, Library, PenLine } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import HowItWorksModal from "@/components/studio/HowItWorksModal";
import { cn } from "@/lib/utils";

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors duration-200",
    isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground",
  );

export default function AppShell({ children }: { children: ReactNode }) {
  const [howOpen, setHowOpen] = useState(false);
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 md:px-8">
          <Link to="/" className="flex items-center gap-2" data-testid="nav-logo-link">
            <span className="grid size-7 place-items-center rounded-md border border-gold/40 bg-accent text-gold">
              <Feather className="size-4" />
            </span>
            <span className="font-heading text-lg font-semibold tracking-tight">CanvasVerse</span>
          </Link>
          <Show when="signed-in">
            <nav className="ml-4 hidden items-center gap-1 sm:flex">
              <NavLink to="/studio" className={navLink} data-testid="nav-studio-link">
                <PenLine className="size-4" /> Studio
              </NavLink>
              <NavLink to="/library" className={navLink} data-testid="nav-library-link">
                <Library className="size-4" /> Library
              </NavLink>
            </nav>
          </Show>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHowOpen(true)}
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-muted-foreground")}
              data-testid="how-it-works-open-button"
            >
              <BookOpen className="size-4" /> <span className="hidden md:inline">How analysis works</span>
            </button>
            <Show when="signed-out">
              <Link to="/sign-in" className={buttonVariants({ size: "sm" })} data-testid="nav-sign-in-button">
                Sign in
              </Link>
            </Show>
            <Show when="signed-in">
              <div data-testid="nav-user-button">
                <UserButton />
              </div>
            </Show>
          </div>
        </div>
        <Show when="signed-in">
          <nav className="flex items-center gap-1 border-t border-line/60 px-4 py-1.5 sm:hidden">
            <NavLink to="/studio" className={navLink} data-testid="nav-studio-link-mobile">
              <PenLine className="size-4" /> Studio
            </NavLink>
            <NavLink to="/library" className={navLink} data-testid="nav-library-link-mobile">
              <Library className="size-4" /> Library
            </NavLink>
          </nav>
        </Show>
      </header>
      <main>{children}</main>
      <HowItWorksModal open={howOpen} onOpenChange={setHowOpen} />
    </div>
  );
}
