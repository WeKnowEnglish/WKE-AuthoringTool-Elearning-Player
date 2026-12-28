"use client";

import { X } from "lucide-react";
import { BrandMark } from "@/components/landing/BrandMark";
import styles from "./Auth.module.css";
import { useEffect } from "react";
import { PortalLoginPanel, type PortalKind } from "@/components/auth/PortalLoginPanel";
import type { LearningBand } from "@/lib/learning-band";

type Props = {
  open: boolean;
  learningBand: LearningBand;
  defaultPortal?: PortalKind;
  nextPath?: string;
  onClose: () => void;
};

export function PortalLoginModal({
  open,
  learningBand,
  defaultPortal = "student",
  nextPath,
  onClose,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const prevHtml = document.documentElement.style.overflow;
    const prevBody = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-labelledby="portal-login-title">
    <button type="button" className={styles.overlay} aria-label="Close" onClick={onClose}/>
    <div className={styles.modalCard}>
      <header><div className={styles.brand}><BrandMark className={styles.brandMark}/><span id="portal-login-title">WeKnow English</span></div>
      <button type="button" className={styles.close} aria-label="Close sign in" onClick={onClose}><X size={20} aria-hidden/></button></header>
      <PortalLoginPanel learningBand={learningBand} defaultPortal={defaultPortal} nextPath={nextPath} headingLevel={2}/>
    </div>
  </div>;
}
