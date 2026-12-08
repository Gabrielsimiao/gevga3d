import React, { useEffect, useRef, useState } from "react";

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  immediate?: boolean;
  direction?: "up" | "left" | "right" | "scale";
}

export function ScrollReveal({
  children,
  className = "",
  delayMs = 0,
  immediate = false,
  direction = "up",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (immediate) return true;
    if (typeof window === "undefined") return true;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return true;
    }
    return typeof IntersectionObserver === "undefined";
  });

  useEffect(() => {
    if (immediate || isVisible) {
      setIsVisible(true);
      return;
    }

    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    // Immediately reveal elements already within the initial viewport
    const rect = node.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.96) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold: 0.06,
        rootMargin: "0px 0px -24px 0px",
      },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [immediate, isVisible]);

  const hiddenTransform =
    direction === "left"
      ? "translate3d(-24px, 0, 0)"
      : direction === "right"
        ? "translate3d(24px, 0, 0)"
        : direction === "scale"
          ? "translate3d(0, 18px, 0) scale(0.965)"
          : "translate3d(0, 26px, 0)";

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "translate3d(0, 0, 0) scale(1)" : hiddenTransform,
        transitionProperty: "opacity, transform",
        transitionDuration: "650ms",
        transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
        transitionDelay: isVisible ? `${delayMs}ms` : "0ms",
        willChange: isVisible ? "auto" : "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}
