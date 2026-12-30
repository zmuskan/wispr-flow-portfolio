import { SCENES } from "@/data/content";
import { sceneHref } from "@/lib/route";
import { ArrowDoodle } from "@/components/scrapbook/Scrapbook";

export default function SceneFooter({ next }) {
  return (
    <footer className="scene-footer">
      <a href={sceneHref(next)} data-testid="next-scene-link">
        <span className="hand">turn the page</span>
        <ArrowDoodle />
        <span className="display">{SCENES[next].label}</span>
      </a>
    </footer>
  );
}
