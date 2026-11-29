export type AccessPromotion = { enabled: boolean; image: string; text: string };

export const emptyAccessPromotion: AccessPromotion = { enabled: false, image: "", text: "" };
export const promotionImageLimit = 140_000;
export const promotionTextLimit = 240;
