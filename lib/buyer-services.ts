export const serviceRequests = {
  livraison: "طلب إصلاح قطاع من قطاعات الدولة",
  echantillons: "طلب إصلاح مستعجل مع ميزانية المشروع المقترح",
  caution: "طلب ميزانية المشروع المقترح",
  echanges: "المعلومات الإستخباراتية بين الدول",
} as const;

export type ServiceRequestKind = keyof typeof serviceRequests;
export function isServiceRequestKind(value: unknown): value is ServiceRequestKind {
  return typeof value === "string" && Object.hasOwn(serviceRequests, value);
}

export type ServiceRequest = {
  id: string;
  kind: ServiceRequestKind | "autres";
  subject: string;
  message: string;
  name: string;
  email: string;
  createdAt: number;
};

export const contentServices = {
  destitutions: "الإقالات الالهية",
  nominations: "التعيينات الالهية",
  decisions: "القرارات الالهية و الاصلاحات المقترحة و ميزانية المشروع المقترح",
  references: "الإصلاحات المقترحة",
  otherServices: "تعليمات الحرص الإلهي",
} as const;

export const extraServices = {
  ...serviceRequests,
  destitutions: contentServices.destitutions,
  nominations: contentServices.nominations,
  decisions: contentServices.decisions,
  references: contentServices.references,
  reglementation: "قانون الدول الإسلامية",
  autres: contentServices.otherServices,
} as const;

export type ExtraService = keyof typeof extraServices;
export function isExtraService(value: string): value is ExtraService {
  return Object.hasOwn(extraServices, value);
}
