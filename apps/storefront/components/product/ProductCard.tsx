import { getTranslations } from "next-intl/server";
import type { Locale } from "@aurevon/i18n";
import { Price } from "@aurevon/ui";
import { Link } from "@/i18n/navigation";
import type { ProductCard as Card } from "@/lib/api";
import { GarmentArt, type ArtKind } from "../art/GarmentArt";
import { routeReady } from "@/lib/features";
import styles from "./ProductCard.module.css";

/** Links to the product page once it exists (M5); until then the card is not a link (lib/features.ts). */
function Wrapper({ slug, children }: { slug: string; children: React.ReactNode }) {
  return routeReady.products ? (
    <Link href={`/products/${slug}`} className={styles.link}>
      {children}
    </Link>
  ) : (
    <div className={styles.link}>{children}</div>
  );
}

/**
 * A product in a grid or row: 4:5 image, name, category, price, colours. Links to its product page (M5).
 * "Nocturne" (decision 0009): each piece hangs in its own lit alcove; the second photograph and an arrow arrive
 * on hover.
 */
export async function ProductCard({ product, locale }: { product: Card; locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "product" });
  const image = product.image;
  const priceRange = product.price_min.amount !== product.price_max.amount;

  return (
    <article className={styles.card}>
      <Wrapper slug={product.slug}>
        <div className={styles.media}>
          {image?.url ? (
            // eslint-disable-next-line @next/next/no-img-element -- served pre-sized from object storage (M5)
            <img
              src={image.url}
              alt={image.alt}
              className={styles.photo}
              loading="lazy"
              width={800}
              height={1000}
            />
          ) : image?.demo_art ? (
            <>
              <div className={styles.art}>
                <GarmentArt
                  kind={image.demo_art as ArtKind}
                  colour={image.tone}
                  float={false}
                  stage="dark"
                />
              </div>
              {/* The illustration is a stand-in until photography exists; say so (decision 0006, #9). */}
              <span className={styles.sample}>{t("sampleImage")}</span>
            </>
          ) : null}
          {image?.url && product.hover_image?.url ? (
            // eslint-disable-next-line @next/next/no-img-element -- second photograph, shown on hover
            <img
              src={product.hover_image.url}
              alt=""
              className={`${styles.photo} ${styles.hoverPhoto}`}
              loading="lazy"
              width={800}
              height={1000}
            />
          ) : null}
          {product.is_new ? <span className={styles.badge}>{t("new")}</span> : null}
          {/* Decorative: the whole card is the link, and the name says where it goes. */}
          <span className={styles.peek} aria-hidden="true">
            <svg viewBox="0 0 28 12" focusable="false">
              <path d="M0 6h26M21 1l5 5-5 5" />
            </svg>
          </span>
        </div>
        <div className={styles.body}>
          <p className={styles.category}>{product.category.name}</p>
          <h3 className={styles.name}>{product.name}</h3>
          <p className={styles.price}>
            <Price
              amount={product.price_min.amount}
              currency={product.price_min.currency}
              locale={locale}
            />
            {priceRange ? (
              <>
                {" – "}
                <Price
                  amount={product.price_max.amount}
                  currency={product.price_max.currency}
                  locale={locale}
                />
              </>
            ) : null}
          </p>
        </div>
      </Wrapper>
      <ul className={styles.swatches} aria-label={t("colours", { count: product.colours.length })}>
        {product.colours.map((c) => (
          <li key={c.slug} title={c.name}>
            {/* SVG fill, not an inline style: the CSP allows no style attributes (decision 0005). */}
            <svg className={styles.swatch} viewBox="0 0 12 12" aria-hidden="true" focusable="false">
              <circle cx="6" cy="6" r="5.5" fill={c.hex} />
            </svg>
            <span className={styles.srOnly}>{c.name}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
