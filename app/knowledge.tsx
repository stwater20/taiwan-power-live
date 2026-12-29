import { Gauge, PlugZap, MapPin, Wind, Waves } from "lucide-react";
import { lessons, lessonPath } from "./lessons.mjs";

const symbols: Record<string, typeof Gauge> = { Gauge, PlugZap, MapPin, Wind, Waves };

export function Knowledge() {
  return <section id="learn" className="panel learn" aria-labelledby="learn-title">
    <h2 id="learn-title">電力教室</h2>
    <div className="reading-list">
      {lessons.map(lesson => {
        const Icon = symbols[lesson.mark];
        return <a key={lesson.slug} href={lessonPath(lesson.slug)}>
          <Icon size={22} aria-hidden="true" />
          <h3>{lesson.title}</h3>
        </a>;
      })}
    </div>
  </section>;
}
