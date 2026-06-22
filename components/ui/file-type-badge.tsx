import { Badge } from "@/components/ui/badge";
import type { FileType } from "@/types/api";
import { FileText, Image as ImageIcon, Presentation } from "lucide-react";

interface FileTypeBadgeProps {
  type: FileType | "txt";
}

const VARIANTS: Record<FileType | "txt", { variant: "destructive" | "secondary" | "default"; label: string; Icon: typeof FileText }> = {
  pdf: { variant: "destructive", label: "PDF", Icon: FileText },
  png: { variant: "secondary", label: "PNG", Icon: ImageIcon },
  pptx: { variant: "default", label: "PPTX", Icon: Presentation },
  txt: { variant: "secondary", label: "TXT", Icon: FileText },
};

export function FileTypeBadge({ type }: FileTypeBadgeProps) {
  const config = VARIANTS[type] ?? VARIANTS.pdf;
  const { Icon } = config;
  return (
    <Badge variant={config.variant} className="gap-1">
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  );
}
