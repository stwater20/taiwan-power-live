import type { MetadataRoute } from "next";
import { origin, lessons, lessonPath } from "./lessons.mjs";
import data from "../public/data/power.json";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {url: origin + "/", lastModified: data.publishedAt},
    ...lessons.map(item => ({url: origin + lessonPath(item.slug)})),
  ];
}
