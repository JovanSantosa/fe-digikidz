"use client";

import { useState, useRef, useCallback, type DragEvent, type ChangeEvent } from "react";
import { Upload, X, FileText, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const ALLOWED_MIMES = [
  "application/pdf",
  "image/png",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
];
const ALLOWED_EXTS = [".pdf", ".png", ".pptx"];
const MAX_SIZE = 20 * 1024 * 1024; // 20MB

interface FileUploadInputProps {
  value?: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
  error?: string;
  progress?: number;
}

export function validateFile(file: File): string | null {
  const ext = "." + file.name.split(".").pop()?.toLowerCase();
  if (!ALLOWED_EXTS.includes(ext) && !ALLOWED_MIMES.includes(file.type)) {
    return "Tipe file tidak didukung. Gunakan PDF, PNG, atau PPTX.";
  }
  if (file.size > MAX_SIZE) {
    return `Ukuran file maksimal 20MB (saat ini ${(file.size / 1024 / 1024).toFixed(1)}MB).`;
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function FileUploadInput({
  value,
  onChange,
  disabled = false,
  error,
  progress,
}: FileUploadInputProps) {
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File | null) => {
      if (!file) {
        onChange(null);
        setLocalError(null);
        return;
      }
      const err = validateFile(file);
      if (err) {
        setLocalError(err);
        return;
      }
      setLocalError(null);
      onChange(file);
    },
    [onChange]
  );

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled) setDragOver(true);
  };

  const onDragLeave = () => setDragOver(false);

  const onSelectFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    handleFile(file ?? null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const displayError = localError ?? error;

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
          displayError && "border-destructive"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.png,.pptx,application/pdf,image/png,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          onChange={onSelectFile}
          disabled={disabled}
          className="sr-only"
          id="file-upload"
        />
        {!value ? (
          <label htmlFor="file-upload" className={cn("flex flex-col items-center gap-2 cursor-pointer", disabled && "cursor-not-allowed")}>
            <Upload className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium">Klik atau drop file di sini</p>
            <p className="text-xs text-muted-foreground">PDF, PNG, atau PPTX (maks 20MB)</p>
          </label>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <FileText className="h-6 w-6 text-primary shrink-0" />
              <div className="text-left min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{value.name}</p>
                <p className="text-xs text-muted-foreground">{formatFileSize(value.size)}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => handleFile(null)}
              disabled={disabled}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
      {typeof progress === "number" && progress > 0 && progress < 100 ? (
        <div className="space-y-1">
          <Progress value={progress} />
          <p className="text-xs text-muted-foreground text-right">{progress}%</p>
        </div>
      ) : null}
      {displayError ? (
        <div className="flex items-center gap-1 text-sm text-destructive">
          <AlertCircle className="h-4 w-4" />
          <span>{displayError}</span>
        </div>
      ) : null}
    </div>
  );
}
