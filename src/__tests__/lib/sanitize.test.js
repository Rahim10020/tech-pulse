/** @jest-environment node */
import {
  normalizeWebsite,
  safeImageUrl,
  sanitizeArticleHtml,
} from "@/lib/sanitize";

describe("sanitizeArticleHtml", () => {
  it("keeps what the editor produces", () => {
    const html =
      '<h2>Titre</h2><p><strong>Gras</strong> <a href="https://exemple.com">lien</a></p>' +
      '<ul><li><p>un</p></li></ul><pre><code class="language-js">a &lt; b</code></pre>' +
      '<table><tbody><tr><td colspan="2">case</td></tr></tbody></table>';
    expect(sanitizeArticleHtml(html)).toBe(html);
  });

  it("removes scripts, event handlers and unsafe links", () => {
    const result = sanitizeArticleHtml(
      '<p onclick="x()">a</p><script>x()</script><img src="https://e.com/a.png" onerror="x()">' +
        '<a href="javascript:x()">b</a><iframe src="https://e.com"></iframe>',
    );
    expect(result).toBe(
      '<p>a</p><img src="https://e.com/a.png" /><a>b</a>',
    );
  });

  it("returns an empty string when there is no text to clean", () => {
    expect(sanitizeArticleHtml(undefined)).toBe("");
    expect(sanitizeArticleHtml({})).toBe("");
  });
});

describe("normalizeWebsite", () => {
  it("adds https:// when it is missing", () => {
    expect(normalizeWebsite("exemple.com")).toBe("https://exemple.com");
    expect(normalizeWebsite("http://exemple.com")).toBe("http://exemple.com");
  });

  it("refuses anything that is not a web address", () => {
    expect(normalizeWebsite("javascript:alert(1)")).toBeNull();
    expect(normalizeWebsite("data:text/html,x")).toBeNull();
  });
});

describe("safeImageUrl", () => {
  it("accepts web addresses and files of the site only", () => {
    expect(safeImageUrl("https://e.com/a.png")).toBe("https://e.com/a.png");
    expect(safeImageUrl("/uploads/a.png")).toBe("/uploads/a.png");
    expect(safeImageUrl("//e.com/a.png")).toBeNull();
    expect(safeImageUrl("javascript:x")).toBeNull();
    expect(safeImageUrl(undefined)).toBeNull();
  });
});
