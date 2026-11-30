import type { Company } from "@/lib/company";

export type PdfCompany = Company & { pdfSigner?: string };
