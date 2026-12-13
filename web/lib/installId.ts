// One id per browser, so cost logs and the persisted session group by it. Blocked storage gets a throwaway id.
export function installId(): string {
  try {
    let id = localStorage.getItem("nischay.installId") || "";
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("nischay.installId", id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}
