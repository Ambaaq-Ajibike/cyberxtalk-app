export function parsePagination(input: { page?: string; pageSize?: string }) {
  const requestedPage = Number.parseInt(input.page ?? "1", 10);
  const requestedSize = Number.parseInt(input.pageSize ?? "20", 10);
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const pageSize = [10, 20, 50].includes(requestedSize) ? requestedSize : 20;
  return { page, pageSize };
}

export function humanize(value: string) {
  return value.toLowerCase().split("_").map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`).join(" ");
}

export function formatAdminDate(value: string, locale = "en-NG") {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
