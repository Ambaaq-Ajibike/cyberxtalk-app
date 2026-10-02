"use client";

import { useTranslations, useFormatLocale } from "@/i18n/client";
import { DayPicker, type DayPickerProps } from "react-day-picker";
import { cn } from "@/lib/utils";

export function Calendar({ className, classNames, ...props }: DayPickerProps) {
  const t = useTranslations();
  const locale = useFormatLocale();
  const display = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options).format(date);
  return (
    <DayPicker
      className={cn("p-3", className)}
      classNames={{
        months: "relative flex flex-col", month: "space-y-3", month_caption: "flex h-9 items-center justify-center px-10",
        caption_label: "text-sm font-semibold text-foreground", nav: "absolute inset-x-3 top-3 flex items-center justify-between",
        button_previous: "grid size-9 place-items-center rounded-md border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40",
        button_next: "grid size-9 place-items-center rounded-md border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40",
        month_grid: "w-full border-collapse", weekdays: "flex", weekday: "w-10 py-2 text-center text-xs font-medium text-muted-foreground",
        week: "mt-1 flex w-full", day: "relative size-10 p-0 text-center text-sm", day_button: "size-10 rounded-md text-sm transition hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
        selected: "[&>button]:bg-primary [&>button]:font-semibold [&>button]:text-primary-foreground [&>button]:hover:bg-primary",
        today: "[&>button]:border [&>button]:border-primary/60 [&>button]:text-primary", outside: "text-muted-foreground opacity-35",
        disabled: "pointer-events-none text-muted-foreground opacity-25", ...classNames,
      }}
      formatters={{ formatCaption: (date) => display(date, { month: "long", year: "numeric" }), formatWeekdayName: (date) => display(date, { weekday: "short" }), formatDay: (date) => display(date, { day: "numeric" }) }}
      labels={{ labelNext: () => t("Next month"), labelPrevious: () => t("Previous month"), labelDayButton: (date) => display(date, { dateStyle: "full" }), labelGrid: (date) => display(date, { month: "long", year: "numeric" }), labelWeekday: (date) => display(date, { weekday: "long" }) }}
      {...props}
    />
  );
}
