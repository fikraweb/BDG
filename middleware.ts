import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const url = new URL(request.url);
  if (url.hostname !== "www.by-bdg.com") return NextResponse.next();

  url.protocol = "https:";
  url.host = "by-bdg.com";
  return NextResponse.redirect(url, 308);
}
