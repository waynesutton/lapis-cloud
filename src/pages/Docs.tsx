import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useConvexAuth } from "convex/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Menu,
  Search,
  X,
} from "lucide-react";
import { DocArticle } from "./DocArticle";
import "./docs.css";

const sources = import.meta.glob<string>("../../docs/cloud/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
});
const source = (id: string) => sources["../../docs/cloud/" + id + ".md"];
const url = (id: string) => (id === "index" ? "/docs" : "/docs/" + id);
const groups = source("index")
  .split("\n## ")
  .slice(1)
  .map((section) => {
    const [group, ...lines] = section.split("\n");
    return {
      group,
      ids: lines.flatMap(
        (line) => line.match(/\(\/docs\/([\w-]+)\)/)?.slice(1) ?? [],
      ),
    };
  });
const ids = ["index", ...groups.flatMap((g) => g.ids)];
// Keep the sidebar shortcut separate from the guide reading order.
const pamir = groups.find((group) => group.ids.includes("official-docs"));
const guideGroups = groups.filter((group) => group !== pamir);
const pages = ids.map((id) => {
  const [heading, summary] = source(id).split("\n\n", 2);
  return {
    id,
    title: heading.slice(2),
    summary,
    body: source(id).slice(heading.length + summary.length + 4),
    group: groups.find((g) => g.ids.includes(id))?.group,
  };
});
const title = (id: string) => pages[ids.indexOf(id)].title;
const frame = (id: string) => "/docs/screens/" + id + "-1.png";
const featured = ["weather", "nowplaying", "flight", "pomodoro", "charts"];
const screens = groups.filter((g) =>
  ["Foundations", "Components", "Screens"].includes(g.group),
);

function Start() {
  const [pos, setPos] = useState(0);
  const id = featured[pos];
  return (
    <>
      <div className="doc-start">
        <div>
          <h2>Back up your Lapis One</h2>
          {groups[0].ids.map((key) => (
            <Link key={key} to={url(key)}>
              {title(key)}
              <ArrowRight size={17} />
            </Link>
          ))}
        </div>
        <div className="doc-device">
          <Link to={url(id)}>
            <img width={400} height={240} src={frame(id)} alt={title(id)} />
          </Link>
          <div>
            <button
              aria-label="Previous screen"
              onClick={() =>
                setPos((pos + featured.length - 1) % featured.length)
              }
            >
              <ChevronLeft size={18} />
            </button>
            <Link aria-live="polite" to={url(id)}>
              {title(id)}
            </Link>
            <button
              aria-label="Next screen"
              onClick={() => setPos((pos + 1) % featured.length)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
      <div className="doc-line">
        <h2>Build a screen app</h2>
        <Link to="/docs/gallery">
          UI gallery <ArrowRight size={16} />
        </Link>
      </div>
      <p>
        Start with a 400 × 240 screen. Compare the pixel previews, then copy a
        Python or Rust example.
      </p>
      <Tiles items={["display", "buttons", "kpi"]} />
      <div className="doc-links">
        {["playbook", "skeleton", "protocol", "official-docs"].map((key) => (
          <Link key={key} to={url(key)}>
            {title(key)} <ArrowRight size={16} />
          </Link>
        ))}
      </div>
    </>
  );
}
function Tiles({ items }: { items: string[] }) {
  return (
    <div className="doc-tiles">
      {items.map((id) => (
        <Link to={url(id)} key={id}>
          <img width={400} height={240} loading="lazy" src={frame(id)} alt="" />
          {title(id)}
        </Link>
      ))}
    </div>
  );
}

export default function Docs() {
  const { pathname } = useLocation();
  const { isAuthenticated } = useConvexAuth();
  const slug = pathname.replace(/^\/docs\/?/, "").replace(/\/$/, "") || "index";
  const index = ids.indexOf(slug);
  const page = pages[index];
  const [filter, setFilter] = useState("");
  const [open, setOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const query = filter.trim().toLowerCase();
  const results = query
    ? pages
        .filter((p) =>
          [p.title, p.group, p.summary, p.body]
            .join(" ")
            .toLowerCase()
            .includes(query),
        )
        .sort(
          (a, b) =>
            Number(b.title.toLowerCase().includes(query)) -
            Number(a.title.toLowerCase().includes(query)),
        )
    : [];
  function close() {
    setOpen(false);
    setFilter("");
  }
  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
    document.title = (page?.title ?? "Page not found") + " | Lapis Cloud";
    const canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    const home = canonical?.href;
    if (canonical && home) canonical.href = new URL(pathname, home).href;
    return () => {
      document.title = "Lapis Cloud";
      if (canonical && home) canonical.href = home;
    };
  }, [pathname, page]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") {
        close();
        search.current?.blur();
        if (open) menu.current?.focus();
      }
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        document.activeElement !== search.current
      ) {
        e.preventDefault();
        if (menu.current?.offsetWidth) setOpen(true);
        requestAnimationFrame(() => search.current?.focus());
      }
    }
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [open]);
  useEffect(() => {
    const list = nav.current;
    if (!list) return;
    const active = list.querySelector('[aria-current="page"]');
    if (query) list.scrollTop = 0;
    else if (active) {
      const item = active.getBoundingClientRect(),
        bounds = list.getBoundingClientRect();
      if (item.top < bounds.top || item.bottom > bounds.bottom)
        list.scrollTop += item.top - bounds.top - 60;
    }
  }, [slug, query, open]);
  const item = (id: string) => (
    <Link
      key={id}
      to={url(id)}
      aria-current={slug === id ? "page" : undefined}
      onClick={close}
    >
      {title(id)}
    </Link>
  );
  const raw = slug === "index" ? "/docs.md" : url(slug) + ".md";
  return (
    <div className="cloud">
      <header>
        <div>
          <Link className="doc-logo" to="/">
            Lapis <span>Cloud</span>
          </Link>
          <Link className="doc-home" to="/docs" onClick={close}>
            Cloud docs
          </Link>
          <a className="doc-official" href="https://docs.pamir.ai/">
            Official Pamir docs <ArrowUpRight size={15} />
          </a>
          <Link className="doc-login" to={isAuthenticated ? "/" : "/signin"}>
            {isAuthenticated ? "Dashboard" : "Log in"}
          </Link>
          <button
            className="doc-menu"
            ref={menu}
            aria-label="Browse docs"
            aria-expanded={open}
            aria-controls="doc-nav"
            onClick={() => (open ? close() : setOpen(true))}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <div className="doc-layout">
        <aside id="doc-nav" className={open ? "visible" : ""}>
          <label>
            <Search size={16} />
            <input
              ref={search}
              aria-label="Search docs"
              type="search"
              placeholder="Search docs"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            <kbd>/</kbd>
          </label>
          {!query && pamir && (
            <nav className="doc-pamir" aria-label={pamir.group}>
              <small>{pamir.group}</small>
              {pamir.ids.map(item)}
            </nav>
          )}
          <nav ref={nav} aria-label="Cloud docs">
            {query ? (
              <>
                <small role="status">
                  {results.length
                    ? results.length + " results"
                    : "No results. Try storage or Python."}
                </small>
                {results.map((p) => item(p.id))}
              </>
            ) : (
              <>
                {item("index")}
                {guideGroups.map(({ group, ids }) => (
                  <section key={group}>
                    <small>{group}</small>
                    {ids.map(item)}
                  </section>
                ))}
              </>
            )}
          </nav>
        </aside>
        <main>
          {!page ? (
            <>
              <h1>Page not found</h1>
              <Link to="/docs">Browse Cloud docs</Link>
            </>
          ) : (
            <article key={slug}>
              <div className="doc-line doc-meta">
                <span>{page.group ?? "Open source community project"}</span>
                <a href={raw}>
                  <FileDown size={15} /> Markdown
                </a>
              </div>
              <h1>{page.title}</h1>
              <div className="doc-lede">
                <DocArticle body={page.summary} />
              </div>
              {slug === "index" ? (
                <Start />
              ) : slug === "gallery" ? (
                screens.map((g) => (
                  <section key={g.group}>
                    <h2>{g.group}</h2>
                    <Tiles items={g.ids} />
                  </section>
                ))
              ) : (
                <>
                  {screens.some((g) => g.ids.includes(slug)) && (
                    <Link className="doc-back" to="/docs/gallery">
                      <ArrowLeft size={15} /> UI gallery · Simulated display
                    </Link>
                  )}
                  <DocArticle body={page.body} />
                </>
              )}
              {index > 0 && (
                <footer>
                  <Link to={url(ids[index - 1])}>
                    <ArrowLeft size={16} />
                    {title(ids[index - 1])}
                  </Link>
                  {pages[index + 1] && (
                    <Link to={url(ids[index + 1])}>
                      {pages[index + 1].title}
                      <ArrowRight size={16} />
                    </Link>
                  )}
                </footer>
              )}
            </article>
          )}
        </main>
      </div>
    </div>
  );
}
