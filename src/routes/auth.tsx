import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Camera, Lock, Mic, Printer, Search, Share2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { DESTINATION_KEY, safeDestination, pageMeta } from "@/lib/sharing";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>) => ({ redirect: safeDestination(search["redirect"]) }),
  head: () => ({ meta: pageMeta("Entrar · Muda Fácil", "Inicia sesión o crea tu cuenta para organizar tu mudanza y acceder a cajas compartidas.") }),
  component: AuthPage,
});

const FEATURES = [
  {
    icon: Mic,
    title: "Dicta los objetos",
    body: "Di «sartén y libro y cargador» y la app los anota uno por uno, con su cantidad.",
  },
  {
    icon: Camera,
    title: "Fotos de caja y de objeto",
    body: "Guarda cómo estaba colocado cada cosa para dejarla igual en la casa nueva.",
  },
  {
    icon: Search,
    title: "Busca en un segundo",
    body: "Escribe «cargador» y te dice en qué caja está, de qué habitación viene y dónde está ahora.",
  },
  {
    icon: Printer,
    title: "Exporta o imprime",
    body: "Descarga un CSV para Excel o imprime una hoja limpia, caja por caja, con casillas.",
  },
  {
    icon: Share2,
    title: "Comparte la caja que elijas",
    body: "Da acceso a quien tú decidas, solo para ver, comentar o editar. Si no compartes nada, nadie más puede ver tus cajas.",
  },
];

function AuthPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const destination = () => safeDestination(search.redirect !== "/cajas" ? search.redirect : sessionStorage.getItem(DESTINATION_KEY));
  const continueToBox = () => { const to = destination(); sessionStorage.removeItem(DESTINATION_KEY); void navigate({ to, replace: true }); };
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) continueToBox(); });
  }, [navigate, search.redirect]);

  async function submit(e: React.FormEvent) {
    sessionStorage.setItem(DESTINATION_KEY, destination());
    e.preventDefault();
    setBusy(true);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) { toast.error("Email o contraseña incorrectos"); return; }
      continueToBox();
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth?redirect=${encodeURIComponent(destination())}` } });
      setBusy(false);
      if (error) { toast.error(error.message); return; }
      if (data.session) continueToBox();
      else setSent(true);
    }
  }

  async function signInWithGoogle() {
    sessionStorage.setItem(DESTINATION_KEY, destination());
    setGoogleBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: `${window.location.origin}/auth`,
    });
    setGoogleBusy(false);
    if (result.error) { toast.error("No se pudo iniciar sesión con Google"); return; }
    if (result.redirected) return;
    continueToBox();
  }

  return (
    <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 content-center items-start gap-6 px-5 py-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-x-12 md:px-8 md:py-12 lg:gap-x-20">
      <img src="/icon-192.png" alt="Caja de mudanza de Muda Fácil" width={96} height={96} fetchPriority="high" className="mx-auto h-24 w-24 rounded-2xl md:col-span-2 md:row-start-1" />
      <section className="min-w-0 md:contents" aria-label="Información de Muda Fácil">
      <div className="mb-6 md:col-start-1 md:row-start-2 md:mb-0">
        <span className="stamp mb-4 inline-block">Este lado arriba ↑</span>
        <h1 className="font-display text-5xl font-extrabold leading-[0.95]">Mudanza<br />en cajas</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Sabe qué hay en cada caja. Tu inventario es privado: tú eliges qué cajas compartir.
        </p>
      </div>

      <div className="box-card mb-6 md:col-start-1 md:row-start-3 md:mb-0">
        <p className="mb-3 flex items-center gap-2 font-display text-xl font-extrabold">
          <Sparkles className="h-5 w-5 text-primary" /> Qué hace la app
        </p>
        <p className="mb-4 text-base text-muted-foreground">
          Apuntas qué metes en cada caja de la mudanza, con su número, su habitación y fotos.
          Al desembalar, tachas lo que ya has sacado.
        </p>
        <ul className="space-y-4">
          {FEATURES.map((f) => (
            <li key={f.title} className="flex gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-foreground bg-secondary">
                <f.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-lg font-extrabold leading-tight">{f.title}</p>
                <p className="mt-0.5 text-base leading-snug text-muted-foreground">{f.body}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-start gap-2 border-t-2 border-foreground pt-3 text-base font-semibold">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          Tu espacio es privado: nadie tiene acceso a tus cajas si tú no se lo das. Solo las ven las personas con las que decides compartirlas, y puedes quitarles el acceso cuando quieras.
        </p>
      </div>

      </section>

      <section className="w-full min-w-0 md:contents" aria-labelledby="auth-heading">
      <div className="mb-5 md:col-start-2 md:row-start-2 md:mb-0 md:self-end">
      <h2 id="auth-heading" className="font-display text-3xl font-extrabold">{sent ? "Confirma tu cuenta" : mode === "login" ? "Entra en Muda Fácil" : "Crea tu cuenta"}</h2>
      {search.redirect !== "/cajas" && <p className="mb-4 font-semibold">Entra con el correo autorizado para abrir la caja compartida.</p>}
      </div>
      <div className="min-w-0 md:col-start-2 md:row-start-3">
      {sent ? (
        <div className="box-card">
          <p className="text-lg font-semibold">Revisa tu correo</p>
          <p className="mt-1 text-muted-foreground">Te hemos enviado un enlace para confirmar tu cuenta en {email}.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="box-card space-y-4">
          <div>
            <label className="field-label" htmlFor="email">Email</label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
          </div>
          <div>
            <label className="field-label" htmlFor="pw">Contraseña</label>
            <input id="pw" type="password" required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
          </div>
          <button disabled={busy} className="btn-primary w-full">{busy ? "Un momento…" : mode === "login" ? "Entrar" : "Crear cuenta"}</button>
          <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="w-full py-2 text-center font-semibold underline">
            {mode === "login" ? "¿No tienes cuenta? Regístrate" : "¿Ya tienes cuenta? Entra"}
          </button>
          <div className="flex items-center gap-3 py-1">
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">o</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <button type="button" disabled={googleBusy} onClick={signInWithGoogle} className="btn-secondary flex w-full items-center justify-center gap-3 py-3">
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
              <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2a7 7 0 0 1-6.6-4.8H1.4v3.1A12 12 0 0 0 12 24Z" />
              <path fill="#FBBC05" d="M5.4 14.5a7.2 7.2 0 0 1 0-4.9V6.5H1.4a12 12 0 0 0 0 10.9l4-3Z" />
              <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8L20 3.2A12 12 0 0 0 1.4 6.5l4 3.1A7 7 0 0 1 12 4.8Z" />
            </svg>
            {googleBusy ? "Un momento…" : "Continuar con Google"}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Gratis, sin anuncios. Se puede instalar en la pantalla de inicio del móvil.
      </p>
      </div>
      </section>
    </div>
  );
}
