import { useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import HeroModule from "@/components/HeroModule";
import styles from "@/styles/Home.module.css";

const PAGE_TITLE = "Trailhead 3-Season Jacket | Northfield Outfitters";

// This is the line a real "ship the CLS fix" PR would flip from "stable" to
// "refactored". The CI gate (checks/title-in-head.js) tests exactly this
// default render — no query param — so it catches the regression the same
// way it would in a real repo, the moment this line changes.
const DEFAULT_VARIANT = "refactored";

export default function ProductPage() {
  const router = useRouter();
  const queryVariant = router.query.variant === "refactored" ? "refactored" : DEFAULT_VARIANT;
  const [variant, setVariant] = useState(queryVariant);

  function toggleVariant() {
    const next = variant === "stable" ? "refactored" : "stable";
    setVariant(next);
    router.replace({ query: { variant: next } }, undefined, { shallow: true });
  }

  return (
    <>
      <Head>
        <title>{PAGE_TITLE}</title>
        <meta
          name="description"
          content="Trailhead 3-Season Jacket — weatherproof shell for shoulder-season trips. Free shipping over $75."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className={styles.demoBar}>
        <span className={styles.demoLabel}>
          Hero module: <strong>{variant}</strong>
        </span>
        <button className={styles.demoToggle} onClick={toggleVariant}>
          Switch to {variant === "stable" ? "refactored (CLS fix)" : "stable"}
        </button>
      </div>

      <main className={styles.page}>
        {/* key forces a clean remount so the effect re-runs from scratch on toggle */}
        <HeroModule key={variant} variant={variant} pageTitle={PAGE_TITLE} />

        <section className={styles.details}>
          <h2>Product details</h2>
          <ul>
            <li>2.5-layer waterproof shell, fully seam-sealed</li>
            <li>Packs into its own chest pocket</li>
            <li>Adjustable hood, pit zips for ventilation</li>
          </ul>
        </section>
      </main>
    </>
  );
}
