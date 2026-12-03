"use client";

import { Armchair, ChevronDown } from "lucide-react";
import Link from "next/link";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { accessFurnitureCategories } from "@/lib/access-furniture";

export default function AccessFurnitureMenu({ active }: { active?: string }) {
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger className="bdg-furniture-trigger">
        <Armchair size={19} aria-hidden="true"/>الأثاث<ChevronDown size={16} aria-hidden="true"/>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={8} className="bdg-furniture-menu" aria-label="فئات الأثاث">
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
