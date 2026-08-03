"use client";

import Link from "next/link";
import { Image as ImageIcon, Sun, Moon } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";

const navLinks = [
  { href: "/#tools", label: "Tools" },
  { href: "/tools/batch", label: "Batch" },
  { href: "/tools/sequence", label: "Sequence" },
  { href: "/#why", label: "Why" },
];

export function Navbar() {
  const { resolvedTheme, toggle } = useTheme();

  return (
    <header className="sticky top-0 z-50 border-b border-foreground/10 bg-background">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
            <ImageIcon className="size-4" />
          </span>
          <span className="text-lg font-bold tracking-tight">
            doctor-<span className="text-gradient">image</span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Link href="/tools/convert" className="btn-primary hidden h-9 px-4 sm:inline-flex">
            Start converting
          </Link>
          <Button
            variant="secondary"
            size="icon"
            onClick={toggle}
            aria-label="Toggle theme"
            className={cn("size-9 shrink-0")}
          >
            {resolvedTheme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </Button>
        </div>
      </nav>
    </header>
  );
}
