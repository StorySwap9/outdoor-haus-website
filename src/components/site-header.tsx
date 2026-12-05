"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/config/site";
import { siteNavigation, type SiteNavItem } from "@/lib/navigation";

function isCurrent(pathname: string, item: SiteNavItem, active: string) {
  if (item.href === "/outdoor-kitchens") return pathname === item.href || pathname.startsWith("/outdoor-kitchens/");
  if (item.href.startsWith("/services/") || item.href === "/contact") return pathname === item.href;
  if (pathname === "/") return active === item.id;
  return false;
}

function visibleItems(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>("a, button")].filter(
    (item) => item.getClientRects().length > 0,
  );
}

export function SiteHeader({ showKitchenCollection = false, mobileAction }: { showKitchenCollection?: boolean; mobileAction?: ReactNode }) {
  const pathname = usePathname();
  const items = useMemo(() => siteNavigation(showKitchenCollection), [showKitchenCollection]);
  const desktopNav = showKitchenCollection ? "hidden lg:block" : "hidden md:block";
  const mobileNav = showKitchenCollection ? "lg:hidden" : "md:hidden";
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("top");
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (pathname !== "/") {
      return;
    }

    const elements = items
      .filter((item) => item.href.startsWith("/#"))
      .map((item) => document.getElementById(item.id))
      .filter((item): item is HTMLElement => item !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((first, second) => second.intersectionRatio - first.intersectionRatio)[0];

        if (visible?.target.id) {
          setActive(visible.target.id);
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0.1, 0.25, 0.5] },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [pathname, items]);

  useEffect(() => {
    const media = window.matchMedia(showKitchenCollection ? "(min-width: 1024px)" : "(min-width: 768px)");
    const onChange = () => {
      if (media.matches) {
        setOpen(false);
      }
    };

    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [showKitchenCollection]);

  useEffect(() => {
    document.body.classList.toggle("overflow-hidden", open);
    return () => document.body.classList.remove("overflow-hidden");
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const header = headerRef.current;
    if (!header) {
      return;
    }

    header.querySelector<HTMLElement>(`#${CSS.escape(menuId)} a`)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusable = visibleItems(header);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        return;
      }

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuId, open]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-charcoal/10 bg-sand/95 backdrop-blur-md"
    >
      <div className="mx-auto flex h-[var(--header-height)] max-w-7xl items-center justify-between px-6 md:px-10">
        <Link href="/" className="font-serif text-[1.7rem] leading-none font-medium tracking-tight text-charcoal">
          {site.name}
        </Link>

        <nav aria-label="Primary" className={desktopNav}>
          <ul className={`flex items-center ${showKitchenCollection ? "gap-3 xl:gap-5" : "gap-5 xl:gap-8"}`}>
            {items.map((item) => (
              <li key={item.id}>
                <NavLink
                  item={item}
                  pathname={pathname}
                  active={active}
                  onClick={() => setActive(item.id)}
                  className={`text-sm tracking-wide text-charcoal underline-offset-[0.45rem] transition-colors duration-300 hover:underline ${
                    isCurrent(pathname, item, active)
                      ? "underline decoration-sage decoration-2"
                      : ""
                  }`}
                />
              </li>
            ))}
          </ul>
        </nav>

        <div className={`flex items-center gap-2 ${mobileNav}`}>
          {mobileAction}
          <button
            ref={menuButtonRef}
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((value) => !value)}
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <span className="relative block h-3 w-6" aria-hidden="true">
              <span
                className={`absolute left-0 h-px w-6 bg-charcoal transition-transform duration-300 motion-reduce:transition-none ${
                  open ? "top-1.5 rotate-45" : "top-0"
                }`}
              />
              <span
                className={`absolute left-0 h-px w-6 bg-charcoal transition-transform duration-300 motion-reduce:transition-none ${
                  open ? "top-1.5 -rotate-45" : "top-3"
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      <nav
        id={menuId}
        aria-label="Mobile"
        hidden={!open}
        className={`border-t border-charcoal/10 ${mobileNav}`}
      >
        <ul className="mx-auto flex max-w-7xl flex-col px-6 py-4">
          {items.map((item) => (
            <li key={item.id}>
              <NavLink
                item={item}
                pathname={pathname}
                active={active}
                className="flex min-h-12 items-center text-lg text-charcoal"
                onClick={() => {
                  setActive(item.id);
                  setOpen(false);
                }}
              />
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

function NavLink({
  item,
  pathname,
  active,
  className,
  onClick,
}: {
  item: SiteNavItem;
  pathname: string;
  active: string;
  className: string;
  onClick: () => void;
}) {
  const current = isCurrent(pathname, item, active);
  const ariaCurrent = current ? (item.href.includes("#") ? "location" : "page") : undefined;

  if (!item.href.includes("#")) {
    return (
      <Link href={item.href} aria-current={ariaCurrent} onClick={onClick} className={className}>
        {item.label}
      </Link>
    );
  }

  return (
    <a href={item.href} aria-current={ariaCurrent} onClick={onClick} className={className}>
      {item.label}
    </a>
  );
}
