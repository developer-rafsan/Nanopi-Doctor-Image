import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { UploadedFile } from "@/types/image";
import { extensionToFormat, getExtension, mimeToFormat } from "@/lib/file";
import { useFilesContext } from "@/contexts/files-context";
import { useAppConfig } from "@/contexts/config-context";

function detectClientFormat(file: File): UploadedFile["format"] {
  const byExt = extensionToFormat(getExtension(file.name));
  if (byExt !== "unknown") return byExt;
  const byMime = mimeToFormat(file.type);
  return byMime;
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createUploadedFile(file: File): UploadedFile {
  return {
    id: makeId(),
    name: file.name,
    size: file.size,
    type: file.type,
    format: detectClientFormat(file),
    objectUrl: URL.createObjectURL(file),
    file,
    status: "ready",
  };
}

export interface UseUploadedFilesOptions {
  /** Write uploads to the global context so another page (e.g. a tool) can pick them up. */
  shared?: boolean;
}

export function useUploadedFiles(maxFiles?: number, options?: UseUploadedFilesOptions) {
  const { files: sharedFiles, setFiles: setSharedFiles } = useFilesContext();
  const { maxUploadFiles } = useAppConfig();
  const limit = maxFiles ?? maxUploadFiles;
  const shared = options?.shared ?? false;

  const [localFiles, setLocalFiles] = useState<UploadedFile[]>(() =>
    shared ? [] : sharedFiles.slice(0, Math.max(0, limit))
  );

  const files = shared ? sharedFiles : localFiles;
  const setFiles = shared ? setSharedFiles : setLocalFiles;

  // Claim a handoff upload (e.g. from the home page dropzone) once and clear it
  // so it never leaks into other tools. Each tool keeps its own local state.
  const didClaimRef = useRef(false);
  useEffect(() => {
    if (shared || didClaimRef.current || sharedFiles.length === 0) return;
    didClaimRef.current = true;
    queueMicrotask(() => setSharedFiles([]));
  }, [shared, sharedFiles, setSharedFiles]);

  const addFiles = useCallback(
    (incoming: File[]) => {
      const remaining = limit - files.length;
      const accepted = incoming.slice(0, Math.max(0, remaining));

      const newFiles: UploadedFile[] = accepted.map((file) => createUploadedFile(file));

      setFiles((prev) => [...prev, ...newFiles]);
    },
    [files.length, limit, setFiles]
  );

  const removeFile = useCallback(
    (id: string) => {
      setFiles((prev) => {
        const target = prev.find((f) => f.id === id);
        if (target) {
          URL.revokeObjectURL(target.objectUrl);
          if (target.result?.url) URL.revokeObjectURL(target.result.url);
        }
        return prev.filter((f) => f.id !== id);
      });
    },
    [setFiles]
  );

  const clearAll = useCallback(() => {
    setFiles((prev) => {
      prev.forEach((f) => {
        URL.revokeObjectURL(f.objectUrl);
        if (f.result?.url) URL.revokeObjectURL(f.result.url);
      });
      return [];
    });
  }, [setFiles]);

  const setFileStatus = useCallback(
    (id: string, status: UploadedFile["status"], error?: string) => {
      setFiles((prev) =>
        prev.map((f) => (f.id === id ? { ...f, status, error } : f))
      );
    },
    [setFiles]
  );

  const setAllStatus = useCallback((status: UploadedFile["status"]) => {
    setFiles((prev) => prev.map((f) => ({ ...f, status, error: undefined })));
  }, [setFiles]);

  const setFileResult = useCallback((id: string, result: UploadedFile["result"]) => {
    setFiles((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        if (f.result?.url && f.result.url !== result?.url) URL.revokeObjectURL(f.result.url);
        return { ...f, result };
      })
    );
  }, [setFiles]);

  const originalFiles = useMemo(
    () => files.filter((f) => f.status !== "processing"),
    [files]
  );

  return {
    files,
    readyFiles: originalFiles,
    addFiles,
    removeFile,
    clearAll,
    setFileStatus,
    setAllStatus,
    setFileResult,
  };
}
