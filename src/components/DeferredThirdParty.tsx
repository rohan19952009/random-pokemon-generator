"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __rpg3pLoaded?: boolean;
  }
}

export default function DeferredThirdParty() {
  useEffect(() => {
    if (typeof window === "undefined" || window.__rpg3pLoaded) return;

    const loadThirdParty = () => {
      if (window.__rpg3pLoaded) return;
      window.__rpg3pLoaded = true;

      // Initialize Google Analytics 4 lazily after first interaction / idle
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer?.push(args);
      };
      window.gtag("js", new Date());
      window.gtag("config", "G-FNDZ8GXBKP");

      const gaScript = document.createElement("script");
      gaScript.src = "https://www.googletagmanager.com/gtag/js?id=G-FNDZ8GXBKP";
      gaScript.async = true;
      document.head.appendChild(gaScript);

      const adScript = document.createElement("script");
      adScript.src =
        "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6965739133010633";
      adScript.async = true;
      adScript.crossOrigin = "anonymous";
      document.head.appendChild(adScript);
    };

    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "scroll",
      "touchstart",
    ];
    const onInteract = () => {
      cleanup();
      loadThirdParty();
    };

    const timer = window.setTimeout(() => {
      cleanup();
      loadThirdParty();
    }, 12000);

    function cleanup() {
      window.clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, onInteract));
    }

    events.forEach((evt) =>
      window.addEventListener(evt, onInteract, { passive: true, once: true })
    );

    return cleanup;
  }, []);

  return null;
}
