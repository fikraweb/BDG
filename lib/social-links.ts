export const socialPlatforms = [
  { id: "facebook", label: "Facebook", domain: "facebook.com" },
  { id: "instagram", label: "Instagram", domain: "instagram.com" },
  { id: "tiktok", label: "TikTok", domain: "tiktok.com" },
] as const;

export type SocialLinks = Partial<Record<typeof socialPlatforms[number]["id"], string>>;
