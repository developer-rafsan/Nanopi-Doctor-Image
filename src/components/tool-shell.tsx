"use client";

import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export interface ToolShellProps {
  title: string;
  description: string;
  icon: ReactNode;
  children: ReactNode;
  aside?: ReactNode;
}

export function ToolShell({ title, description, icon, children, aside }: ToolShellProps) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-24 pt-6 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <Link href="/#tools" className="mb-4 inline-flex items-center gap-1.5 rounded-md text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to tools
        </Link>
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold sm:text-3xl">
            <span className="flex size-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
              {icon}
            </span>
            {title}
          </h1>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
      </motion.div>

      <div className={aside ? "grid gap-6 lg:grid-cols-[1fr_360px]" : ""}>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="min-w-0"
        >
          {children}
        </motion.div>
        {aside && (
          <motion.aside
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-4"
          >
            {aside}
          </motion.aside>
        )}
      </div>
    </div>
  );
}
