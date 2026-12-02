import { expect, type Page } from "@playwright/test";


export async function openReadyArticle(page: Page, title: string, content: string): Promise<void> {
    const created = await page.request.post("http://127.0.0.1:8787/api/articles", { data: { title, content } });
    expect(created.ok()).toBe(true);
    await page.goto("/");
    await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText(content, { useInnerText: true });
}
