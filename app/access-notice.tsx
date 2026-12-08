"use client";

import { ArrowLeft, Info } from "lucide-react";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";

export default function AccessNotice({ title, description, onContinue, onBack }: {
  title: string;
  description: string;
  onContinue: () => void;
  onBack: () => void;
}) {
  return (
    <div className="bdg-access-notice">
      <span className="bdg-notice-icon"><Info size={23} aria-hidden="true"/></span>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{description}</DialogDescription>
      <div className="bdg-notice-actions">
        <button type="button" className="primary-button" onClick={onContinue}>متابعة<ArrowLeft size={17} aria-hidden="true"/></button>
        <button type="button" className="secondary-button" onClick={onBack}>رجوع</button>
      </div>
    </div>
  );
}
