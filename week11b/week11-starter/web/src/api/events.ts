import { request } from "./http";
import type { CampusEvent, EventInput, EventQuery, Page } from "../types";

function toSearchParams(query: EventQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  }
  const str = params.toString();
  return str ? `?${str}` : "";
}

export const eventsApi = {
  list: (query: EventQuery = {}) => request<Page<CampusEvent>>(`/events${toSearchParams(query)}`),
  get: (id: number) => request<CampusEvent>(`/events/${id}`),
  create: (input: EventInput) =>
    request<CampusEvent>("/events", { method: "POST", body: JSON.stringify(input) }),
  // multipart/form-data with one field, "image", as FileInterceptor('image') expects
  uploadImage: (id: number, file: File): Promise<CampusEvent> => {
    const form = new FormData();
    form.append("image", file);
    return request<CampusEvent>(`/events/${id}/image`, { method: "POST", body: form });
  },
};
