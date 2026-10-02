"use client";
import { useTranslations, useFormatLocale } from "@/i18n/client";


import { useState } from "react";

import { CalendarDays, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type DatePickerProps = { id?: string; value: string; onChange: (value: string) => void; max?: Date; placeholder?: string };

export function DatePicker({ id, value, onChange, max, placeholder = "Select a date" }: DatePickerProps) {
  const t = useTranslations();
  const formatLocale = useFormatLocale();
  const formatDate = (date: Date) => new Intl.DateTimeFormat(formatLocale, { dateStyle: "full" }).format(date);
  const [open, setOpen] = useState(false);
  const selected = parseDateOnly(value);
  return (
    <div className="flex gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button id={id} type="button" variant="outline" aria-label={selected ? t("Incident date: {date}", { date: formatDate(selected) }) : t(placeholder)} className={cn("h-12 min-w-0 flex-1 justify-start px-4 text-left font-normal", !selected && "text-muted-foreground")}>
            <CalendarDays className="size-4 text-primary" aria-hidden="true" />
            <span className="truncate">{selected ? formatDate(selected) : t(placeholder)}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            {...(selected ? { selected } : {})}
            {...(selected ? { defaultMonth: selected } : max ? { defaultMonth: max } : {})}
            {...(max ? { disabled: { after: max } } : {})}
            onSelect={(date) => { if (!date) return; onChange(toDateOnly(date)); setOpen(false); }}
          />
        </PopoverContent>
      </Popover>
      {selected ? <Button type="button" variant="ghost" size="icon" className="h-12 w-12" onClick={() => onChange("")} aria-label={t("Clear incident date")}><X className="size-4" aria-hidden="true" /></Button> : null}
    </div>
  );
}

function parseDateOnly(value: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
}

function toDateOnly(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
