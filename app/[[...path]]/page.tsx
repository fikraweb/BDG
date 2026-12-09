import type { Metadata } from "next";
import Portal from "@/app/portal";
import { readPublicSettings } from "@/lib/site-store";
import { isBuyerDocumentKind } from "@/lib/document-types";
import { isExtraService } from "@/lib/buyer-services";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ path?: string[] }> }): Promise<Metadata> {
  const { path = [] } = await params;
  if (path.length) return {};
  const title = "BDG | بوابة الطلبات والوثائق";
  const description = "بوابة BDG لإرسال الطلبات ومتابعتها والاطلاع على الوثائق. اطلب رمز الدخول للبدء.";
  return {
    title,
    description,
    robots: { index: true, follow: true },
    alternates: { canonical: "/" },
    openGraph: { title, description, url: "/", siteName: "BDG", locale: "ar_MA", type: "website" },
  };
}

export default async function Page({ params, searchParams }: { params: Promise<{ path?: string[] }>; searchParams: Promise<{ mode?: string | string[]; type?: string | string[] }> }) {
  const { path = [] } = await params;
  if (path.length === 1 && path[0] === "remise") redirect("/marches-publics");
  const pages: Record<string, string> = { "": "access", inscription: "register", "marches-publics": "hub", demandes: "requests" };
  const screen = path.length === 2 && path[0] === "services" && isExtraService(path[1]) ? path[1] : pages[path.join("/")];
  if (!screen) notFound();
  const { mode, type } = await searchParams;
  return <Portal initialSettings={await readPublicSettings()} initialScreen={screen} initialDocumentKind={isBuyerDocumentKind(type)?type:null} initialAccountMode={mode === "connexion" ? "signin" : "signup"} />;
}
