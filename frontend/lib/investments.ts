import { isPagination, type Pagination } from "./api";

export type InvestmentStatus = "PLANNING" | "IN_PROGRESS" | "COMPLETED" | "ON_HOLD";
export type StatusFilter = InvestmentStatus | "ALL";

export const investmentStatuses: Record<InvestmentStatus, string> = {
  PLANNING: "Planowana",
  IN_PROGRESS: "W realizacji",
  COMPLETED: "Zakończona",
  ON_HOLD: "Wstrzymana",
};
export const investmentBadges: Record<InvestmentStatus, string> = {
  PLANNING: "text-bg-secondary",
  IN_PROGRESS: "text-bg-primary",
  COMPLETED: "text-bg-success",
  ON_HOLD: "text-bg-warning",
};

export type InvestmentSummary = {
  id: number;
  title: string;
  status: InvestmentStatus;
  progress: number;
  start_date: string | null;
  end_date: string | null;
  is_published: boolean;
};
export type InvestmentDetails = Omit<InvestmentSummary, "is_published"> & {
  description: string;
  budget: number | null;
  contractor: string | null;
  gallery_urls: string[];
  created_at: string;
  updated_at: string;
};
export type AdminInvestmentDetails = InvestmentDetails & { is_published: boolean };
export type InvestmentPage = { items: InvestmentSummary[]; pagination: Pagination };

export const parseStatusFilter = (value: string | undefined): StatusFilter | null =>
  value === undefined || value === "" ? "ALL" : value in investmentStatuses ? (value as InvestmentStatus) : null;

const isStatus = (value: unknown): value is InvestmentStatus =>
  typeof value === "string" && Object.hasOwn(investmentStatuses, value);
const isDateOrNull = (value: unknown) => value === null || (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value));

export function isInvestmentSummary(value: unknown): value is InvestmentSummary {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === "number" && Number.isSafeInteger(v.id) && v.id > 0 &&
    typeof v.title === "string" && isStatus(v.status) &&
    typeof v.progress === "number" && Number.isInteger(v.progress) && v.progress >= 0 && v.progress <= 100 &&
    isDateOrNull(v.start_date) && isDateOrNull(v.end_date) && typeof v.is_published === "boolean";
}

export function isInvestmentPage(value: unknown): value is InvestmentPage {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return Array.isArray(v.items) && v.items.every(isInvestmentSummary) && isPagination(v.pagination) &&
    v.items.length <= v.pagination.limit;
}

export function isInvestmentDetails(value: unknown): value is InvestmentDetails {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === "number" && Number.isSafeInteger(v.id) && v.id > 0 &&
    typeof v.title === "string" && typeof v.description === "string" && isStatus(v.status) &&
    typeof v.progress === "number" && Number.isInteger(v.progress) && v.progress >= 0 && v.progress <= 100 &&
    isDateOrNull(v.start_date) && isDateOrNull(v.end_date) &&
    (v.budget === null || typeof v.budget === "number") &&
    (v.contractor === null || typeof v.contractor === "string") &&
    Array.isArray(v.gallery_urls) && v.gallery_urls.every(url => typeof url === "string");
}

export function isAdminInvestmentDetails(value: unknown): value is AdminInvestmentDetails {
  return isInvestmentDetails(value) && typeof (value as Record<string, unknown>).is_published === "boolean";
}

// Daty inwestycji to dni kalendarzowe bez godziny: API zwraca północ UTC, więc obcinamy do RRRR-MM-DD.
export const dateOnly = (value: string | null): string => (value ? value.slice(0, 10) : "");

export function formatDay(value: string | null): string {
  const day = dateOnly(value);
  if (!day) return "";
  return new Intl.DateTimeFormat("pl-PL", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
}

export function formatPeriod(start: string | null, end: string | null): string {
  if (start && end) return `${formatDay(start)} – ${formatDay(end)}`;
  if (start) return `od ${formatDay(start)}`;
  if (end) return `do ${formatDay(end)}`;
  return "Termin nie został określony";
}

export const formatBudget = (value: number): string =>
  new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" }).format(value);
