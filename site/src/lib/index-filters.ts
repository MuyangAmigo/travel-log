import type { Locale, TripMeta } from "./trips";

const countries = [
  { zh: "中国", en: "China", flag: "🇨🇳" },
  { zh: "日本", en: "Japan", flag: "🇯🇵" },
  { zh: "泰国", en: "Thailand", flag: "🇹🇭" },
  { zh: "韩国", en: "South Korea", flag: "🇰🇷" },
  { zh: "马来西亚", en: "Malaysia", flag: "🇲🇾" },
  { zh: "澳大利亚", en: "Australia", flag: "🇦🇺" },
];

export function indexFilters(trips: TripMeta[], locale: Locale) {
  const entries = trips.map(({ date, location }) => {
    const region = location.zh.split("·")[0].trim();
    return {
      year: date.slice(0, 4),
      // Taizhou's location starts with the province.
      country: region === "浙江" ? "中国" : region,
    };
  });
  const present = new Set(entries.map(entry => entry.country));
  const options = countries.filter(c => present.delete(c.zh))
    .map(c => ({ value: c.zh, label: `${c.flag} ${c[locale]}` }));
  // Keep new destinations selectable until their localized label is added.
  for (const value of present) options.push({ value, label: value });
  const years = [...new Set(entries.map(entry => entry.year))].sort().reverse();
  return { entries, options, years };
}
