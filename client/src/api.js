// All server calls live here, so components never deal with fetch directly.
const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(API + path, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new Error("Can't reach the server. Is it running on port 5000?");
  }
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const getEntries = () => request("/entries");
export const createEntry = (text) =>
  request("/entries", { method: "POST", body: JSON.stringify({ text }) });
export const deleteEntry = (id) => request(`/entries/${id}`, { method: "DELETE" });
export const askJournal = (question) =>
  request("/chat", { method: "POST", body: JSON.stringify({ question }) });
