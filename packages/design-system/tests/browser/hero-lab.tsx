import { createRoot } from "react-dom/client";
import { type Locale, samplesOf, workflow } from "../../showcase/data";
import { HeroRoute } from "../../src/cartography/hero-route";
import { ButtonLink } from "../../src/primitives/button";
import "../../src/tokens/tokens.css";
import "../../src/foundations/base.css";
import "../../src/foundations/play.css";
import "./hero-lab.css";

/** Words of Home, only long enough to stand where the real ones stand. */
const TEXT = {
  vi: { label: "Các bước", open: "Mở workflow này", marks: { decision: "Hình thoi: chỗ phải chọn", checkpoint: "Tam giác: điểm kiểm tra" }, facts: [["Thời lượng", "2 giờ 30 phút"], ["Độ dài", "6–8 bước"], ["Độ khó", "Trung cấp"], ["Chỗ phải chọn", "3 cách đi"]] },
  en: { label: "Steps", open: "Open this workflow", marks: { decision: "Diamond: you choose", checkpoint: "Triangle: you check" }, facts: [["Duration", "2 hr 30 min"], ["Length", "6–8 steps"], ["Difficulty", "Intermediate"], ["Choice", "3 ways"]] }
} as const;

function Plates({ locale }: { locale: Locale }) {
  const text = TEXT[locale];
  return samplesOf(locale).map(({ id, steps, options }) => {
    const { graph, field, title } = workflow(locale, id);
    return (
      <HeroRoute
        key={id}
        titleId={`title-${id}`}
        title={title}
        graph={graph}
        field={field}
        steps={steps}
        options={options}
        label={text.label}
        marks={text.marks}
        facts={<><dl className="lab-facts">{text.facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl><ButtonLink href="#open" iconEnd="next">{text.open}</ButtonLink></>}
      />
    );
  });
}

const query = new URLSearchParams(location.search);
const locale: Locale = query.get("lang") === "en" ? "en" : "vi";
document.documentElement.lang = locale;
document.documentElement.dataset.theme = query.get("theme") ?? "light";
createRoot(document.getElementById("root") as HTMLElement).render(<main><Plates locale={locale} /></main>);
