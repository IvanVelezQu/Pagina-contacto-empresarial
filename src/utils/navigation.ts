import type React from "react";

export const scrollToSection = (
  e: React.MouseEvent<HTMLAnchorElement>,
  targetId: string,
) => {
  e.preventDefault();
  const targetElement = document.getElementById(targetId);
  if (targetElement) {
    targetElement.scrollIntoView({ behavior: "smooth" });
  }
};

export const isHttpUrl = (url: string | undefined): url is string =>
  Boolean(url && /^https?:\/\//i.test(url.trim()));
