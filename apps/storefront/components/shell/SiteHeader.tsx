import { getTranslations } from "next-intl/server";
import type { Locale } from "@aurevon/i18n";
import { Icon, Wordmark } from "@aurevon/ui";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { LiquidGlass } from "./LiquidGlass";
import { MobileMenu } from "./MobileMenu";
import { ScrollState } from "./ScrollState";
import { getNavigation } from "@/lib/api";
import { BagLink } from "@/components/cart/BagLink";
import { routeReady } from "@/lib/features";
import { safeHref, utilityLinks } from "./navigation";
import styles from "./Shell.module.css";

/**
 * Site header, "Nocturne" (decision 0009): a floating liquid-glass capsule (LiquidGlass) that is clear at the
 * top of the page and smoked once it scrolls (ScrollState). Navigation at the reading edge, the wordmark in the centre, tools at the
 * far edge. It stays in reach at all times, so the bag and search are never more than one tap away.
 */
export async function SiteHeader({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "shell" });
  const menus = await getNavigation(locale);
  const items = menus.header.map((item) => ({ href: safeHref(item.href), label: item.label }));

  return (
    <header className={styles.header} data-surface="dark">
      <ScrollState />
      <div className={styles.headerInner}>
        <LiquidGlass />
        <div className={styles.headerStart}>
          <MobileMenu
            items={items}
            labels={{
              open: t("openMenu"),
              close: t("closeMenu"),
              title: t("menu"),
              nav: t("primaryNav"),
            }}
            languageSwitcher={<LanguageSwitcher locale={locale} />}
          />
          <nav aria-label={t("primaryNav")} className={styles.primaryNav}>
            <ul className={styles.navList}>
              {items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={styles.navLink}>
                    <span className={styles.navLabel}>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <Link href="/" className={styles.brand} aria-label={t("home")}>
          <Wordmark size="md" />
        </Link>

        <div className={styles.utilities}>
          <div className={styles.desktopOnly}>
            <LanguageSwitcher locale={locale} />
          </div>
          {(
            [
              ["search", "search", routeReady.search],
              ["account", "account", routeReady.account],
              ["bag", "bag", routeReady.cart],
            ] as const
          ).map(([key, icon, ready]) =>
            ready && key === "bag" ? (
              <BagLink
                key={key}
                label={t(key)}
                className={styles.iconLink ?? ""}
                countClass={styles.bagCount ?? ""}
                hiddenClass={styles.srOnly ?? ""}
              />
            ) : ready ? (
              <Link
                key={key}
                href={utilityLinks[key]}
                className={styles.iconLink}
                aria-label={t(key)}
              >
                <Icon name={icon} />
              </Link>
            ) : (
              // Not built yet (lib/features.ts): shown, but leads nowhere rather than to "not found".
              <span
                key={key}
                className={`${styles.iconLink} ${styles.iconSoon}`}
                role="img"
                aria-label={t("comingSoon", { label: t(key) })}
                title={t("comingSoon", { label: t(key) })}
              >
                <Icon name={icon} />
              </span>
            ),
          )}
        </div>
      </div>
    </header>
  );
}
