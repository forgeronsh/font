import { SiteFooter } from "@forgeron/ui";

/** The foot of the page: the kit's footer (Forgeron, Toolkit), then the font's own column. */
export function Footer() {
  return (
    <SiteFooter
      current="font"
      own={{
        title: "Font",
        links: [
          { label: "Download", href: "#get" },
          {
            label: "Licence",
            href: "https://github.com/forgeronsh/font/blob/main/packages/font/fonts/OFL.txt",
            external: true,
          },
          { label: "Source", href: "https://github.com/forgeronsh/font", external: true },
        ],
      }}
    />
  );
}
