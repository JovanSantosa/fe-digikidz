"use client";

import { FormControl, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

interface Option {
  id: number;
  name: string;
}

interface DependentSelectProps {
  parentLabel: string;
  parentValue: number | null | undefined;
  onParentChange: (v: number) => void;
  parentOptions: Option[];
  parentPlaceholder?: string;
  parentIsLoading?: boolean;

  childLabel: string;
  childValue: number | null | undefined;
  onChildChange: (v: number) => void;
  childOptions: Option[];
  childPlaceholder?: string;
  childIsLoading?: boolean;
  childDisabled?: boolean;
}

export function DependentSelect({
  parentLabel,
  parentValue,
  onParentChange,
  parentOptions,
  parentPlaceholder = "Pilih...",
  parentIsLoading = false,
  childLabel,
  childValue,
  onChildChange,
  childOptions,
  childPlaceholder = "Pilih...",
  childIsLoading = false,
  childDisabled = false,
}: DependentSelectProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FormItem>
        <FormLabel>{parentLabel}</FormLabel>
        <FormControl>
          {parentIsLoading ? (
            <Skeleton className="h-9 w-full" />
          ) : (
            <Select
              value={parentValue != null ? String(parentValue) : ""}
              onValueChange={(v) => onParentChange(Number(v))}
            >
              <SelectTrigger>
                <SelectValue placeholder={parentPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {parentOptions.map((o) => (
                  <SelectItem key={o.id} value={String(o.id)}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormControl>
        <FormMessage />
      </FormItem>
      <FormItem>
        <FormLabel>{childLabel}</FormLabel>
        <FormControl>
          {childIsLoading ? (
            <Skeleton className="h-9 w-full" />
          ) : (
            <Select
              value={childValue != null ? String(childValue) : ""}
              onValueChange={(v) => onChildChange(Number(v))}
              disabled={childDisabled || !parentValue}
            >
              <SelectTrigger>
                <SelectValue placeholder={parentValue ? childPlaceholder : "Pilih parent dulu"} />
              </SelectTrigger>
              <SelectContent>
                {childOptions.map((o) => (
                  <SelectItem key={o.id} value={String(o.id)}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormControl>
        <FormMessage />
      </FormItem>
    </div>
  );
}
