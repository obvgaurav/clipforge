import { Mail, User } from "lucide-react";

export function Footer() {
  return (
    <footer className="mx-auto mt-8 grid w-full max-w-3xl gap-4 sm:grid-cols-2">
      <section className="rounded-xl border border-white/10 bg-zinc-900/70 p-5 shadow-lg backdrop-blur-xl transition-transform duration-300 hover:-translate-y-1">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-400">Developer</h3>
        <ul className="space-y-2 text-sm text-zinc-300">
          <li className="flex items-center gap-2"><User className="size-4 text-zinc-400" /> Gaurav Chandola</li>
          <li className="flex items-center gap-2"><Mail className="size-4 text-zinc-400" /><a className="hover:underline" href="mailto:obvgaurav@gmail.com">obvgaurav@gmail.com</a></li>
          <li><a className="text-zinc-300 hover:underline" href="https://x.com/Kannnego" target="_blank" rel="noreferrer">@Kannnego</a></li>
        </ul>
      </section>
      <section className="rounded-xl border border-white/10 bg-zinc-900/70 p-5 shadow-lg backdrop-blur-xl transition-transform duration-300 hover:-translate-y-1">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-400">About ClipForge</h3>
        <p className="text-sm text-zinc-300">A simple video utility, built with care. Only process content you own or have permission to use.</p>
      </section>
    </footer>
  );
}
