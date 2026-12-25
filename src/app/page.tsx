"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRightLeft,
  Minimize2,
  Shrink,
  Crop,
  RotateCw,
  Info,
  Stamp,
  Layers,
  Film,
  ArrowRight,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Dropzone } from "@/components/dropzone";
import { useUploadedFiles } from "@/hooks/use-uploaded-files";
import { TOOL_DESCRIPTIONS } from "@/lib/constants";

const TOOLS = [
  { id: "convert", name: "Convert Images", icon: ArrowRightLeft, accent: "#818cf8" },
  { id: "compress", name: "Compress Images", icon: Minimize2, accent: "#34d399" },
  { id: "resize", name: "Resize Images", icon: Shrink, accent: "#fbbf24" },
  { id: "crop", name: "Crop Images", icon: Crop, accent: "#f472b6" },
  { id: "rotate", name: "Rotate & Flip", icon: RotateCw, accent: "#22d3ee" },
  { id: "metadata", name: "Image Metadata", icon: Info, accent: "#a78bfa" },
  { id: "watermark", name: "Watermark", icon: Stamp, accent: "#fb7185" },
  { id: "batch", name: "Batch Processing", icon: Layers, accent: "#4ade80" },
  { id: "sequence", name: "Image Sequence Optimizer", icon: Film, accent: "#38bdf8" },
];

const FORMAT_BADGES = [
  "PNG", "JPG", "WebP", "AVIF", "HEIC", "SVG", "BMP", "TIFF", "GIF", "ICO",
];

const FEATURES = [
  { title: "100% private", description: "Images never leave your server. No third-party APIs." },
  { title: "Open source", description: "Built with Sharp, Next.js and React. Fully self-hosted." },
  { title: "Fast & light", description: "In-memory processing with zero permanent storage." },
  { title: "Large files", description: "Configurable upload limits when self-hosted; hosted limits may be lower." },
];

export default function HomePage() {
  const router = useRouter();
  const { addFiles } = useUploadedFiles(undefined, { shared: true });

  const handleQuickUpload = (incoming: File[]) => {
    if (incoming.length > 0) {
      addFiles(incoming);
      router.push("/tools/compress");
    }
  };

  return (
    <div className="grid-bg">
      <section className="relative mx-auto max-w-6xl px-4 pb-16 pt-20 text-center sm:px-6 sm:pt-28">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="glass mx-auto mb-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            Processing happens entirely on your server
          </div>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
            Convert, compress & optimize{" "}
            <span className="text-gradient">images beautifully</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted sm:text-lg">
            A privacy-first image processing platform. Compress, resize, convert and clean
            images — powered by open-source Sharp, running on your own infrastructure.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {FORMAT_BADGES.map((badge) => (
              <span
                key={badge}
                className="rounded-full border border-foreground/10 bg-foreground/5 px-3 py-1 text-xs font-mono text-muted"
              >
                {badge}
              </span>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="mx-auto mt-10 max-w-2xl"
        >
          <Dropzone onFiles={handleQuickUpload} compact multiple />
          <p className="mt-3 text-xs text-muted">
            Drop images here, or press <kbd className="rounded bg-foreground/10 px-1.5 py-0.5 font-mono">⌘V</kbd> to paste from clipboard
          </p>
        </motion.div>
      </section>

      <section id="tools" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="mb-8">
          <h2 className="text-2xl font-bold sm:text-3xl">All tools</h2>
          <p className="mt-1 text-sm text-muted">
            Every tool runs locally on your server using Sharp
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool, index) => (
            <motion.div
              key={tool.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.04 }}
              className="h-full"
            >
              <Link
                href={`/tools/${tool.id}`}
                className="glass group flex h-full flex-col rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className="flex items-start justify-between">
                  <span
                    className="flex size-11 items-center justify-center rounded-xl"
                    style={{ background: `${tool.accent}1f`, color: tool.accent }}
                  >
                    <tool.icon className="size-5" />
                  </span>
                  <ArrowRight className="size-4 text-muted transition-transform group-hover:translate-x-1 group-hover:text-foreground" />
                </div>
                <h3 className="mt-4 font-semibold">{tool.name}</h3>
                <p className="mt-1 min-h-[2.5rem] text-sm text-muted">
                  {TOOL_DESCRIPTIONS[tool.id]}
                </p>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      <section id="why" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">
          Why self-host your image processing?
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.06 }}
              className="card p-5"
            >
              <h3 className="font-semibold">{feature.title}</h3>
              <p className="mt-1.5 text-sm text-muted">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
