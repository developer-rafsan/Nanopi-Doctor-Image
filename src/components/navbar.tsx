"use client";

import Link from "next/link";
import Image from "next/image";
import { Sun, Moon, MessageCircle } from "lucide-react";
import brandIcon from "@/app/icon.png";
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
        <Link href="/" aria-label="Doctor Image home" className="flex shrink-0 items-center">
          <Image src={brandIcon} alt="" width={40} height={40} className="size-10 rounded-lg object-contain" unoptimized />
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
          <a
            href="mailto:developer.rafsanx@gmail.com?subject=Doctor%20Image%20Support"
            aria-label="Email Doctor Image support"
            className="btn-primary inline-flex h-9 items-center gap-1.5 px-3 sm:px-4"
          >
            <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>Support</span>
          </a>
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
