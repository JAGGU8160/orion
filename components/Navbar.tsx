"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import Link from "next/link";
import OrionMark from "./OrionMark";
import SearchBar from "./SearchBar";
import ThemeToggle from "./ThemeToggle";

const PAGE_LINKS = [
  { href: "/",         label: "Home"      },
  { href: "/timeline", label: "Timeline"  },
];

// Icons for the phone dock (24px grid, stroke follows the text colour)
const DOCK_ICON: Record<string, JSX.Element> = {
  "/": <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" />,
  "/timeline": <><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></>,
};

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  // The phone dock tucks away while reading down the page and returns on the way up
  const [dockHidden, setDockHidden] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [activePath, setActivePath] = useState("/");

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      const nearEnd = y + window.innerHeight > document.documentElement.scrollHeight - 140;
      if (y < 240 || y < last - 6 || nearEnd) setDockHidden(false);
      else if (y > last + 6) setDockHidden(true);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Detect current page path on the client — avoids usePathname hook issues
  useEffect(() => {
    setActivePath(window.location.pathname);
  }, []);

  return (
    <>
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-0 left-0 right-0 z-50 transition-[background,border,backdrop-filter] duration-300"
      style={{
        background: scrolled
          ? "rgb(var(--bg) / 0.78)"
          : "rgb(var(--bg) / 0.28)",
        backdropFilter: scrolled
          ? "blur(20px) saturate(180%)"
          : "blur(8px) saturate(140%)",
        WebkitBackdropFilter: scrolled
          ? "blur(20px) saturate(180%)"
          : "blur(8px) saturate(140%)",
        borderBottom: scrolled
          ? "1px solid rgb(var(--bg-border) / 0.7)"
          : "1px solid transparent",
      }}
    >
      {/* HUD scanline */}
      <div
        aria-hidden
        className="absolute top-0 left-0 right-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgb(var(--neon-cyan) / 0.5) 50%, transparent 100%)",
          opacity: scrolled ? 1 : 0,
          transition: "opacity 0.4s ease",
        }}
      />

      <div className="container mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex items-center h-[60px] sm:h-[68px] gap-3 lg:gap-6">

          {/* LEFT — brand */}
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 group focus:outline-none"
            aria-label="Orion home"
          >
            <div className="relative w-9 h-9 text-neon-cyan group-hover:scale-105 transition-transform duration-300">
              <OrionMark className="w-full h-full" />
            </div>
            <div className="flex flex-col items-start leading-tight">
              <span
                style={{
                  fontFamily: "'Orbitron', sans-serif",
                  fontSize: "clamp(12.5px, 3.6vw, 15px)",
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  background:
                    "linear-gradient(90deg, rgb(var(--neon-cyan)), rgb(var(--neon-violet)))",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                  lineHeight: 1.1,
                }}
              >
                PROJECT ORION
              </span>
              <span className="hidden sm:block text-[10px] font-mono uppercase tracking-[0.18em] text-ink-muted -mt-0.5">
                Explore the universe daily
              </span>
            </div>
          </Link>

          {/* CENTER — page links (desktop only) */}
          <nav
            className="hidden lg:flex flex-1 items-center justify-center"
            aria-label="Primary"
          >
            <ul className="flex items-center gap-1">
              {PAGE_LINKS.map((link) => {
                const isActive = activePath === link.href;
                const isHover = hovered === link.href;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onMouseEnter={() => setHovered(link.href)}
                      onMouseLeave={() => setHovered(null)}
                      className="relative px-3 py-2 text-[13.5px] font-medium tracking-[0.01em] transition-colors duration-200 inline-block"
                      style={{
                        color:
                          isActive || isHover
                            ? "rgb(var(--ink))"
                            : "rgb(var(--ink-muted))",
                      }}
                    >
                      <span className="relative z-10">{link.label}</span>

                      {/* hover wash */}
                      <span
                        aria-hidden
                        className="absolute inset-1 rounded-md transition-opacity duration-200 pointer-events-none"
                        style={{
                          opacity: isHover && !isActive ? 1 : 0,
                          background: "rgb(var(--ink) / 0.04)",
                        }}
                      />

                      {/* active underline */}
                      {isActive && (
                        <motion.span
                          aria-hidden
                          layoutId="nav-underline"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 32,
                          }}
                          className="absolute left-2.5 right-2.5 -bottom-0.5 h-[1.5px] rounded-full"
                          style={{
                            background:
                              "linear-gradient(90deg, rgb(var(--neon-cyan)), rgb(var(--neon-violet)))",
                            boxShadow: "0 0 8px rgb(var(--neon-cyan) / 0.5)",
                          }}
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex-1 lg:hidden" />

          {/* RIGHT — actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <SearchBar />
            <ThemeToggle />
          </div>
        </div>
      </div>
    </motion.header>

    {/* Phone and tablet: the page links live in a floating dock within thumb reach */}
    <motion.nav
      aria-label="Primary"
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: dockHidden ? 96 : 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="mobile-dock fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 lg:hidden"
    >
      <ul className="mobile-dock-bar flex w-full max-w-[250px] items-stretch justify-between rounded-2xl p-1.5">
        {PAGE_LINKS.map((link) => {
          const isActive = link.href === "/" ? activePath === "/" : activePath.startsWith(link.href);
          return (
            <li key={link.href} className="flex-1">
              <Link
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className="relative flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10.5px] font-semibold transition-colors"
                style={{ color: isActive ? "rgb(var(--neon-cyan))" : "rgb(var(--ink-muted))" }}
              >
                {isActive && (
                  <motion.span
                    aria-hidden
                    layoutId="dock-active"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-xl"
                    style={{ background: "rgb(var(--neon-cyan) / 0.12)" }}
                  />
                )}
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="relative" aria-hidden>
                  {DOCK_ICON[link.href]}
                </svg>
                <span className="relative">{link.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </motion.nav>
    </>
  );
}
