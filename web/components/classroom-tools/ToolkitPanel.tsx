import type { ComponentProps } from "react";
import styles from "./ToolkitPanel.module.css";
export function ToolkitPanel({ className = "", ...props }: ComponentProps<"section">) {
  return <section {...props} className={`${styles.panel} space-y-3 ${className}`} />;
}
