import { readFileSync } from "node:fs";
import { join } from "node:path";
import { document, img } from "@/content/trips/bangkok-2023/meta";

// Keep the interactive edition inside the encrypted route, never in public/.
const read = (name: string) => readFileSync(join(process.cwd(), "src/components/BangkokEdition", name), "utf8");

export default function BangkokEdition({ locale }: { locale: "zh" | "en" }) {
  const urls = Object.fromEntries(document.images.map(({id, filename}) => [id, img(filename)]));
  const config = JSON.stringify({ urls, english: locale === "en", coverId: document.metadata.coverImageId }).replaceAll("<", "\\u003c");
  const source = `<!doctype html><html lang="${locale}"><meta charset="utf-8">
    <link rel="preload" as="image" fetchpriority="high" href="${urls[document.metadata.coverImageId]}">
    <style>${read("magazine.css")}</style><body>
    ${read(locale + ".html")}
    <script>const {urls,english,coverId}=${config};${read("turn.js")}</script></body></html>`;
  return (
    <main
      lang={locale === "zh" ? "zh-CN" : "en"}
      id="trip-main"
      tabIndex={-1}
      style={{
        width: "100%",
        minWidth: 0,
        flex: "1 0 auto",
        display: "flex",
        flexDirection: "column",
      }}
      aria-label={document.metadata.title[locale]}
    >
      <iframe
        title={document.metadata.title[locale]}
        sandbox="allow-scripts"
        srcDoc={source}
        style={{
          display: "block",
          width: "100%",
          border: 0,
          flex: "1 0 auto",
          minHeight: "min(535px, calc(129vw + 110px))",
        }}
      />
    </main>
  );
}
