import { Link } from "@tanstack/react-router";
import { amazonTag, DISCLOSURE, DISCLOSURE_SHORT, UPDATED } from "@/lib/affiliate";
import { asinFor } from "@/data/asins";
import { alternativeFor } from "@/data/amazon-alternatives";
import { getProduct, type LinkItem } from "@/data";
import type { Faq, Product } from "@/data/types";
import { Thumb } from "@/components/site/cards";
import { TkImage } from "@/components/site/tk-image";
import { IllustrativeCaption } from "@/components/site/illustrative-caption";

export function Crumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="font-display text-sm tracking-wide break-words text-muted uppercase">
      <Link to="/" className="text-forest">Home</Link>
      {items.map((item) => (
        <span key={item.label}>
          {" / "}
          {item.href ? <a href={item.href} className="text-forest">{item.label}</a> : item.label}
        </span>
      ))}
    </nav>
  );
}

export function Disclosure() {
  return (
    <p className="border-y border-line py-2 text-sm text-muted">
      {DISCLOSURE_SHORT}{" "}
      <a href="/disclosure" className="font-bold text-forest underline">Full disclosure</a>
    </p>
  );
}

export function AmazonLink({
  asin,
  trackProduct,
  label,
  variant,
  className = "",
}: {
  asin: string;
  trackProduct: string;
  label: string;
  variant: "blaze" | "outline";
  className?: string;
}) {
  const toneClass =
    variant === "blaze"
      ? "inline-flex min-h-11 max-w-full items-center justify-center bg-blaze px-3 font-display text-sm font-semibold tracking-wide text-on-amber uppercase sm:px-4 sm:text-base"
      : "inline-flex min-h-11 max-w-full items-center justify-center border border-ink bg-paper px-3 font-display text-sm font-semibold tracking-wide text-ink uppercase sm:px-4 sm:text-base";
  return (
    <a
      href={`https://www.amazon.com/dp/${asin}?tag=${amazonTag()}`}
      rel="sponsored nofollow noopener"
      target="_blank"
      className={`${toneClass} ${className}`}
      data-asin={asin}
      data-product={trackProduct}
      onClick={(event) => {
        try {
          const send = (window as Window & { gtag?: (...args: unknown[]) => void }).gtag;
          if (typeof send !== "function") return;
          // product/asin need GA4 custom dimensions to show in reports; link_url and
          // items[] (item_id = ASIN, item_name = product slug) report out of the box.
          send("event", "amazon_click", {
            site: "trailkit",
            asin,
            product: trackProduct,
            page: window.location.pathname,
            page_path: window.location.pathname,
            link_url: event.currentTarget.href,
            items: [{ item_id: asin, item_name: trackProduct }],
            transport_type: "beacon",
          });
        } catch {
          /* tracking must not stop the link */
        }
      }}
    >
      {label}
    </a>
  );
}

/** Products whose Amazon listing is temporarily unavailable (not a missing product). */
const LISTING_UNAVAILABLE = new Set<string>(["baltoro-65"]);

export function AmazonButton({
  product,
  onProductPage = false,
  pageSlugs,
  priceNote = true,
}: {
  product: Product;
  onProductPage?: boolean;
  pageSlugs?: string[];
  /** false when the page already shows one "Check current price" line near the disclosure. */
  priceNote?: boolean;
}) {
  const asin = asinFor(product.slug);
  if (!asin) {
    if (onProductPage && LISTING_UNAVAILABLE.has(product.slug)) {
      return (
        <p className="mt-3 text-sm text-muted">
          There's no Amazon link here right now because the {product.name} listing is currently unavailable on Amazon. Check back soon, or look on {product.brand}'s own site.
        </p>
      );
    }
    const alt = alternativeFor(product.slug);
    if (alt && product.slug !== "helium" && pageSlugs) {
      const hit = pageSlugs.findIndex((slug) => slug !== product.slug && (alt.productSlug === slug || asinFor(slug) === alt.asin));
      if (hit >= 0) {
        const other = getProduct(pageSlugs[hit] ?? "");
        return (
          <p className="mt-3 text-sm text-muted">
            Not sold on Amazon US. The closest match,{" "}
            <a href={`#${pageSlugs[hit]}`} className="font-bold text-forest underline">{other?.name ?? alt.name}</a>
            , is #{hit + 1} on this list.
          </p>
        );
      }
    }
    if (!alt) {
      if (!onProductPage) return null;
      return <p className="mt-3 text-sm text-muted">Not sold on Amazon US. Check the maker's own site.</p>;
    }
    return (
      <div className="mt-3">
        <p className="text-sm text-muted">Not sold on Amazon US.</p>
        <div className="mt-3 border-l-4 border-line pl-3 text-sm">
          <p>
            <strong>Closest on Amazon:</strong>{" "}
            {alt.productSlug ? (
              <Link to="/products/$slug" params={{ slug: alt.productSlug }} className="font-bold text-forest underline">
                {alt.name}
              </Link>
            ) : (
              alt.name
            )}
            . {alt.reason}
          </p>
          <div className="mt-2">
            <AmazonLink
              asin={alt.asin}
              trackProduct={`alt:${product.slug}`}
              label={`See ${alt.short} on Amazon`}
              variant="outline"
            />
            {priceNote ? <p className="mt-1 text-sm text-muted">Check current price on the listing.</p> : null}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="mt-3">
      <AmazonLink asin={asin} trackProduct={product.slug} label="See on Amazon" variant="blaze" />
      {priceNote ? <p className="mt-1 text-sm text-muted">Check current price on the listing.</p> : null}
    </div>
  );
}

/** First slug with a verified main ASIN. Never a Closest / alternative listing. */
function mainListing(slugs: string[]) {
  for (let i = 0; i < slugs.length; i++) {
    const product = getProduct(slugs[i] ?? "");
    if (product && asinFor(product.slug)) return { product, isDefault: i === 0 };
  }
  return undefined;
}

type LabeledAmazonButton = { slug: string; label: string };

export function EarlyListingCta({ slugs, kind, priceNote = true, plainAlt = false, startNote, preferFirstAlternative = false, labeledButtons }: { slugs: string[]; kind: "roundup" | "kit"; priceNote?: boolean; plainAlt?: boolean; startNote?: string; preferFirstAlternative?: boolean; labeledButtons?: LabeledAmazonButton[] }) {
  const first = getProduct(slugs[0] ?? "");
  // On pages such as /best/base-layers, keep the top box on the start-here pick's
  // closest Amazon listing instead of promoting a later pick that has a direct ASIN.
  if (preferFirstAlternative && first && !asinFor(first.slug) && alternativeFor(first.slug)) {
    return (
      <div className="border border-line bg-paper p-4">
        <AmazonButton product={first} priceNote={priceNote} />
      </div>
    );
  }
  const listing = mainListing(slugs);
  if (!listing) return null;
  const { product, isDefault } = listing;
  const line = startNote
    ?? (kind === "kit"
      ? (isDefault ? `${product.name}, from this kit.` : `From this kit on Amazon: ${product.name}.`)
      : (isDefault ? `Start here: ${product.name}.` : plainAlt ? `From this list on Amazon: ${product.name}.` : `The start-here pick isn't sold on Amazon US. From this list, the ${product.name} is.`));
  const extra = (labeledButtons ?? [])
    .map((item) => {
      const pick = getProduct(item.slug);
      const asin = pick ? asinFor(pick.slug) : undefined;
      return pick && asin ? { ...item, product: pick, asin } : null;
    })
    .filter((item): item is { slug: string; label: string; product: Product; asin: string } => item != null);
  return (
    <div className="border border-line bg-paper p-4">
      <p className="max-w-3xl text-sm">{line}</p>
      {extra.length >= 2 ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          {extra.map((item) => (
            <AmazonLink
              key={item.slug}
              asin={item.asin}
              trackProduct={item.product.slug}
              label={item.label}
              variant="blaze"
              className="w-full sm:flex-1"
            />
          ))}
        </div>
      ) : (
        <AmazonButton product={product} priceNote={priceNote} />
      )}
    </div>
  );
}

/** Hub CTA. Sits outside card links. allowLater is for kits; roundup hubs pass false so a missing default is skipped. */
export function HubListing({
  slugs,
  allowLater = false,
  skipAsins,
}: {
  slugs: string[];
  allowLater?: boolean;
  skipAsins?: ReadonlySet<string>;
}) {
  let listing: { product: Product; isDefault: boolean } | undefined;
  if (allowLater) {
    for (let i = 0; i < slugs.length; i++) {
      const product = getProduct(slugs[i] ?? "");
      const asin = product ? asinFor(product.slug) : undefined;
      if (!product || !asin || skipAsins?.has(asin)) continue;
      listing = { product, isDefault: i === 0 };
      break;
    }
  } else {
    const product = getProduct(slugs[0] ?? "");
    if (product && asinFor(product.slug)) listing = { product, isDefault: true };
  }
  if (!listing) return null;
  const asin = asinFor(listing.product.slug);
  if (!asin) return null;
  return (
    <div className="mt-2 border border-line bg-paper p-3">
      <p className="text-sm">{listing.isDefault ? listing.product.name : `From this kit: ${listing.product.name}`}</p>
      <div className="mt-2">
        <AmazonLink asin={asin} trackProduct={listing.product.slug} label="See on Amazon" variant="blaze" />
      </div>
      <p className="mt-1 text-sm text-muted">Check current price on the listing.</p>
    </div>
  );
}

export function StickyAmazon({ slugs, kind, priceNote = true, kicker, labeledButtons }: { slugs: string[]; kind: "product" | "roundup" | "kit"; priceNote?: boolean; kicker?: string; labeledButtons?: LabeledAmazonButton[] }) {
  const extras = (labeledButtons ?? [])
    .map((item) => {
      const pick = getProduct(item.slug);
      const asin = pick ? asinFor(pick.slug) : undefined;
      return pick && asin ? { ...item, product: pick, asin } : null;
    })
    .filter((item): item is { slug: string; label: string; product: Product; asin: string } => item != null);
  if (extras.length >= 2) {
    return (
      <>
        <div className="h-24 md:hidden" aria-hidden />
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
          <div className="flex gap-2">
            {extras.map((item) => (
              <AmazonLink
                key={item.slug}
                asin={item.asin}
                trackProduct={item.product.slug}
                label={item.label}
                variant="blaze"
                className="min-w-0 flex-1 px-2 text-xs sm:text-sm"
              />
            ))}
          </div>
          {priceNote ? <p className="mt-1 text-xs text-muted">Check current price on the listing.</p> : null}
        </div>
      </>
    );
  }
  const listing = mainListing(slugs);
  if (!listing) return null;
  const asin = asinFor(listing.product.slug);
  if (!asin) return null;
  const { product, isDefault } = listing;
  const label = kicker
    ?? (kind === "product" || (kind === "kit" && isDefault)
      ? product.name
      : kind === "roundup" && isDefault
        ? `Start here · ${product.name}`
        : kind === "roundup"
          ? `From this list · ${product.name}`
          : `From this kit · ${product.name}`);
  return (
    <>
      <div className="h-36 md:hidden" aria-hidden />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
        <p className="truncate text-sm">{label}</p>
        <div className="mt-1">
          <AmazonLink asin={asin} trackProduct={product.slug} label="See on Amazon" variant="blaze" className="w-full" />
        </div>
        {priceNote ? <p className="mt-1 text-xs text-muted">Check current price on the listing.</p> : null}
      </div>
    </>
  );
}

export function CompareTable({ products, bandNote = true }: { products: Product[]; bandNote?: boolean }) {
  return (
    <div className="min-w-0 max-w-full">
      <p className="mb-1 font-display text-xs tracking-widest text-muted uppercase">Scroll →</p>
      <div className="max-w-full overflow-x-auto overscroll-x-contain border border-line">
        <table className="w-full min-w-[44rem] border-collapse text-left text-sm sm:min-w-[52rem]">
          <thead className="bg-forest-deep text-on-forest">
            <tr>
              <th className="sticky left-0 bg-forest-deep px-3 py-2 font-display font-semibold">Pick</th>
              <th className="px-3 py-2 font-display font-semibold">Price band</th>
              <th className="px-3 py-2 font-display font-semibold">Weight</th>
              <th className="px-3 py-2 font-display font-semibold">Best for</th>
              <th className="px-3 py-2 font-display font-semibold">Limitation</th>
              <th className="px-3 py-2 font-display font-semibold">Amazon</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p, index) => {
              const asin = asinFor(p.slug);
              return (
              <tr key={p.slug} className={index % 2 ? "border-t border-line bg-spec" : "border-t border-line"}>
                <td className="sticky left-0 bg-paper px-3 py-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <Thumb route={`/products/${p.slug}`} tone="money" />
                    <Link to="/products/$slug" params={{ slug: p.slug }} className="min-w-0 font-bold break-words text-ink">{p.name}</Link>
                  </span>
                </td>
                <td className="px-3 py-2">{p.priceBand}</td>
                <td className="px-3 py-2 font-mono text-xs">{p.weight}</td>
                <td className="px-3 py-2">{p.bestFor}</td>
                <td className="px-3 py-2">{p.limit}</td>
                <td className="px-3 py-2">
                  {asin ? (
                    <AmazonLink asin={asin} trackProduct={p.slug} label="See on Amazon" variant="outline" className="min-h-9 whitespace-nowrap text-xs" />
                  ) : (
                    <span className="text-xs text-muted">Not on Amazon US</span>
                  )}
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {bandNote ? <p className="mt-1 text-sm text-muted">Bands are typical street ranges, not live prices.</p> : null}
    </div>
  );
}

export function ProductSection({
  product,
  index,
  tone = "field",
  pageSlugs,
  priceNote = true,
  foldWho = false,
}: {
  product: Product;
  index: number;
  tone?: "field" | "money";
  pageSlugs?: string[];
  priceNote?: boolean;
  foldWho?: boolean;
}) {
  const top = index === 1;
  return (
    <section id={product.slug} className="border border-line bg-paper p-4">
      <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
        <figure className="m-0">
          <div className="relative aspect-[4/3] overflow-hidden border border-line">
            <TkImage route={`/products/${product.slug}`} fill sizes="280px" tone={tone} />
            <span className={`absolute top-2 left-2 inline-flex size-8 items-center justify-center border font-display text-sm font-bold ${top ? "border-blaze bg-blaze text-on-amber" : "border-ink bg-paper text-ink"}`}>
              {index}
            </span>
          </div>
          {tone === "money" ? <IllustrativeCaption /> : null}
        </figure>
        <div>
          <p className="font-mono text-[11px] tracking-widest uppercase">{product.role}</p>
          <h3 className="mt-1 text-2xl">
            <a href={`/products/${product.slug}`} className="text-ink">{product.name}</a>
          </h3>
          <p className="mt-3 max-w-3xl">{foldWho ? `${product.body} ${product.who}` : product.body}</p>
          {foldWho ? null : <p className="mt-2 max-w-3xl"><span className="font-bold">Who should buy it. </span>{product.who}</p>}
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="border border-line bg-spec p-3">
          <h4 className="font-display text-sm tracking-wide uppercase">Pros</h4>
          <ul className="mt-1 list-disc pl-5 text-sm">{product.pros.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
        <div className="border border-line p-3">
          <h4 className="font-display text-sm tracking-wide uppercase">Cons</h4>
          <ul className="mt-1 list-disc pl-5 text-sm">{product.cons.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      </div>
      <AmazonButton product={product} pageSlugs={pageSlugs} priceNote={priceNote} />
    </section>
  );
}

export function FaqList({ faqs }: { faqs: Faq[] }) {
  if (!faqs.length) return null;
  return (
    <section>
      <h2 className="text-3xl">FAQ</h2>
      <div className="mt-2 divide-y divide-line border-y border-line">
        {faqs.map((faq) => (
          <details key={faq.q} className="py-3">
            <summary className="cursor-pointer font-bold">{faq.q}</summary>
            <p className="mt-2 max-w-3xl text-muted">{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Related({ links }: { links: LinkItem[] }) {
  if (!links.length) return null;
  return (
    <section>
      <h2 className="text-3xl">Related</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {links.map((link) => (
          <li key={link.href}>
            <a href={link.href} className="block h-full border border-line bg-paper p-4 text-ink">
              <span className="font-display text-xs tracking-widest uppercase">{link.kind}</span>
              <span className="mt-1 block font-display text-xl">{link.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Updated({ read, date }: { read?: string; date?: string }) {
  return <p className="font-mono text-xs text-muted">Updated {date ?? UPDATED}{read ? ` · ${read}` : ""}</p>;
}

export function CardGrid({ items }: { items: { href: string; title: string; text: string; kicker?: string }[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.href}>
          <a href={item.href} className="flex h-full flex-col border border-line bg-paper p-4 text-ink">
            {item.kicker ? <span className="font-display text-xs tracking-widest uppercase">{item.kicker}</span> : null}
            <span className="mt-1 font-display text-xl">{item.title}</span>
            <span className="mt-2 text-sm text-muted">{item.text}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function FieldImage({ src, alt }: { src: string; alt: string }) {
  return (
    <img
      src={src}
      alt={alt}
      width={1400}
      height={788}
      fetchPriority="high"
      className="aspect-[16/9] w-full border border-line object-cover"
    />
  );
}

export function PageToc({ links }: { links: { href: string; label: string }[] }) {
  const list = (
    <ul>
      {links.map((link) => (
        <li key={link.href}>
          <a href={link.href} className="block py-1 text-ink hover:text-forest">{link.label}</a>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <details className="border border-line bg-paper p-3 lg:hidden">
        <summary className="cursor-pointer font-display text-sm tracking-widest uppercase">On this page</summary>
        <nav className="mt-2 text-sm">{list}</nav>
      </details>
      <nav aria-label="On this page" className="hidden text-sm lg:sticky lg:top-4 lg:block lg:self-start">
        <p className="font-display text-xs tracking-widest text-muted uppercase">On this page</p>
        <div className="mt-2">{list}</div>
      </nav>
    </>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  const payload = Array.isArray(data)
    ? { "@context": "https://schema.org", "@graph": data }
    : data;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(payload) }} />;
}

export { DISCLOSURE };
