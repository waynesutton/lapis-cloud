import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  Activity,
  BookOpen,
  FileText,
  GalleryHorizontalEnd,
  CalendarClock,
  CalendarRange,
  ExternalLink,
  FolderTree,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Menu,
  MessagesSquare,
  Monitor,
  Plug,
  Send,
  Settings,
  PanelLeft,
  Search,
  X,
} from "lucide-react";
import { GALLERY_URL } from "../lib/siteConfig";
import { useTheme, type ThemePref } from "../lib/theme";
import { QueryBoundary } from "./QueryBoundary";
import { TooltipLayer } from "./Tooltip";

const SECTIONS = [
  {
    label: "Backup",
    links: [
      { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/chats", label: "Chats", icon: MessagesSquare },
      { to: "/weekly", label: "Weekly summary", icon: CalendarRange },
      { to: "/files", label: "Files", icon: FolderTree },
    ],
  },
  {
    label: "Device",
    links: [
      { to: "/tasks", label: "Scheduled tasks", icon: CalendarClock },
      { to: "/device", label: "Snapshots", icon: Monitor },
      { to: "/connectors", label: "Connectors", icon: Plug },
      { to: "/devices", label: "Devices & tokens", icon: HardDrive },
      { to: "/sync-log", label: "Sync log", icon: Activity },
    ],
  },
  {
    label: "Account",
    links: [
      { to: "/settings", label: "Settings", icon: Settings },
      { to: "/guide", label: "Setup guide", icon: BookOpen },
      { to: "/docs", label: "Cloud docs", icon: FileText, end: true },
      { to: "/docs/gallery", label: "UI gallery", icon: GalleryHorizontalEnd },
      ...(GALLERY_URL ? [{ href: GALLERY_URL, label: "More resources", icon: ExternalLink }] : []),
    ],
  },
];

export function ThemeToggle() {
  const { pref, setPref } = useTheme();
  const opts: ThemePref[] = ["system", "light", "dark"];
  return (
    <div className="seg" role="group" aria-label="Theme">
      {opts.map((o) => (
        <button key={o} type="button" aria-pressed={pref === o} onClick={() => setPref(o)}>
          {o[0].toUpperCase() + o.slice(1)}
        </button>
      ))}
    </div>
  );
}

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Lapis Cloud overview">
      <span className="brand-name">
        Lapis <span>Cloud</span>
      </span>
    </Link>
  );
}

function ChatSearch() {
  return (
    <Link className="icon-btn" to="/chats#chat-search" aria-label="Search chats" data-tip="Search chats">
      <Search size={18} />
    </Link>
  );
}

type NavigationProps = { email: string; close?: () => void; collapsed?: boolean; toggle?: () => void };

function Navigation({ email, close, collapsed, toggle }: NavigationProps) {
  const { signOut } = useAuthActions();
  const panelAction = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <>
      <div className="sidebar-head">
        <Brand />
        <ChatSearch />
        {close ? (
          <button className="icon-btn" onClick={close} aria-label="Close menu">
            <X size={18} />
          </button>
        ) : (
          <button
            className="icon-btn rail-toggle"
            onClick={toggle}
            aria-label={panelAction}
            data-tip={panelAction}
            aria-expanded={!collapsed}
          >
            <PanelLeft size={18} />
          </button>
        )}
      </div>
      <nav aria-label="Main navigation">
        <NavLink to="/send" className="btn primary send-link" data-tip={collapsed ? "Send to Lapis" : undefined} aria-label="Send to Lapis">
          <Send size={18} />
          <span>Send to Lapis</span>
        </NavLink>
        {SECTIONS.map((s) => (
          <div className="nav-group" key={s.label}>
            <div className="nav-label">{s.label}</div>
            <div className="nav">
              {s.links.map((l) => {
                const content = (
                  <>
                    <l.icon size={18} aria-hidden="true" />
                    <span>{l.label}</span>
                  </>
                );
                return "href" in l && l.href ? (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={close}
                    aria-label={l.label}
                    data-tip={collapsed ? l.label : undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {content}
                  </a>
                ) : (
                  <NavLink key={l.to} to={l.to!} aria-label={l.label} data-tip={collapsed ? l.label : undefined} end={"end" in l ? l.end : false}>
                    {content}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="sidebar-foot">
        <ThemeToggle />
        <div className="account-row">
          <span className="avatar" aria-hidden="true">
            {email.slice(0, 1).toUpperCase()}
          </span>
          <span className="who" data-tip={email}>
            {email}
          </span>
          <button className="icon-btn" aria-label="Sign out" data-tip="Sign out" onClick={() => void signOut()}>
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </>
  );
}

export function Layout({ email }: { email: string }) {
  const [collapsed, setCollapsed] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const location = useLocation();

  // A modal drawer keeps keyboard focus out of the page behind it.
  useEffect(() => {
    drawer.current?.close();
    if (location.hash === "#device") document.getElementById("device")?.scrollIntoView();
    if (location.hash === "#chat-search") document.getElementById("chat-search")?.focus();
  }, [location.key, location.hash]);
  useEffect(() => {
    const desktop = matchMedia("(min-width: 941px)");
    const close = () => {
      if (desktop.matches) drawer.current?.close();
    };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);

  return (
    <div className="shell" data-collapsed={collapsed}>
      <aside className="sidebar" aria-label="Main navigation" data-tip-side={collapsed ? "right" : undefined}>
        <Navigation email={email} collapsed={collapsed} toggle={() => setCollapsed(!collapsed)} />
      </aside>
      <dialog
        className="drawer"
        aria-label="Main navigation"
        ref={drawer}
        onClick={(event) => {
          if (event.target === event.currentTarget) drawer.current?.close();
        }}
      >
        <div className="sidebar">
          <Navigation email={email} close={() => drawer.current?.close()} />
        </div>
      </dialog>
      <div className="main">
        <div className="topbar">
          <button
            className="icon-btn"
            onClick={() => drawer.current?.showModal()}
            aria-label="Open menu"
            aria-haspopup="dialog"
          >
            <Menu size={20} />
          </button>
          <Brand />
          <ChatSearch />
        </div>
        <main className="content" id="main">
          <QueryBoundary key={location.pathname}>
            <Outlet />
          </QueryBoundary>
        </main>
      </div>
      <TooltipLayer />
    </div>
  );
}
