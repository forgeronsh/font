import { SiteHeader } from "@forgeron/ui";

/** The top bar: the kit's header, the sections of the page, one Download key. */
export function Header() {
  return (
    <SiteHeader
      site="font"
      nav={[
        { label: "Pixel", href: "#pixel" },
        { label: "Glyphs", href: "#glyphs" },
        { label: "Text", href: "#text" },
        { label: "Together", href: "#together" },
      ]}
      action={{ label: "Download", href: "#get" }}
    />
  );
}
