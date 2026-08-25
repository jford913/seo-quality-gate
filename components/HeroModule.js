import { useEffect, useRef } from "react";
import styles from "@/styles/HeroModule.module.css";
import { syncBreadcrumbTitle } from "./syncBreadcrumbTitle.mjs";

/**
 * HeroModule
 * ----------
 * Represents a CMS "atom" — the kind of reusable template block a marketing
 * team drops onto product pages. It renders a hero image + headline block.
 *
 * variant="stable"
 *   The original implementation. A breadcrumb mirror under the hero syncs
 *   its text with the page title by copying the title's TEXT CONTENT.
 *   Safe: it never touches the actual <title> node.
 *
 * variant="refactored"
 *   A later change aimed at fixing a Cumulative Layout Shift (CLS) penalty
 *   caused by the breadcrumb mirror rendering before the hero image's
 *   final dimensions were known. The fix: defer the breadcrumb-mirror
 *   update until after the hero image has loaded and layout has settled
 *   (a legitimate CLS fix), implemented with a quick DOM call instead of
 *   updating React state.
 *
 *   The bug: the new code does
 *       heroContainer.appendChild(document.querySelector('title'))
 *   instead of copying the title's text into a new node.
 *
 *   appendChild() on a node that already exists in the document does not
 *   clone it — it MOVES it to the new location. Since document.querySelector
 *   ('title') returns the page's real <title> element living in <head>,
 *   this call physically relocates that element out of <head> and into the
 *   hero container in <body>. This is standard DOM behavior, not a
 *   simulated fault.
 */
export default function HeroModule({ variant = "stable", pageTitle }) {
  const heroRef = useRef(null);
  const breadcrumbRef = useRef(null);
  const imgRef = useRef(null);

  useEffect(() => {
    const img = imgRef.current;
    const breadcrumb = breadcrumbRef.current;
    if (!img || !breadcrumb) return;

    function syncBreadcrumb() {
      syncBreadcrumbTitle(document, breadcrumb, variant, pageTitle);
    }

    if (img.complete) {
      syncBreadcrumb();
    } else {
      img.addEventListener("load", syncBreadcrumb, { once: true });
      return () => img.removeEventListener("load", syncBreadcrumb);
    }
  }, [variant, pageTitle]);

  return (
    <section className={styles.hero} ref={heroRef} data-hero-variant={variant}>
      <img
        ref={imgRef}
        className={styles.heroImage}
        src="/hero-placeholder.svg"
        width={960}
        height={360}
        alt=""
      />
      <div className={styles.heroContent}>
        <p
          className={styles.breadcrumbMirror}
          ref={breadcrumbRef}
          data-testid="breadcrumb-mirror"
        >
          {pageTitle}
        </p>
        <h1 className={styles.headline}>Trailhead 3-Season Jacket</h1>
        <p className={styles.subhead}>
          Weatherproof shell, packable design, built for shoulder-season trips.
        </p>
      </div>
    </section>
  );
}
