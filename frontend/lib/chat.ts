import { isPagination, type Pagination } from "./api";

export const CHAT_MAX_BODY = 1000;

// Wiadomość widoczna dla mieszkańców: autor to etykieta ("Mieszkaniec #12", "Administrator"), nigdy e-mail.
export type ChatMessage = {
  id: number;
  author_label: string;
  author_role: string;
  mine: boolean;
  body: string;
  created_at: string;
};
export type ChatList = { items: ChatMessage[]; has_more: boolean; hidden_ids: number[] };

export type AdminChatMessage = {
  id: number;
  author_id: number;
  author_label: string;
  author_role: string;
  author_email: string;
  body: string;
  created_at: string;
  hidden: boolean;
  hidden_at: string | null;
  hidden_by: number | null;
};
export type AdminChatPage = { items: AdminChatMessage[]; pagination: Pagination };

const isId = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
const isDate = (value: unknown): value is string => typeof value === "string" && Number.isFinite(Date.parse(value));

export function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return isId(v.id) && typeof v.author_label === "string" && typeof v.author_role === "string" &&
    typeof v.mine === "boolean" && typeof v.body === "string" && isDate(v.created_at);
}

export function isChatList(value: unknown): value is ChatList {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return Array.isArray(v.items) && v.items.every(isChatMessage) && typeof v.has_more === "boolean" &&
    Array.isArray(v.hidden_ids) && v.hidden_ids.every(isId);
}

export function isChatItem(value: unknown): value is { item: ChatMessage } {
  return !!value && typeof value === "object" && isChatMessage((value as Record<string, unknown>).item);
}

export function isAdminChatPage(value: unknown): value is AdminChatPage {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return Array.isArray(v.items) && isPagination(v.pagination) && v.items.length <= v.pagination.limit &&
    v.items.every(item => {
      if (!item || typeof item !== "object") return false;
      const m = item as Record<string, unknown>;
      return isId(m.id) && isId(m.author_id) && typeof m.author_label === "string" && typeof m.author_role === "string" &&
        typeof m.author_email === "string" && typeof m.body === "string" && isDate(m.created_at) &&
        typeof m.hidden === "boolean" && (m.hidden_at === null || isDate(m.hidden_at));
    });
}

const timeFormat = new Intl.DateTimeFormat("pl-PL", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Warsaw" });
export const formatChatTime = (value: string) => timeFormat.format(new Date(value));

// Łączy wiadomości bez duplikatów, usuwa ukryte i zachowuje kolejność rosnącą po id.
export function mergeMessages(current: ChatMessage[], incoming: ChatMessage[], hiddenIds: number[] = []): ChatMessage[] {
  const hidden = new Set(hiddenIds);
  const byId = new Map<number, ChatMessage>();
  for (const message of [...current, ...incoming]) {
    if (!hidden.has(message.id)) byId.set(message.id, message);
  }
  return [...byId.values()].sort((a, b) => a.id - b.id);
}
