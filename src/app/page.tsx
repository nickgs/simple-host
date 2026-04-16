"use client";

import { useState, useEffect, useCallback } from "react";
import PixelWave from "./PixelWave";

interface FileEntry {
  key: string;
  size: number;
  lastModified: string;
  url: string;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isVideo(key: string) {
  return /\.(mp4|webm|mov|avi|mkv)$/i.test(key);
}

function isImage(key: string) {
  return /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(key);
}

function isModel(key: string) {
  return /\.(gltf|glb|vrm)$/i.test(key);
}

function getModelContentType(name: string) {
  if (/\.gltf$/i.test(name)) return "model/gltf+json";
  if (/\.glb$/i.test(name)) return "model/gltf-binary";
  if (/\.vrm$/i.test(name)) return "model/gltf-binary";
  return "application/octet-stream";
}

export default function Home() {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchFiles = useCallback(async () => {
    try {
      const res = await fetch("/api/files");
      const data = await res.json();
      setFiles(data.files);
    } catch {
      setError("Failed to load files");
    }
  }, []);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

  async function uploadFile(file: File) {
    if (file.size > MAX_FILE_SIZE) {
      throw new Error(`${file.name} is too large (max 50MB)`);
    }

    const contentType = file.type || (isModel(file.name) ? getModelContentType(file.name) : "application/octet-stream");

    const res = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileName: file.name, contentType, fileSize: file.size }),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Upload failed");
    }

    const { uploadUrl } = await res.json();

    await fetch(uploadUrl, {
      method: "PUT",
      body: file,
      headers: {
        "Content-Type": contentType,
        "Content-Length": file.size.toString(),
      },
    });
  }

  async function handleFiles(fileList: FileList | File[]) {
    const validFiles = Array.from(fileList).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/") || isModel(f.name)
    );

    if (validFiles.length === 0) {
      setError("Only image, video, and 3D model (.gltf, .glb, .vrm) files are supported");
      return;
    }

    setUploading(true);
    setError(null);

    try {
      await Promise.all(validFiles.map(uploadFile));
      await fetchFiles();
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }

  async function handleDelete(key: string) {
    try {
      await fetch("/api/files", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      await fetchFiles();
    } catch {
      setError("Failed to delete file");
    }
  }

  function copyUrl(url: string, key: string) {
    navigator.clipboard.writeText(url);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <>
    <main className="max-w-5xl mx-auto px-4 py-8 flex-1 w-full">
      <h1 className="text-3xl font-bold mb-2">Simple Host</h1>
      <p className="text-foreground/60 mb-8">
        Drop images, videos & 3D models (.gltf, .glb, .vrm) here to host them.
        Copy the URL to use in your projects.
      </p>

      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => document.getElementById("file-input")?.click()}
        className={`
          border-2 border-dashed rounded-xl p-12 text-center cursor-pointer
          transition-colors duration-200 mb-8
          ${
            dragOver
              ? "border-blue-500 bg-blue-500/10"
              : "border-foreground/20 hover:border-foreground/40"
          }
        `}
      >
        <input
          id="file-input"
          type="file"
          multiple
          accept="image/*,video/*,.gltf,.glb,.vrm"
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <svg
              className="animate-spin h-8 w-8 text-blue-500"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            <p className="text-foreground/60">Uploading...</p>
          </div>
        ) : (
          <div>
            <p className="text-lg font-medium mb-1">
              Drag & drop files here
            </p>
            <p className="text-sm text-foreground/50">
              or click to browse — images, videos & 3D models
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 rounded-lg px-4 py-3 mb-6">
          {error}
        </div>
      )}

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold mb-4">
            Uploaded Files ({files.length})
          </h2>
          {files.map((file) => (
            <div
              key={file.key}
              className="flex items-center gap-4 border border-foreground/10 rounded-lg p-3 group hover:border-foreground/20 transition-colors"
            >
              {/* Thumbnail */}
              <div className="w-16 h-16 rounded-md overflow-hidden bg-foreground/5 flex-shrink-0 flex items-center justify-center">
                {isImage(file.key) ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={file.url}
                    alt={file.key}
                    className="w-full h-full object-cover"
                  />
                ) : isVideo(file.key) ? (
                  <svg
                    className="w-8 h-8 text-foreground/30"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z"
                    />
                  </svg>
                ) : isModel(file.key) ? (
                  <svg
                    className="w-8 h-8 text-foreground/30"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M21 7.5 12 2.25 3 7.5m18 0v9L12 21.75 3 16.5v-9m18 0L12 12.75M3 7.5 12 12.75m0 0v9"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-8 h-8 text-foreground/30"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
                    />
                  </svg>
                )}
              </div>

              {/* File info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{file.key}</p>
                <p className="text-xs text-foreground/50">
                  {formatSize(file.size)}
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => copyUrl(file.url, file.key)}
                  className={`
                    px-3 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer
                    ${
                      copiedKey === file.key
                        ? "bg-green-500/20 text-green-600 dark:text-green-400"
                        : "bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20"
                    }
                  `}
                >
                  {copiedKey === file.key ? "Copied!" : "Copy URL"}
                </button>
                <button
                  onClick={() => handleDelete(file.key)}
                  className="px-3 py-1.5 rounded-md text-sm font-medium bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {files.length === 0 && !uploading && (
        <p className="text-center text-foreground/40 py-12">
          No files uploaded yet. Drop some files above to get started.
        </p>
      )}
    </main>
    <PixelWave />
    </>
  );
}
