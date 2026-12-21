// font.forgeron.sh: the specimen, drawn with the kit's components. Every control works: the two
// lines of the hero and the weight lines can be typed in, the sliders set size and weight, the
// glyph inspector shows each character's pixels, the poster switches between two uses.
import { Button, CommandLine, Segmented, Slider } from "@forgeron/ui";
import { FORGERON_PIXEL } from "@forgeron/font";
import { useEffect, useRef, useState, type CSSProperties } from "react";

const CHARS = Object.keys(FORGERON_PIXEL).filter((c) => c.trim());
const PIXEL_W: Array<[string, number]> = [
  ["Regular", 400],
  ["Medium", 500],
  ["Bold", 700],
  ["Black", 900],
];

export interface SiteData {
  /** The release the files belong to: "0.4.0". */
  readonly release: string;
  /** The archive of every file, and the three families as the page lists them. */
  readonly archive: string;
  readonly families: ReadonlyArray<{
    readonly name: string;
    readonly face: string;
    readonly styles: string;
    readonly size: string;
  }>;
}

/**
 * A line the visitor can type in. The text is set once (React never rewrites it while it is being
 * edited); a change of `value` from elsewhere is written into the element unless it already shows it.
 */
function Edit({
  value,
  onChange,
  className,
  style,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const initial = useRef(value);
  useEffect(() => {
    const el = ref.current;
    if (el && el.textContent !== value) el.textContent = value;
  }, [value]);
  return (
    <span
      ref={ref}
      className={`v2-edit ${className ?? ""}`}
      style={style}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      onInput={(e) => onChange(e.currentTarget.textContent ?? "")}
    >
      {initial.current}
    </span>
  );
}

function Hero() {
  const [word, setWord] = useState("Forgeron");
  return (
    <section className="v2-hero">
      <div className="v2-stage">
        <div className="v2-intro">
          <p>Two open typefaces, drawn for the screen and made to work together.</p>
        </div>
        <div className="v2-pair">
          {[
            ["Pixel", "pixel", "Character: titles, figures, labels, code"],
            ["Text", "text", "Reading: every sentence of the interface"],
          ].map(([name, face, role]) => (
            <div key={face} className="v2-pair-row" data-face={face}>
              <span className="v2-pair-guides" aria-hidden="true">
                <i data-l={face === "pixel" ? "cap 700" : "cap 710"} />
                <i data-l={face === "pixel" ? "x 500" : "x 530"} />
                <i data-l="0" />
              </span>
              <Edit className="v2-pair-word" value={word} onChange={setWord} />
              <span className="v2-pair-label">
                <b>Forgeron {name}</b>
                <span className="v2-small">{role}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="v2-hero-foot">
        <p>
          Same capitals, same x-height, same rhythm. Set a title in Pixel and the text below in
          Text, or the other way round: the two lines always meet. Click a word to write your own.
        </p>
        <div className="v2-tools">
          <Button variant="primary" href="#get">
            Download the fonts
          </Button>
          <Button href="#pixel">See the specimen</Button>
        </div>
      </div>
    </section>
  );
}

function Head({ title }: { title: string }) {
  return (
    <div className="v2-sec-h">
      <h2>{title}</h2>
    </div>
  );
}

function Pixel() {
  const [line, setLine] = useState("Hammer, anvil & fire");
  const [size, setSize] = useState(80);
  // A phone starts the lines at half size, so a word still fits on one line.
  useEffect(() => {
    if (window.matchMedia("(max-width: 640px)").matches) setSize(40);
  }, []);
  return (
    <section className="v2-sec" id="pixel">
      <Head title="Forgeron Pixel" />
      <p className="v2-abc v2-abc-px">
        ABCDEFGHIJKLM NOPQRSTUVWXYZ abcdefghijklm nopqrstuvwxyz 0123456789 «&@€»
      </p>
      <div className="v2-tools" style={{ justifyContent: "flex-end", marginBottom: 12 }}>
        <div style={{ width: 220 }}>
          <Slider
            label="Size"
            min={20}
            max={160}
            step={10}
            value={size}
            onChange={(v) => setSize(v as number)}
            showValue
            formatValue={(v) => `${v} px`}
          />
        </div>
      </div>
      <div className="v2-lines">
        {PIXEL_W.map(([name, w]) => (
          <div key={name} className="v2-line">
            <span className="v2-meta">
              {name} {w}
            </span>
            <Edit
              className="v2-line-txt"
              value={line}
              onChange={setLine}
              style={{
                fontFamily: "var(--font-pixel)",
                fontWeight: w,
                fontSize: size,
                lineHeight: `${size + 10}px`,
              }}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

function Glyph() {
  const [ch, setCh] = useState("g");
  const g = FORGERON_PIXEL[ch] ?? FORGERON_PIXEL["?"]!;
  const w = g.rows[0]?.length ?? 1;
  const cell = 40;
  return (
    <section className="v2-sec" id="glyphs">
      <Head title="Every glyph, every pixel" />
      <div className="v2-glyph">
        <div className="v2-glyph-big">
          <svg
            width={w * cell}
            height={11 * cell}
            viewBox={`0 0 ${w} 11`}
            shapeRendering="crispEdges"
            aria-label={ch}
          >
            {g.rows.flatMap((r, y) =>
              [...r].map((c, x) =>
                c === "#" ? (
                  <rect key={`${x}.${y}`} x={x} y={y + 2 + g.top} width={1} height={1} />
                ) : null,
              ),
            )}
          </svg>
        </div>
        <div className="v2-charset" role="group" aria-label="Characters">
          {CHARS.map((c) => (
            <button key={c} type="button" aria-pressed={c === ch} onClick={() => setCh(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Text() {
  const [w, setW] = useState(500);
  const [line, setLine] = useState("Read all day.");
  return (
    <section className="v2-sec" id="text">
      <Head title="Forgeron Text" />
      <p className="v2-abc v2-abc-text">
        ABCDEFGHIJKLM NOPQRSTUVWXYZ abcdefghijklm nopqrstuvwxyz 0123456789
      </p>
      <p className="v2-weight" style={{ fontWeight: w }}>
        <Edit value={line} onChange={setLine} />
      </p>
      <div className="v2-tools">
        <div style={{ width: 320 }}>
          <Slider
            label="Weight"
            min={100}
            max={900}
            step={10}
            value={w}
            onChange={(v) => setW(v as number)}
            showValue
          />
        </div>
      </div>
      <div className="v2-water">
        <p style={{ fontSize: 24, lineHeight: "34px", fontWeight: 400, letterSpacing: "-0.01em" }}>
          Each Organization has its own server in Europe. Its apps keep their data, files and
          secrets there.
        </p>
        <p style={{ fontSize: 18, lineHeight: "28px" }}>
          The administration decides who sees what, app by app. People sign in once and find every
          tool of their team in one place, on the web, in their chat and on their phone.
        </p>
      </div>
    </section>
  );
}

const POSTERS = {
  release: {
    meta: "Release note · Pixel + Text",
    title: "Realtime",
    body: "Apps now receive changes as they happen: channels, messages and presence, with no server to run.",
  },
  terminal: { meta: "Terminal · Pixel Mono", title: "Build ok", body: "" },
};

function Together() {
  const [p, setP] = useState<keyof typeof POSTERS>("release");
  const x = POSTERS[p];
  return (
    <section className="v2-sec" id="together">
      <Head title="Together" />
      <div className="v2-poster">
        <div className="v2-poster-row">
          <span className="v2-meta">{x.meta}</span>
          <Segmented
            label="Poster"
            size="sm"
            value={p}
            onChange={(v) => setP(v as keyof typeof POSTERS)}
            options={[
              { value: "release", label: "Release" },
              { value: "terminal", label: "Terminal" },
            ]}
          />
        </div>
        <h3>{x.title}</h3>
        {p === "terminal" ? (
          <pre>{`$ stackforge deploy --org acme
  sealed   tasks@1.4.2   2.4 MB
  checked  14 permissions
  live     acme.forgeron.app   41 s`}</pre>
        ) : (
          <p>{x.body}</p>
        )}
      </div>
    </section>
  );
}

function Get({ data }: { data: SiteData }) {
  return (
    <section className="v2-sec" id="get">
      <Head title="Get the fonts" />
      <div className="v2-get">
        {data.families.map((f) => (
          <div key={f.name} className="v2-get-row">
            <span
              style={{
                fontFamily: f.face,
                fontSize: 40,
                lineHeight: "50px",
                fontWeight: f.name === "Forgeron Text" ? 500 : 400,
                letterSpacing: f.name === "Forgeron Text" ? "-0.02em" : 0,
              }}
            >
              {f.name}
            </span>
            <span className="v2-small">
              {f.styles} · {f.size}
            </span>
            <a className="v2-meta" href={data.archive}>
              Download ↓
            </a>
          </div>
        ))}
      </div>
      <p className="v2-small v2-get-note">
        Release {data.release}. The three families and their licence in one archive. Free for any
        use, SIL Open Font License 1.1.
      </p>
      <div className="v2-install">
        <span className="v2-meta">On the web</span>
        <CommandLine>npm i @forgeron/font</CommandLine>
        <CommandLine prompt="css">@import "@forgeron/font/fonts.css";</CommandLine>
      </div>
    </section>
  );
}

export function FontSite({ data }: { data: SiteData }) {
  return (
    <main className="v2" id="main">
      <Hero />
      <Pixel />
      <Glyph />
      <Text />
      <Together />
      <Get data={data} />
    </main>
  );
}
