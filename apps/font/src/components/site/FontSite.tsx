// font.forgeron.sh, drawn with the kit's real components. Desktop only. Every control works: hero you
// can type in, tester, weights, glyph inspector, the three families, install tabs, licence.
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Chip,
  CommandLine,
  CopyBlock,
  Dialog,
  Eyebrow,
  Kbd,
  Led,
  Logo,
  PixelText,
  Segmented,
  Slider,
  Switch,
  Tabs,
  Title,
} from "@forgeron/ui";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import "@forgeron/ui/styles.css";
import "../../styles/site.css";
import { embolden, FORGERON_PIXEL, type Glyph } from "@forgeron/font";

const WEIGHT_META = [
  { value: "400", name: "Regular", note: "Running text at 10 to 20 px, labels, indices." },
  { value: "500", name: "Medium", note: "The weight of the kit's titles and eyebrows." },
  { value: "700", name: "Bold", note: "A full pixel heavier, for display sizes." },
  {
    value: "900",
    name: "Black",
    note: "Two pixels heavier: the heaviest stroke, for the largest sizes.",
  },
] as const;

/** The three families, as the page sets a line in each. */
const FAMILIES = [
  {
    id: "pixel",
    name: "Forgeron Pixel",
    css: '"Forgeron Pixel"',
    role: "Titles, figures, labels",
  },
  {
    id: "mono",
    name: "Forgeron Pixel Mono",
    css: '"Forgeron Pixel Mono"',
    role: "Code, commands, data",
  },
  {
    id: "text",
    name: "Forgeron Text",
    css: '"Forgeron Text"',
    role: "Interface and running text",
  },
] as const;

interface FileInfo {
  readonly name: string;
  readonly href: string;
  readonly bytes: number;
  readonly sha256: string;
}
export interface SiteData {
  /** Version of Forgeron Pixel, which names the release of the files. */
  readonly version: string;
  /** Forgeron Pixel, one file per weight (Regular, Medium, Bold, Black). */
  readonly files: readonly FileInfo[];
  readonly mono: { readonly version: string; readonly files: readonly FileInfo[] };
  readonly text: { readonly version: string; readonly files: readonly FileInfo[] };
  /** Characters of Forgeron Pixel. */
  readonly glyphs: number;
  readonly archive: FileInfo;
}
const formatBytes = (b: number) => (b < 1000 ? `${b} B` : `${(b / 1000).toFixed(1)} kB`);
const WEIGHTS = WEIGHT_META;
const Data = createContext<SiteData>({
  version: "",
  files: [],
  mono: { version: "", files: [] },
  text: { version: "", files: [] },
  glyphs: 0,
  archive: { name: "", href: "", bytes: 0, sha256: "" },
});
const useFile = (i: number) => useContext(Data).files[i];
const CHARS = Object.keys(FORGERON_PIXEL);
const GROUPS: Array<[string, (c: string) => boolean]> = [
  ["Uppercase", (c) => /^[A-Z]$/.test(c)],
  ["Lowercase", (c) => /^[a-z]$/.test(c)],
  ["Figures", (c) => /^[0-9]$/.test(c)],
  ["Accented", (c) => /[À-ÖØ-öø-ÿ]/.test(c)],
  ["Punctuation", (c) => /^[.,:;'"!?\-_()[\]’·/\\]$/.test(c)],
  ["Symbols", (c) => /^[+=*<>%&#@$→←↓×°■€]$/.test(c)],
];
const PRESETS: Array<[string, string]> = [
  ["Pangram", "Sphinx of black quartz, judge my vow."],
  ["Interface", "Deploy succeeded · 3 apps · 142 ms"],
  ["Figures", "0123456789 €42.00 +18% 07:45 → 12:30"],
  ["Français", "Où êtes-vous ? À côté du four, près de l'enclume."],
  ["Forge", "FORGE, SHIP, REPEAT."],
];

/* ---------- pixel drawing straight from the glyph table ---------- */

/** Rows -2 (accents) to 8 (descenders): 11 rows. Baseline under row 6. */
const ROWS = 11;
function shapeOf(text: string, bold: boolean) {
  let x = 0;
  const cells: Array<[number, number]> = [];
  for (const ch of text) {
    let g: Glyph = FORGERON_PIXEL[ch] ?? FORGERON_PIXEL[" "]!;
    if (bold) g = embolden(g);
    g.rows.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) if (row[c] === "#") cells.push([x + c, g.top + r + 2]);
    });
    x += (g.rows[0]?.length ?? 3) + 1;
  }
  return { cells, cols: Math.max(1, x - 1) };
}
const pathOf = (cells: Array<[number, number]>) =>
  cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("");

const GUIDES: Array<[number, string, string]> = [
  [0, "Accents", "900"],
  [2, "Cap height", "700"],
  [4, "x-height", "500"],
  [9, "Baseline", "0"],
  [11, "Descender", "−200"],
];

/* ---------- hero: type in the drawing itself ---------- */

function Hero({ onGet }: { onGet: () => void }) {
  const { version: VERSION, glyphs } = useContext(Data);
  const [text, setText] = useState("Forgeron Pixel");
  const [focus, setFocus] = useState(false);
  const [bold, setBold] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { cells, cols } = useMemo(() => shapeOf(text, bold), [text, bold]);
  const cell = Math.max(6, Math.min(16, Math.floor(980 / (cols + 2))));
  return (
    <section className="ft-hero">
      <div className="ft-hero-top">
        <Badge tone="info" dot>
          v{VERSION} · open source, OFL-1.1
        </Badge>
        <span className="fg-grow" />
        <Switch label="Bold" checked={bold} onChange={(e) => setBold(e.currentTarget.checked)} />
      </div>
      <div
        className="ft-hero-stage"
        onClick={() => input.current?.focus()}
        style={{ ["--cell" as string]: `${cell}px` }}
      >
        <svg
          className="ft-hero-svg"
          viewBox={`-1 0 ${cols + 3} ${ROWS}`}
          width={(cols + 3) * cell}
          height={ROWS * cell}
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          {GUIDES.map(([y]) => (
            <line
              key={y}
              x1={-1}
              x2={cols + 2}
              y1={y}
              y2={y}
              className={y === 9 ? "ft-guide ft-guide-base" : "ft-guide"}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <path d={pathOf(cells)} fill="currentColor" />
          {focus ? <rect className="ft-caret" x={cols + 1} y={2} width={1} height={7} /> : null}
        </svg>
        <ul className="ft-guide-labels" aria-hidden="true">
          {GUIDES.map(([y, name, units]) => (
            <li key={y} style={{ top: y * cell }}>
              <span>{name}</span>
              <Chip>{units}</Chip>
            </li>
          ))}
        </ul>
        <input
          ref={input}
          className="fg-visually-hidden"
          aria-label="Type in Forgeron Pixel"
          value={text}
          maxLength={40}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onChange={(e) => setText(e.currentTarget.value)}
        />
      </div>
      <div className="ft-hero-foot">
        <div className="fg-b-col ft-gap8">
          <p className="ft-hero-lead">
            Forgeron Pixel, the character typeface of Forgeron, with its fixed-width Mono and
            Forgeron Text for reading. Drawn on a 5-pixel grid, sharp at every tenth of a size, free
            under the Open Font License.
          </p>
          <span className="fg-faint ft-row ft-gap8">
            <Kbd>Click</Kbd> the drawing and type: it is the glyph table itself, not a picture.
          </span>
        </div>
        <div className="ft-row ft-gap8">
          <Button variant="primary" size="lg" onClick={onGet}>
            Get the fonts
          </Button>
          <Button size="lg" href="https://github.com/forgeronsh/font">
            GitHub
          </Button>
        </div>
      </div>
      <div className="ft-facts">
        {[
          ["Weights", "4", "Regular, Medium, Bold, Black"],
          ["Glyphs", String(glyphs), "Latin, French set, arrows, €"],
          ["Grid", "5 × 7", "Capitals 7 px, x-height 5 px"],
          ["Sharp at", "×10 px", "1 pixel = 0.1 em"],
          ["Licence", "OFL-1.1", "Free, commercial use included"],
        ].map(([l, v, h]) => (
          <figure key={l} className="fg-stat ft-fact">
            <figcaption className="fg-stat-label">{l}</figcaption>
            <p className="fg-stat-value">{v}</p>
            <p className="fg-stat-hint">{h}</p>
          </figure>
        ))}
      </div>
    </section>
  );
}

/* ---------- section head (the kit's marketing atoms) ---------- */

function Band({ n, name, meta }: { n: string; name: string; meta: string }) {
  return (
    <div className="fg-band ft-mono">
      <span>
        /{n} → {name}
      </span>
      <span>[ {meta} ]</span>
    </div>
  );
}
function Head({
  index,
  title,
  lead,
  aside,
}: {
  index: string;
  title: string;
  lead: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <header className="fg-sec-head">
      <div className="fg-sec-head-top">
        <span className="fg-sec-head-index">
          <PixelText text={index} />
        </span>
        <span className="fg-sec-head-meta">{aside}</span>
      </div>
      <div className="fg-sec-head-title">
        <Title size="h3">{title}</Title>
        <p className="fg-sec-lead">{lead}</p>
      </div>
    </header>
  );
}

/* ---------- tester ---------- */

function Tester({ text, setText }: { text: string; setText: (t: string) => void }) {
  const [family, setFamily] = useState<string>(FAMILIES[0].id);
  const [weight, setWeight] = useState("500");
  const [size, setSize] = useState(60);
  const [sharp, setSharp] = useState(true);
  const [upper, setUpper] = useState("as");
  const [surface, setSurface] = useState("paper");
  const isText = family === "text";
  const crisp = size % 10 === 0;
  const px = size / 10;
  return (
    <div className="ft-sec">
      <Head
        index="0.1"
        title="Type tester"
        lead="Write anything, in any of the three families. The pixel faces snap to multiples of ten so every pixel lands on a whole screen pixel; turn it off to see why it matters."
        aside={<span className="ft-mono">{text.length} chars</span>}
      />
      <div className="ft-tester fg-slab">
        <div className="ft-toolbar">
          <Segmented
            label="Family"
            value={family}
            onChange={setFamily}
            options={FAMILIES.map((f) => ({ value: f.id, label: f.name }))}
          />
          <Segmented
            label="Weight"
            value={weight}
            onChange={setWeight}
            options={WEIGHTS.map((w) => ({ value: w.value, label: w.name }))}
          />
          <div className="ft-size">
            <Slider
              label="Size"
              min={10}
              max={160}
              step={sharp ? 10 : 1}
              value={size}
              showValue
              formatValue={(v) => `${v} px`}
              onChange={(v) => setSize(typeof v === "number" ? v : v[0])}
              marks={[10, 40, 70, 100, 130, 160]}
            />
          </div>
          <Switch
            label="Sharp sizes only"
            checked={sharp}
            onChange={(e) => {
              const on = e.currentTarget.checked;
              setSharp(on);
              if (on) setSize(Math.max(10, Math.round(size / 10) * 10));
            }}
          />
          <Segmented
            label="Case"
            size="sm"
            value={upper}
            onChange={setUpper}
            options={[
              { value: "as", label: "Aa" },
              { value: "up", label: "AA" },
            ]}
          />
          <Segmented
            label="Surface"
            size="sm"
            value={surface}
            onChange={setSurface}
            options={[
              { value: "paper", label: "Paper" },
              { value: "ink", label: "Ink" },
              { value: "ember", label: "Ember" },
            ]}
          />
        </div>
        <textarea
          className={`ft-area ft-area-${surface}`}
          aria-label="Your text in Forgeron Pixel, Forgeron Pixel Mono or Forgeron Text"
          spellCheck={false}
          value={text}
          onChange={(e) => setText(e.currentTarget.value)}
          style={{
            fontFamily: FAMILIES.find((f) => f.id === family)?.css,
            fontWeight: Number(weight),
            fontSize: size,
            lineHeight: `${size * 1.3}px`,
            textTransform: upper === "up" ? "uppercase" : "none",
          }}
        />
        <div className="ft-tester-foot">
          <span className="ft-row ft-gap8">
            {PRESETS.map(([name, t]) => (
              <Button
                key={name}
                size="sm"
                variant={t === text ? "ink" : "ghost"}
                onClick={() => setText(t)}
              >
                {name}
              </Button>
            ))}
          </span>
          <span className="fg-grow" />
          <span className="ft-row ft-gap8 ft-mono fg-faint">
            <Led tone={isText || crisp ? "success" : "warning"} />
            {isText
              ? "Variable weight, any size"
              : crisp
                ? `Sharp · 1 pixel = ${px} px`
                : `Blurred · 1 pixel = ${px.toFixed(1)} px`}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------- weights ---------- */

function WeightFile({ i }: { i: number }) {
  const f = useFile(i);
  return (
    <Button size="sm" variant="ghost" href={f?.href} download>
      {f?.name}
    </Button>
  );
}

function Weights({ text }: { text: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const sample = text.trim() ? text.split("\n")[0]!.slice(0, 34) : "Forge, ship, repeat.";
  return (
    <div className="ft-sec">
      <Head
        index="0.2"
        title="Four weights"
        lead="Forgeron Pixel in Regular for small text and labels, Medium for the titles of the Forgeron kit, Bold and Black for display sizes. Each name is written in its own weight. Forgeron Pixel Mono has Regular and Bold; Forgeron Text is one variable file from 100 to 900."
        aside={<span className="ft-mono">400 · 500 · 700 · 900</span>}
      />
      <ul className="ft-weights">
        {WEIGHTS.map((w, i) => (
          <li
            key={w.value}
            className={hover && hover !== w.value ? "ft-weight ft-dim" : "ft-weight"}
            onMouseEnter={() => setHover(w.value)}
            onMouseLeave={() => setHover(null)}
          >
            <div className="fg-b-col ft-gap8 ft-weight-meta">
              <span className="ft-row ft-gap8">
                <b>{w.name}</b>
                <Chip>{w.value}</Chip>
              </span>
              <span className="fg-faint">{w.note}</span>
            </div>
            <span className="ft-weight-sample" style={{ fontWeight: Number(w.value) }}>
              {sample}
            </span>
            <WeightFile i={i} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- glyphs + inspector ---------- */

function Inspector({
  ch,
  bold,
  setBold,
}: {
  ch: string;
  bold: boolean;
  setBold: (b: boolean) => void;
}) {
  let g: Glyph = FORGERON_PIXEL[ch] ?? FORGERON_PIXEL[" "]!;
  if (bold) g = embolden(g);
  const w = g.rows[0]?.length ?? 3;
  const cols = w + 2;
  const cells: Array<[number, number]> = [];
  g.rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) if (row[c] === "#") cells.push([c + 1, g.top + r + 2]);
  });
  const cp = ch.codePointAt(0)!;
  return (
    <aside className="ft-inspector fg-slab">
      <div className="ft-row">
        <span className="ft-big-char" style={{ fontWeight: bold ? 700 : 400 }}>
          {ch === " " ? "␣" : ch}
        </span>
        <span className="fg-grow" />
        <Badge variant="outline">U+{cp.toString(16).toUpperCase().padStart(4, "0")}</Badge>
      </div>
      <svg
        className="ft-insp-svg"
        viewBox={`0 0 ${cols} ${ROWS}`}
        shapeRendering="crispEdges"
        aria-label={`Pixel grid of ${ch}`}
      >
        {Array.from({ length: cols * ROWS }, (_, i) => (
          <rect
            key={i}
            x={i % cols}
            y={Math.floor(i / cols)}
            width={1}
            height={1}
            className="ft-insp-cell"
          />
        ))}
        {cells.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} className="ft-insp-on" />
        ))}
        {GUIDES.map(([y]) => (
          <line
            key={y}
            x1={0}
            x2={cols}
            y1={y}
            y2={y}
            className={y === 9 ? "ft-guide ft-guide-base" : "ft-guide"}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <dl className="ft-insp-data">
        <dt>Width</dt>
        <dd>{w} px</dd>
        <dt>Advance</dt>
        <dd>
          {w + 1} px · {(w + 1) * 100} units
        </dd>
        <dt>Sits on</dt>
        <dd>{g.top === 0 ? "Cap height" : g.top === 2 ? "x-height" : "Accent line"}</dd>
        <dt>Pixels</dt>
        <dd>{cells.length}</dd>
      </dl>
      <div className="ft-row ft-gap8">
        <Switch
          label="Pixel bold"
          checked={bold}
          onChange={(e) => setBold(e.currentTarget.checked)}
        />
        <span className="fg-grow" />
        <Button size="sm" onClick={() => navigator.clipboard?.writeText(ch).catch(() => undefined)}>
          Copy
        </Button>
      </div>
    </aside>
  );
}

const KEY_STEP: Record<string, number> = {
  ArrowRight: 1,
  ArrowLeft: -1,
  ArrowDown: 10,
  ArrowUp: -10,
};

function Glyphs() {
  const [sel, setSel] = useState("g");
  const [bold, setBold] = useState(false);
  const move = (d: number) => {
    const i = CHARS.indexOf(sel);
    setSel(CHARS[(i + d + CHARS.length) % CHARS.length]!);
  };
  return (
    <div className="ft-sec">
      <Head
        index="0.3"
        title="Every glyph, every pixel"
        lead="Pick a character to see its grid, its guides and its numbers. Arrow keys walk through the set. The grid is read from the same table that draws the wordmark and the kit's indices."
        aside={<span className="ft-mono">{CHARS.length} characters</span>}
      />
      <div className="ft-glyphs">
        <div
          className="ft-glyph-groups"
          tabIndex={0}
          aria-label="Glyph set, arrow keys to move"
          onKeyDown={(e) => {
            const step = KEY_STEP[e.key];
            if (step === undefined) return;
            move(step);
            e.preventDefault();
          }}
        >
          {GROUPS.map(([name, test]) => {
            const set = CHARS.filter((c) => test(c));
            return (
              <div key={name} className="fg-b-col ft-gap8">
                <span className="ft-row ft-mono fg-faint">
                  {name}
                  <span className="fg-grow" />
                  {set.length}
                </span>
                <div className="ft-glyph-grid">
                  {set.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="ft-glyph"
                      aria-pressed={c === sel}
                      onClick={() => setSel(c)}
                      onMouseEnter={() => setSel(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <Inspector ch={sel} bold={bold} setBold={setBold} />
      </div>
    </div>
  );
}

/* ---------- sizes ---------- */

function Sizes() {
  return (
    <div className="ft-sec">
      <Head
        index="0.4"
        title="Sharp at every tenth"
        lead="One pixel of the face is a tenth of the size. At 10, 20, 30 px a pixel is 1, 2, 3 screen pixels; between them the edges fall across screen pixels and blur."
        aside={<span className="ft-mono">10 · 20 · 30 · 40 · 50 · 70</span>}
      />
      <ul className="ft-sizes">
        {[10, 20, 30, 40, 50, 70].map((s) => (
          <li key={s}>
            <Chip>{s} px</Chip>
            <span style={{ fontSize: s, lineHeight: `${s * 1.2}px` }}>Hammer and anvil</span>
          </li>
        ))}
        <li className="ft-blur">
          <Badge tone="warning">25 px</Badge>
          <span style={{ fontSize: 25, lineHeight: "30px" }}>Hammer and anvil</span>
          <span className="fg-faint">between two tenths: soft edges</span>
        </li>
      </ul>
    </div>
  );
}

/* ---------- comparison ---------- */

const FACES = FAMILIES;

function Compare({ text }: { text: string }) {
  const [mode, setMode] = useState("pair");
  const line = text.trim() ? text.split("\n")[0]!.slice(0, 40) : "Deploy succeeded";
  return (
    <div className="ft-sec">
      <Head
        index="0.5"
        title="Three families"
        lead="Forgeron Pixel is the character of the Forgeron kit, Forgeron Pixel Mono carries code and data, Forgeron Text carries the reading. See your line in the three, or the three working together."
        aside={
          <Segmented
            label="Comparison"
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              { value: "pair", label: "Together" },
              { value: "side", label: "Side by side" },
            ]}
          />
        }
      />
      {mode === "side" ? (
        <ul className="ft-compare">
          {FACES.map((f) => (
            <li key={f.id}>
              <div className="fg-b-col ft-gap8 ft-weight-meta">
                <b>{f.name}</b>
                <span className="fg-faint">{f.role}</span>
              </div>
              <span className="ft-compare-line" style={{ fontFamily: f.css }}>
                {line}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="ft-pair">
          <Card>
            <CardHeader>
              <Eyebrow>Hosting · Europe</Eyebrow>
              <CardTitle>
                <span className="ft-pair-title">{line}</span>
              </CardTitle>
              <CardDescription>
                Body in Forgeron Text: three apps answer from the Organization server, the nightly
                backup ran at 03:00 and kept 30 days.
              </CardDescription>
            </CardHeader>
            <CardContent className="fg-b-col ft-gap8">
              <CommandLine>stackforge deploy --org forgeronsh</CommandLine>
            </CardContent>
          </Card>
          <div className="ft-pair-legend">
            {FACES.map((f) => (
              <div key={f.id} className="ft-row ft-gap8">
                <span className="ft-swatch-letter" style={{ fontFamily: f.css }}>
                  Aa
                </span>
                <div className="fg-b-col">
                  <b>{f.name}</b>
                  <span className="fg-faint">{f.role}</span>
                </div>
              </div>
            ))}
            <div className="ft-inuse">
              <PixelText text="/0.5" className="ft-pfig" />
              <Badge tone="success" dot>
                Live
              </Badge>
              <Logo size={18} />
              <Chip active>MCP</Chip>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- install ---------- */

const CSS_SNIPPET = `@font-face {
  font-family: "Forgeron Pixel";
  src: url("/fonts/ForgeronPixel-Medium.otf") format("opentype");
  font-weight: 500;
  font-display: swap;
}
@font-face {
  font-family: "Forgeron Text";
  src: url("/fonts/ForgeronText[wght].woff2") format("woff2");
  font-weight: 100 900;
  font-display: swap;
}
h1 { font: 500 70px/1 "Forgeron Pixel"; }
body { font: 400 16px/1.5 "Forgeron Text"; }`;

const PACKAGE_SNIPPET = `@import "@forgeron/font/fonts.css";

h1 { font: 700 40px/1 "Forgeron Pixel"; }
body { font: 400 16px/1.5 "Forgeron Text"; }
code { font: 400 20px/1 "Forgeron Pixel Mono"; }`;

const RELEASE = "0.3.0";
const TARBALL = `https://github.com/forgeronsh/font/releases/download/v${RELEASE}/forgeron-font-${RELEASE}.tgz`;

function Install({ installRef }: { installRef: RefObject<HTMLDivElement | null> }) {
  const [tab, setTab] = useState("download");
  const { files, mono, text, archive } = useContext(Data);
  const downloads = [
    ...files.map((f, i) => ({
      f,
      family: FAMILIES[0].css,
      weight: Number(WEIGHTS[i]?.value ?? 400),
    })),
    ...mono.files.map((f) => ({
      f,
      family: FAMILIES[1].css,
      weight: f.name.includes("Bold") ? 700 : 400,
    })),
    ...text.files.map((f) => ({ f, family: FAMILIES[2].css, weight: 400 })),
  ];
  return (
    <div className="ft-sec" ref={installRef}>
      <Head
        index="0.6"
        title="Get it"
        lead="Download the files, serve them on the web, take them from the npm package, or draw the pixel face as SVG from code."
        aside={<span className="ft-mono">OTF · TTF · WOFF2 · SVG · npm tarball</span>}
      />
      <div className="ft-install">
        <Tabs
          label="How to install"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "download", label: "Download" },
            { id: "web", label: "On the web" },
            { id: "code", label: "From code" },
            { id: "kit", label: "Forgeron UI" },
          ]}
        >
          {tab === "download" ? (
            <div className="fg-b-col ft-gap12">
              {downloads.map(({ f, family, weight }) => (
                <div key={f.name} className="fg-slab ft-file">
                  <span className="ft-file-aa" style={{ fontFamily: family, fontWeight: weight }}>
                    Aa
                  </span>
                  <div className="fg-b-col">
                    <b>{f.name}</b>
                    <span className="fg-faint ft-mono">
                      {f.name.endsWith(".otf")
                        ? "OpenType"
                        : f.name.endsWith(".ttf")
                          ? "TrueType, variable"
                          : "WOFF2, variable"}{" "}
                      · {formatBytes(f.bytes)} · SHA-256 {f.sha256.slice(0, 8)}…{f.sha256.slice(-8)}
                    </span>
                  </div>
                  <span className="fg-grow" />
                  <Button size="sm" href={f.href} download>
                    Download
                  </Button>
                </div>
              ))}
              <div className="ft-row ft-gap8">
                <Button variant="primary" href={archive.href} download>
                  All the fonts, .zip
                </Button>
                <span className="fg-faint">{formatBytes(archive.bytes)}, with the licence.</span>
              </div>
            </div>
          ) : null}
          {tab === "web" ? (
            <div className="fg-b-col ft-gap12">
              <CopyBlock label="From the npm package" value={PACKAGE_SNIPPET} />
              <CopyBlock label="Or from files you serve yourself" value={CSS_SNIPPET} />
              <span className="fg-faint">
                Use sizes that are multiples of 10 px for the sharpest edges of the pixel faces.
              </span>
            </div>
          ) : null}
          {tab === "code" ? (
            <div className="fg-b-col ft-gap12">
              <CopyBlock
                label="Install the package (release tarball)"
                prefix="$"
                value={`bun add ${TARBALL}`}
              />
              <CopyBlock
                label="Draw text as SVG, no font loaded"
                value={`import { textSvg } from "@forgeron/font";\n\ntextSvg("Forgeron"); // <svg viewBox="0 0 … 7" fill="currentColor">`}
              />
              <span className="fg-faint">
                The package holds the font files with their stylesheet (fonts.css), the glyph table,
                measuring and pixel bold. On npm once trusted publishing is set up.
              </span>
            </div>
          ) : null}
          {tab === "kit" ? (
            <div className="fg-b-col ft-gap12">
              <CopyBlock
                label="Add the kit's styles from the registry"
                prefix="$"
                value="bunx shadcn@latest add @forgeron/forgeron-styles"
              />
              <CopyBlock
                label="Then use it"
                value={`<Title size="hero">Forge</Title>\n<PixelText text="/0.1" />\n.label { font-family: var(--font-pixel); }`}
              />
            </div>
          ) : null}
        </Tabs>
      </div>
    </div>
  );
}

/* ---------- licence ---------- */

function Licence() {
  const [open, setOpen] = useState(false);
  const can = [
    "Use it in apps, sites, print and logos, commercial work included",
    "Embed it in documents and software",
    "Change it and share your version",
    "Bundle it with something you sell",
  ];
  const cannot = [
    "Sell the font files on their own",
    "Ship a changed version under a licence other than the OFL",
  ];
  return (
    <div className="ft-sec">
      <Head
        index="0.7"
        title="Free, under the Open Font License"
        lead="SIL Open Font License 1.1, © 2026 forgeron.sh. The usual licence of open fonts: IBM Plex, most of Google Fonts."
        aside={<Badge tone="success">OFL-1.1</Badge>}
      />
      <div className="ft-licence">
        <Card>
          <CardHeader>
            <CardTitle>You can</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="ft-list">
              {can.map((c) => (
                <li key={c}>
                  <Led tone="success" />
                  {c}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>You cannot</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="ft-list">
              {cannot.map((c) => (
                <li key={c}>
                  <Led tone="danger" />
                  {c}
                </li>
              ))}
            </ul>
            <div className="ft-row ft-gap8 ft-licence-act">
              <Button size="sm" onClick={() => setOpen(true)}>
                Read the licence
              </Button>
              <Button size="sm" variant="ghost" href="https://openfontlicense.org">
                openfontlicense.org
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      {open ? (
        <Dialog
          title="SIL Open Font License 1.1"
          description="Copyright 2026 forgeron.sh. Forgeron Text is a modified version of Geist (Vercel, basement.studio), renamed. No Reserved Font Name."
          onClose={() => setOpen(false)}
          footer={
            <Button variant="primary" onClick={() => setOpen(false)}>
              Close
            </Button>
          }
        >
          <p className="ft-legal">
            PREAMBLE. The goals of the Open Font License (OFL) are to stimulate worldwide
            development of collaborative font projects, to support the font creation efforts of
            academic and linguistic communities, and to provide a free and open framework in which
            fonts may be shared and improved in partnership with others. The OFL allows the licensed
            fonts to be used, studied, modified and redistributed freely as long as they are not
            sold by themselves. (The full text ships with every download and lives at /OFL.txt.)
          </p>
        </Dialog>
      ) : null}
    </div>
  );
}

/* ---------- the site ---------- */

const NAV = [
  ["tester", "Tester"],
  ["weights", "Weights"],
  ["glyphs", "Glyphs"],
  ["compare", "Families"],
  ["install", "Install"],
  ["licence", "Licence"],
] as const;

export function FontSite({ data }: { data: SiteData }) {
  const [text, setText] = useState(PRESETS[0]![1]);
  const installRef = useRef<HTMLDivElement>(null);
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const [here, setHere] = useState("");
  const el = (id: string) => (id === "install" ? installRef.current : refs.current[id]);
  const go = (id: string) =>
    el(id)?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  useEffect(() => {
    const on = () => {
      let cur = "";
      for (const [id] of NAV) {
        const e = el(id);
        if (e && e.getBoundingClientRect().top <= 140) cur = id;
      }
      setHere(cur);
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  const mark = (id: string) => (e: HTMLElement | null) => {
    refs.current[id] = e;
  };
  return (
    <Data.Provider value={data}>
      <div className="ft-site">
        <nav className="ft-nav" aria-label="Sections">
          <a className="ft-row ft-gap8 ft-brand" href="#top" aria-label="forgeron / font">
            <Logo size={20} />
            <span className="ft-slash" aria-hidden="true">
              /
            </span>
            <PixelText text="font" className="ft-brand-word" label="font" />
          </a>
          <span className="ft-row ft-gap4 ft-navlinks">
            {NAV.map(([id, label]) => (
              <Button
                key={id}
                size="sm"
                variant="ghost"
                aria-current={here === id ? "true" : undefined}
                onClick={() => go(id)}
              >
                {label}
              </Button>
            ))}
          </span>
          <Button size="sm" variant="primary" onClick={() => go("install")}>
            Download
          </Button>
        </nav>
        <div className="fg-rail ft-rail" id="top">
          <Hero onGet={() => go("install")} />
          <Band n="0.1" name="Tester" meta="type anything" />
          <section ref={mark("tester")}>
            <Tester text={text} setText={setText} />
          </section>
          <Band n="0.2" name="Weights" meta="Regular · Medium · Bold · Black" />
          <section ref={mark("weights")}>
            <Weights text={text} />
          </section>
          <Band n="0.3" name="Glyphs" meta={`${CHARS.length} characters`} />
          <section ref={mark("glyphs")}>
            <Glyphs />
            <Sizes />
          </section>
          <Band n="0.5" name="Compare" meta="Pixel · Pixel Mono · Text" />
          <section ref={mark("compare")}>
            <Compare text={text} />
          </section>
          <Band n="0.6" name="Install" meta="OTF · CSS · npm · kit" />
          <section>
            <Install installRef={installRef} />
          </section>
          <Band n="0.7" name="Licence" meta="OFL-1.1" />
          <section ref={mark("licence")}>
            <Licence />
          </section>
          <footer className="ft-footer">
            <Logo size={20} />
            <span className="fg-faint">Forgeron Pixel {data.version} · © 2026 forgeron.sh</span>
            <span className="fg-grow" />
            <Button size="sm" variant="ghost" href="https://github.com/forgeronsh/font">
              Source
            </Button>
            <Button size="sm" variant="ghost" href="https://ui.forgeron.sh">
              Forgeron UI
            </Button>
          </footer>
        </div>
      </div>
    </Data.Provider>
  );
}
