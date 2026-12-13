import { PROBE_STATEMENT_SELECTORS, probeCodingPage } from "./site";
import { isInjectableUrl, isProblemUrl } from "./urls";

declare const chrome: any;
declare const API_BASE: string; // set at build time (build:extension --define)

export type PopupDeps = {
  queryActiveTab: () => Promise<{ id?: number; url?: string } | undefined>;
  sendMessage: (tabId: number, msg: { type: string }) => Promise<unknown>;
  executeScript: (opts: {
    target: { tabId: number; allFrames?: boolean };
    files?: string[];
    world?: "MAIN";
    func?: (...args: any[]) => unknown;
    args?: unknown[];
  }) => Promise<{ result?: unknown }[]>;
  showPopup: () => void;
  closePopup: () => void;
};

const defaultDeps = (): PopupDeps => ({
  queryActiveTab: async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0],
  sendMessage: (tabId, msg) => chrome.tabs.sendMessage(tabId, msg),
  executeScript: (opts) => chrome.scripting.executeScript(opts),
  showPopup: () => {
    document.body.hidden = false;
  },
  closePopup: () => window.close(),
});

// Clicking the toolbar icon on a coding page (known problem URL or page with a code editor / problem statement)
// injects or toggles the Nischay panel and closes the popup; non-coding and restricted pages reveal the quick-links popup.
export async function runPopup(deps: PopupDeps = defaultDeps()): Promise<"toggled" | "injected" | "popup"> {
  try {
    const tab = await deps.queryActiveTab();
    if (tab?.id !== undefined && isInjectableUrl(tab.url)) {
      try {
        await deps.sendMessage(tab.id, { type: "toggle" });
        deps.closePopup();
        return "toggled";
      } catch {
        try {
          let coding = isProblemUrl(tab.url);
          if (!coding) {
            const res = await deps.executeScript({
              target: { tabId: tab.id, allFrames: true },
              func: probeCodingPage,
              args: [[...PROBE_STATEMENT_SELECTORS]],
            });
            coding = res?.some((r) => Boolean(r?.result)) ?? false;
          }
          if (coding) {
            await deps.executeScript({ target: { tabId: tab.id }, files: ["main-world.js"], world: "MAIN" });
            await deps.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
            await deps.sendMessage(tab.id, { type: "open" }).catch(() => {});
            deps.closePopup();
            return "injected";
          }
        } catch {}
      }
    }
  } catch {}
  deps.showPopup();
  return "popup";
}

if (typeof chrome !== "undefined" && chrome?.tabs && typeof document !== "undefined") {
  document.getElementById("interview")?.setAttribute("href", `${API_BASE}/interview`); // the web app's interview page
  void runPopup();
}
