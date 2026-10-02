"use client";
import { useTranslations } from "@/i18n/client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export type ImageEvidence = {
  readonly file: File | null;
  readonly evidenceId?: string;
  readonly url: string;
  readonly name: string;
  readonly sizeBytes: number;
};

export function ImageEvidencePicker({ value, onChange }: { value: ImageEvidence | null; onChange: (value: ImageEvidence | null) => void }) {
  const t = useTranslations();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  useEffect(() => {
    const nextUrl = value?.file ? value.url : null;
    if (objectUrlRef.current && objectUrlRef.current !== nextUrl) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = nextUrl;
  }, [value]);
  useEffect(() => () => { if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current); }, []);
  function select(file: File | undefined) {
    if (!file) return;
    if (!(["image/png", "image/jpeg", "image/webp"].includes(file.type))) {
      toast.error(t("Unsupported image"), { description: t("Choose a PNG, JPEG, or WebP image.") });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error(t("Image is too large"), { description: t("Choose an image smaller than 10 MB.") });
      return;
    }
    onChange({ file, url: URL.createObjectURL(file), name: file.name, sizeBytes: file.size });
  }
  return <div className="rounded-xl border border-dashed border-border bg-background p-4">{value ? <div className="flex flex-col gap-4 sm:flex-row sm:items-center"><Image src={value.url} alt={t("Selected supporting evidence")} width={160} height={112} unoptimized className="h-28 w-full rounded-lg object-cover sm:w-40" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{value.name}</p><p className="mt-1 text-xs text-muted-foreground">{formatBytes(value.sizeBytes)} {" "}{t("· Optional supporting image")}</p></div><Button type="button" variant="ghost" size="sm" className="text-danger" onClick={() => onChange(null)}><Trash2 className="size-4" />{t("Remove")}</Button></div> : <div className="flex flex-col items-center py-4 text-center"><ImagePlus className="size-6 text-primary" /><p className="mt-3 text-sm font-semibold">{t("Add a supporting screenshot or photo")}</p><p className="mt-1 text-xs text-muted-foreground">{t("PNG, JPEG, or WebP · maximum 10 MB")}</p><Button type="button" variant="outline" className="mt-4" onClick={() => inputRef.current?.click()}>{t("Choose image")}</Button></div>}<input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(event) => { select(event.target.files?.[0]); event.target.value = ""; }} /></div>;
}

function formatBytes(value: number) { return value >= 1024 * 1024 ? `${(value / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(value / 1024)} KB`; }
