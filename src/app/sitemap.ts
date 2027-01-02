import type { MetadataRoute } from "next";
import { boards } from "@/lib/boards";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl.toString(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: new URL("/find", siteUrl).toString(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: new URL("/planner", siteUrl).toString(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: new URL("/check", siteUrl).toString(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: new URL("/link", siteUrl).toString(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: new URL("/compare", siteUrl).toString(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...boards.map((board) => ({
      url: new URL(`/boards/${board.id}`, siteUrl).toString(),
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    {
      url: new URL("/prices", siteUrl).toString(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: new URL("/updates", siteUrl).toString(),
      changeFrequency: "weekly",
      priority: 0.5,
    },
    {
      url: new URL("/privacy", siteUrl).toString(),
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ];
}
