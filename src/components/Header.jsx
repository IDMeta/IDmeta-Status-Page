import logo from "@/assets/idmeta-logo.png";

export default function Header() {
  return (
    <header className="mx-auto max-w-7xl flex items-center justify-between px-6 py-12">
      <span>
        <img src={logo} alt="IDmeta" className="h-10 w-auto" />
      </span>

      <a
        href="mailto:support@idmetagroup.com?subject=Status%20updates"
        className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium uppercase tracking-widest text-white shadow-sm hover:opacity-90"
      >
        Subscribe 
      </a>
    </header>
  );
}