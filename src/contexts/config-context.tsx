"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { MAX_UPLOAD_FILES, MAX_UPLOAD_SIZE } from "@/lib/constants";

export interface AppConfig {
  maxUploadFiles: number;
  maxUploadSizeMb: number;
  loading: boolean;
}

const fallback = {
  maxUploadFiles: MAX_UPLOAD_FILES,
  maxUploadSizeMb: Math.round(MAX_UPLOAD_SIZE / 1024 / 1024),
};

const ConfigContext = createContext<AppConfig>({ ...fallback, loading: true });

export function ConfigProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState(fallback);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    fetch("/api/config", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Configuration unavailable");
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setConfig({
          maxUploadFiles: Number(data.maxUploadFiles) || fallback.maxUploadFiles,
          maxUploadSizeMb: Number(data.maxUploadSizeMb) || fallback.maxUploadSizeMb,
        });
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  return (
    <ConfigContext.Provider value={{ ...config, loading }}>
      {children}
    </ConfigContext.Provider>
  );
}

export function useAppConfig() {
  return useContext(ConfigContext);
}
