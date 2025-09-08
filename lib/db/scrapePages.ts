import { xml2json } from "xml-js";
import { createResource } from "../actions/resources";
import { ScrapedPageType, scrapePage } from "./utils/pageScraper";
import { db } from ".";
import { resources } from "./schema/resources";
import { eq } from "drizzle-orm";

const fetchSitemapToJson = async () => {
  const sitemapUrl = process.env.SITEMAP_URL;

  if (!sitemapUrl) return null;
  try {
    const response = await fetch(sitemapUrl, { cache: "no-store" });
    const xmlString = await response.text();
    const jsonString = xml2json(xmlString, { compact: true, spaces: 2 });
    return JSON.parse(jsonString);
  } catch (e) {
    console.error("Error parsing XML to JSON:", e);
    return null;
  }
};

type SitemapItemType = { loc: { _text: string }; lastmod: { _text: string } };

export const scrapPage = async (params?: { forceReplace?: boolean }) => {
  // Get the sitemap
  const sitemapJson = await fetchSitemapToJson();
  const sitemapUrls = sitemapJson?.urlset?.url as SitemapItemType[];
  if (!sitemapUrls || sitemapUrls.length === 0) return null;
  // https://medium.com/@olliedoesdev/create-a-rag-application-using-next-js-supabase-and-openais-text-embedding-3-small-model-7f290c028766

  const dePages: SitemapItemType[] = sitemapUrls?.filter(
    (sitemapItem: SitemapItemType) => {
      return (sitemapItem.loc._text as string).startsWith(
        "https://www.svs-schweisstechnik.de/de"
      );
    }
  );

  const rows: ScrapedPageType[] = [];

  console.log("Fetching...");

  for await (const sitemapItem of dePages) {
    if (!sitemapItem.loc._text) continue;

    let urlToScrape = sitemapItem.loc._text;

    if (process.env.SOURCE_DOMAIN) {
      urlToScrape = sitemapItem.loc._text.replace(
        "https://www.svs-schweisstechnik.de",
        "https://svs-teal.vercel.app" // TODO this one is needed because we test the new website
      );
    }

    console.log("Scrapping: ", urlToScrape);

    // Scrapping process
    const scrappedPage = await scrapePage(urlToScrape);

    rows.push(scrappedPage);
  }
  console.log("Done Fetching");

  return rows.map((row) => row.content).join("\n\n\n");
  // return sitemapJson;
};

// TODO when re chunk the source we need to  delete the previous resources
