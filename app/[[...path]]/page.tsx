import Portal from "@/app/portal";
import { readPublicSettings } from "@/lib/site-store";
import { isBuyerDocumentKind } from "@/lib/document-types";
import { isExtraService } from "@/lib/buyer-services";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: { params: Promise<{ path?: string[] }>; searchParams: Promise<{ mode?: string | string[]; type?: string | string[] }> }) {
  const { path = [] } = await params;
  if (path.length === 1 && path[0] === "remise") redirect("/marches-publics");
  const pages: Record<string, string> = { "": "access", inscription: "register", "marches-publics": "hub", demandes: "requests" };
  const screen = path.length === 2 && path[0] === "services" && isExtraService(path[1]) ? path[1] : pages[path.join("/")];
  if (!screen) notFound();
  const { mode, type } = await searchParams;
  return <Portal initialSettings={await readPublicSettings()} initialScreen={screen} initialDocumentKind={isBuyerDocumentKind(type)?type:null} initialAccountMode={mode === "connexion" ? "signin" : "signup"} />;
}
