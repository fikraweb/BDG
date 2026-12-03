import quran from "quran-json/dist/quran.json";

export function GET(request: Request) {
  const chapter = new URL(request.url).searchParams.get("chapter");
  const data = chapter === null
    ? quran.map(({ id, name, total_verses }) => ({ id, name, total_verses }))
    : quran.find(surah => String(surah.id) === chapter);
  if (!data) return Response.json({ error: "السورة غير موجودة." }, { status: 404 });
  return Response.json(data, { headers: { "Cache-Control": "public, max-age=86400" } });
}
