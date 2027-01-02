import type { Slug } from "@/data/projects";
import "./mark.css";

/** Each project's own logo, taken from its repository. SPECORA has no logo file, only the S tile its app draws in code. */
export default function Mark({ slug }: { slug: Slug }) {
  if (slug === "specora") return <span className="mark mark-specora" aria-hidden="true">S</span>;
  return <img className={`mark mark-${slug}`} src={`/media/brand/${slug}.${slug === "kal-kar" ? "svg" : "webp"}`} alt="" />;
}
