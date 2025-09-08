import { scrapPage } from "@/lib/db/scrapePages";
import { loadData } from "@/lib/db/seeds";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest, res: NextResponse) {
  const data = await scrapPage();
  return new NextResponse(data, {
    headers: {
      "Content-Type": "text/plain",
      "Content-Disposition": 'attachment; filename="page-scrapped.txt"', // Suggest download filename
    },
  });
}
