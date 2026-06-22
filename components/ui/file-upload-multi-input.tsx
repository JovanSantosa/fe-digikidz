"use client";

import { useState, useRef, useCallback, type DragEvent, type ChangeEvent } from "react";
import { Upload, X, FileText, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FileTypeBadge } from "@/components/ui/file-type-badge";
import { formatFileSize } from "@/components/ui/file-upload-input";

const ALLOWED_MIMES = [
  "application/pdf",
  "image/png",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
];
const ALLOWED_EXTS = [".pdf", ".png", ".pptx", ".txt"];
const MAX_SIZE = 20 * 1024 * 1024; // 20MB
const MAX_FILES = 10;

interface FileUploadMultiInputProps {
  value: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
  error?: string;
}

function validateOne(file: File): string | null {
  const ext = "." + (file.name.split(".").pop()?.toLowerCase() ?? "");
  if (!ALLOWED_EXTS.includes(ext) && !ALLOWED_MIMES.includes(file.type)) {
    return `"${file.name}": tipe file tidak didukung. Gunakan PDF, PNG, PPTX, atau TXT.`;
  }
  if (file.size > MAX_SIZE) {
    return `"${file.name}": ukuran file maksimal 20MB.`;
  }
  return null;
}

function inferFileType(name: string, mime: string): "pdf" | "png" | "pptx" | "txt" | "other" {
  const ext = (name.split(".").pop() ?? "").toLowerCase();
  if (ext === "pdf") return "pdf";
  if (ext === "png") return "png";
  if (ext === "pptx") return "pptx";
  if (ext === "txt" || mime === "text/plain") return "txt";
  return "other";
}

export function FileUploadMultiInput({
  value,
  onChange,
  disabled = false,
  error,
}: FileUploadMultiInputProps) {
  const [dragOver, setDragOver] = useState(false);
  const [localErrors, setLocalErrors] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback(
    (incoming: FileList | File[] | null | undefined) => {
      if (!incoming) return;
      const arr = Array.from(incoming);
      if (arr.length === 0) return;

      const errs: string[] = [];
      const accepted: File[] = [];
      for (const f of arr) {
        if (value.length + accepted.length >= MAX_FILES) {
          errs.push(`Maksimal ${MAX_FILES} file sekaligus`);
          break;
        }
        const e = validateOne(f);
        if (e) errs.push(e);
        else accepted.push(f);
      }
      setLocalErrors(errs);
      if (accepted.length > 0) {
        onChange([...value, ...accepted]);
      }
    },
    [value, onChange]
  );

  const removeAt = (idx: number) => {
    const next = value.filter((_, i) => i !== idx);
    onChange(next);
    setLocalErrors([]);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled) return;
    if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled) setDragOver(true);
  };

  const onDragLeave = () => setDragOver(false);

  const onSelectFile = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFiles(e.target.files);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="space-y-2">
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={cn(
          "relative rounded-md border-2 border-dashed p-6 text-center transition-colors",
          dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25",
          disabled && "opacity-50",
          (error || localErrors.length > 0) && "border-destructive"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.png,.pptx,.txt,application/pdf,image/png,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/plain"
          multiple
          onChange={onSelectFile}
          disabled={disabled}
          className="sr-only"
          id="file-upload-multi"
        />
        <label
          htmlFor="file-upload-multi"
          className={cn("flex flex-col items-center gap-2 cursor-pointer", disabled && "cursor-not-allowed")}
        >
          <Upload className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium">
            {value.length === 0
              ? "Klik atau drop file di sini"
              : `Tambah file lagi (${value.length} sudah dipilih)`}
          </p>
          <p className="text-xs text-muted-foreground">
            PDF, PNG, PPTX, atau TXT (maks 20MB per file, maks {MAX_FILES} file)
          </p>
        </label>
      </div>

      {value.length > 0 ? (
        <ul className="space-y-1.5">
          {value.map((f, idx) => {
            const ft = inferFileType(f.name, f.type);
            return (
              <li
                key={`${f.name}-${idx}`}
                className="flex items-center gap-2 p-2 rounded-md border bg-muted/30"
              >
                {ft === "png" ? (
                  <div className="h-8 w-8 rounded bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground">
                    PNG
                  </div>
                ) : (
                  <div className="h-8 w-8 rounded bg-muted flex items-center justify-center">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{f.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(f.size)} · {ft.toUpperCase()}
                  </p>
                </div>
                <FileTypeBadge type={ft === "other" ? "pdf" : ft} />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeAt(idx)}
                  disabled={disabled}
                >
                  <X className="h-4 w-4" />
                </Button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {localErrors.length > 0 ? (
        <div className="space-y-1">
          {localErrors.map((e, i) => (
            <div key={i} className="flex items-center gap-1 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />
              <span>{e}</span>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center gap-1 text-sm text-destructive">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}
