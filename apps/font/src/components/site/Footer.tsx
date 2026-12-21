import { Logo, PixelText, SiteFooter } from "@forgeron/ui";

/** A small pixel-art French flag: three bands of 2 x 4 pixels, no outline. */
function PixelFlag() {
  const u = 2;
  const band = (x: number, fill: string) => (
    <rect key={fill} x={x * u} y={u} width={2 * u} height={4 * u} fill={fill} />
  );
  return (
    <svg
      className="v2-flag"
      width={6 * u}
      height={4 * u}
      viewBox={`${u} ${u} ${6 * u} ${4 * u}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {band(1, "#0055A4")}
      {band(3, "#FFFFFF")}
      {band(5, "#EF4135")}
    </svg>
  );
}

/** The foot of the page: the Forgeron kit's footer, with the sites of the toolkit. */
export function Footer() {
  return (
    <SiteFooter
      current="font"
      labs={false}
      about={
        <>
          <span className="v2-foot-lockup" aria-label="Forgeron">
            <Logo variant="symbol" size={28} aria-hidden="true" role="presentation" />
            <PixelText text="forgeron" bold className="fg-site-brand-name" style={{ height: 28 }} />
          </span>
          Sovereign software
          <br />
          for modern companies.
        </>
      }
      columns={[
        {
          title: "Forgeron",
          links: [
            { label: "forgeron.sh", href: "https://forgeron.sh", external: true },
            {
              label: "Stackforge",
              href: "https://github.com/forgeronsh/stackforge",
              external: true,
            },
            { label: "GitHub", href: "https://github.com/forgeronsh", external: true },
          ],
        },
        {
          title: "Toolkit",
          links: [
            { label: "UI", href: "https://ui.forgeron.sh", external: true },
            { label: "Icons", href: "https://icons.forgeron.sh", external: true },
            { label: "Font", href: "https://font.forgeron.sh", external: true },
            { label: "Blueprints", href: "https://blueprint.forgeron.sh", external: true },
          ],
        },
        {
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
        },
      ]}
      note={
        <span className="v2-made">
          <PixelFlag />
          Made in France
        </span>
      }
    />
  );
}
