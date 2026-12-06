"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { accessFurnitureCategories } from "@/lib/access-furniture";

export default function AccessFurnitureMenu({ active }: { active?: string }) {
  return (
    <DropdownMenu dir="rtl">
      <div className="bdg-access-menu-brand">
        <DropdownMenuTrigger className="bdg-furniture-trigger" aria-label="القائمة">
          <Menu size={24} aria-hidden="true"/>
        </DropdownMenuTrigger>
        <img src="/images/bdg-logo.webp" width={96} height={96} alt="BDG"/>
      </div>
      <DropdownMenuContent align="start" sideOffset={8} className="bdg-furniture-menu" aria-label="أقسام الموقع">
        {accessFurnitureCategories.map(({ slug, title }) => (
          <DropdownMenuItem asChild key={slug}>
            <Link href={`/mobilier/${slug}`} aria-current={slug === active ? "page" : undefined}>
              {title}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
