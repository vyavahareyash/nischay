import { expect, test, type Page } from "@playwright/test";
import { fakeMic, setupPage, speak } from "./helpers";

// The web pages' Access Code (ADR 0016). The test server doesn't check codes (no RATE_LIMIT), so a server that does is
// mocked: GET /api/coach says a code is required, and an empty transcribe answers 400 for "good", 401 for anything else.
async function codeServer(page: Page, coach: (code: string | undefined) => number = () => 200) {
  const sent: (string | undefined)[] = [];
  await page.route("**/api/coach", (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keySet: true, codeRequired: true } });
    const code = route.request().headers()["x-nischay-code"];
    sent.push(code);
    const status = coach(code);
    return route.fulfill({ status, json: status === 200 ? { move: "question", message: "Kaunsa project?" } : { error: "access code" } });
  });
  await page.route("**/api/transcribe", (route) =>
    route.fulfill({ status: route.request().headers()["x-nischay-code"] === "good" ? 400 : 401, json: {} }),
  );
  return sent;
}

test("web: asks for the Access Code when the server needs one, checks it, then sends it", async ({ page }) => {
  await setupPage(page);
  await fakeMic(page);
  const sent = await codeServer(page);
  await page.goto("/interview");
  const start = page.getByRole("button", { name: "Start" });
  await expect(page.getByLabel("Access Code")).toBeVisible();
  await expect(start).toBeDisabled();

  await page.getByLabel("Access Code").fill("wrong");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "That code didn't work. Check it and try again." })).toBeVisible();
  await expect(start).toBeDisabled();

  await page.getByLabel("Access Code").fill(" good ");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByLabel("Access Code")).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("nischay.accessCode"))).toBe("good");

  await page.getByLabel("Role", { exact: true }).selectOption("Backend");
  await start.click();
  await speak(page, "maine ek app banaya");
  await expect(page.getByText("Kaunsa project?")).toBeVisible();
  expect(sent).toEqual(["good"]);
});

test("web: a saved code is reused, and a 401 asks for it again", async ({ page }) => {
  await setupPage(page);
  await fakeMic(page);
  await page.addInitScript(() => localStorage.setItem("nischay.accessCode", "revoked"));
  const sent = await codeServer(page, () => 401);
  await page.goto("/interview");
  await expect(page.getByLabel("Access Code")).toBeHidden();
  await page.getByLabel("Role", { exact: true }).selectOption("Backend");
  await page.getByRole("button", { name: "Start" }).click();
  await speak(page, "maine ek app banaya");
  await expect(page.getByLabel("Access Code")).toBeVisible();
  expect(sent).toEqual(["revoked"]);
});

test("web: Change Access Code can be cancelled, keeping the old one", async ({ page }) => {
  await setupPage(page);
  await page.addInitScript(() => localStorage.setItem("nischay.accessCode", "good"));
  await codeServer(page);
  await page.goto("/coding");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Change Access Code" }).click();
  await expect(page.getByLabel("Access Code")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("Access Code")).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("nischay.accessCode"))).toBe("good");
});

test("web: coding page sends the saved code when it resumes the session", async ({ page }) => {
  await setupPage(page);
  await codeServer(page);
  let resumeCode: string | undefined;
  await page.route("**/api/session**", (route) => {
    resumeCode = route.request().headers()["x-nischay-code"];
    return route.fulfill({ json: { session: null } });
  });
  await page.goto("/coding");
  await page.getByLabel("Access Code").fill("good");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByLabel("Access Code")).toBeHidden();
  await expect.poll(() => resumeCode).toBe("good");
});

test("web: no Access Code where the server doesn't check one", async ({ page }) => {
  await setupPage(page);
  await page.goto("/interview");
  await page.getByLabel("Role", { exact: true }).selectOption("Backend");
  await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
  await expect(page.getByLabel("Access Code")).toBeHidden();
  await expect(page.getByRole("button", { name: "Change Access Code" })).toBeHidden();
});
