import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import type { User } from "@supabase/supabase-js";
import {
  ArrowLeft,
  CircleAlert,
  ImagePlus,
  Leaf,
  LogOut,
  PackagePlus,
  Pencil,
  QrCode,
  Save,
  Settings2,
  UserRound,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { naturePillars } from "@/lib/store-content";
import { publicStoreQueryOptions } from "@/lib/store-query";
import { formatRupees, isValidUpiId, rupeesToPaise } from "@/lib/upi";

type StoreProduct = Tables<"products">;
type StoreSettings = Tables<"store_settings"> | null;
type UserProfile = Pick<Tables<"profiles">, "display_name" | "avatar_url">;

type AdminSnapshot = {
  isAdmin: boolean;
  products: StoreProduct[];
  settings: StoreSettings;
  profile: UserProfile | null;
};

async function readAdminSnapshot(user: User): Promise<AdminSnapshot> {
  const { error: bootstrapError } = await supabase.rpc("register_initial_store_admin");
  if (bootstrapError) throw bootstrapError;

  const { data: roles, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);

  if (roleError) throw roleError;
  const isAdmin = roles?.some((item) => item.role === "admin") ?? false;
  if (!isAdmin) return { isAdmin: false, products: [], settings: null, profile: null };

  const [productsResult, settingsResult, profileResult] = await Promise.all([
    supabase.from("products").select("*").order("created_at", { ascending: false }),
    supabase.from("store_settings").select("*").eq("id", "main").maybeSingle(),
    supabase.from("profiles").select("display_name, avatar_url").eq("id", user.id).maybeSingle(),
  ]);

  if (productsResult.error) throw productsResult.error;
  if (settingsResult.error) throw settingsResult.error;
  if (profileResult.error) throw profileResult.error;

  return {
    isAdmin: true,
    products: productsResult.data ?? [],
    settings: settingsResult.data,
    profile: profileResult.data,
  };
}

type AdminStatus = "loading" | "signed-out" | "admin" | "denied" | "error";
type AdminTab = "catalog" | "payments" | "profile";

export function StoreAdmin() {
  const [status, setStatus] = useState<AdminStatus>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<AdminTab>("catalog");
  const [working, setWorking] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const loadAccount = useCallback(async (account: User) => {
    setStatus("loading");
    setUser(account);
    setErrorMessage("");
    setNotice("");
    try {
      const snapshot = await readAdminSnapshot(account);
      if (!snapshot.isAdmin) {
        setStatus("denied");
        return;
      }
      setProducts(snapshot.products);
      setSettings(snapshot.settings);
      setProfile(snapshot.profile);
      setStatus("admin");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "The store could not be loaded.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (!active) return;
        if (sessionError) throw sessionError;
        if (!sessionData.session) {
          setStatus("signed-out");
          return;
        }

        const { data, error } = await supabase.auth.getUser();
        if (!active) return;
        if (error) throw error;
        if (!data.user) {
          setStatus("signed-out");
          return;
        }
        await loadAccount(data.user);
      } catch (error) {
        if (!active) return;
        setErrorMessage(error instanceof Error ? error.message : "The store could not be loaded.");
        setStatus("error");
      }
    })();
    return () => {
      active = false;
    };
  }, [loadAccount]);

  async function signOut() {
    setWorking(true);
    const { error } = await supabase.auth.signOut();
    setWorking(false);
    if (error) {
      setErrorMessage(error.message);
      return;
    }
    setUser(null);
    setStatus("signed-out");
    setProducts([]);
    setSettings(null);
    setProfile(null);
  }

  async function startSocialSignIn(provider: "google" | "lovable") {
    setWorking(true);
    setErrorMessage("");
    window.sessionStorage.setItem("tuli-admin-return-path", "/admin");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) {
        window.sessionStorage.removeItem("tuli-admin-return-path");
        setErrorMessage(result.error.message);
        setWorking(false);
        return;
      }
      if (!result.redirected) {
        window.sessionStorage.removeItem("tuli-admin-return-path");
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (data.user) await loadAccount(data.user);
        else await navigate({ to: "/admin" });
        setWorking(false);
      }
    } catch (error) {
      window.sessionStorage.removeItem("tuli-admin-return-path");
      setErrorMessage(error instanceof Error ? error.message : "Sign-in could not be started.");
      setWorking(false);
    }
  }

  async function handleEmailSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const displayName = String(formData.get("displayName") ?? "").trim();
    const mode = String(formData.get("mode") ?? "signin");
    setWorking(true);
    setErrorMessage("");
    setNotice("");

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: displayName },
          },
        });
        if (error) throw error;
        if (data.session && data.user) {
          await loadAccount(data.user);
        } else {
          setNotice("Check your email to confirm this account before continuing.");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.user) await loadAccount(data.user);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Sign-in could not be completed.");
    } finally {
      setWorking(false);
    }
  }

  function invalidatePublicStore() {
    void queryClient.invalidateQueries({ queryKey: publicStoreQueryOptions.queryKey });
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-full bg-leaf/10 text-leaf">
              <Leaf className="size-6" />
            </span>
            <span className="font-display text-xl font-semibold text-primary">Tuli Nature</span>
          </Link>
          <div className="flex items-center gap-2">
            {status === "admin" ? (
              <Button type="button" variant="outline" size="sm" onClick={() => void signOut()} disabled={working}>
                <LogOut /> Sign out
              </Button>
            ) : null}
            <Button asChild variant="ghost" size="sm">
              <Link to="/"><ArrowLeft /> <span className="hidden sm:inline">Back to store</span></Link>
            </Button>
          </div>
        </div>
      </header>

      {status === "loading" ? (
        <section className="mx-auto flex min-h-[65vh] max-w-7xl items-center justify-center px-4 py-12">
          <p className="text-sm font-medium text-muted-foreground">Opening the store desk…</p>
        </section>
      ) : null}

      {status === "signed-out" ? (
        <section className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl items-center px-4 py-10 sm:px-8">
          <div className="mx-auto w-full max-w-lg">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-leaf">Tuli Nature · Store desk</p>
            <h1 className="mt-3 text-4xl font-semibold text-foreground sm:text-5xl">Administrator sign in</h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-muted-foreground">
              The first administrator gets access after confirming the account email.
            </p>

            <EmailAccessForm
              busy={working}
              errorMessage={errorMessage}
              notice={notice}
              onSubmit={handleEmailSignIn}
              onModeChange={() => setErrorMessage("")}
            />

            <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              Or continue with
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={working}
                onClick={() => void startSocialSignIn("google")}
              >
                <GoogleMark /> Continue with Google
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={working}
                onClick={() => void startSocialSignIn("lovable")}
              >
                <LovableMark /> Continue with Lovable
              </Button>
            </div>
            {errorMessage ? <MessageBox kind="error">{errorMessage}</MessageBox> : null}
            {notice ? <MessageBox kind="success">{notice}</MessageBox> : null}
          </div>
        </section>
      ) : null}

      {status === "denied" ? (
        <section className="mx-auto flex min-h-[65vh] max-w-7xl items-center justify-center px-4 py-12">
          <div className="w-full max-w-lg border border-border bg-card p-6 sm:p-8">
            <CircleAlert className="size-8 text-harvest" />
            <h1 className="mt-4 text-3xl font-semibold">This account cannot manage the store.</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Signed in as {user?.email ?? "an account"}. Use the designated administrator account to continue.
            </p>
            <Button type="button" variant="outline" className="mt-6" onClick={() => void signOut()} disabled={working}>
              <LogOut /> Sign out
            </Button>
          </div>
        </section>
      ) : null}

      {status === "error" ? (
        <section className="mx-auto flex min-h-[65vh] max-w-7xl items-center justify-center px-4 py-12">
          <div className="w-full max-w-lg border border-border bg-card p-6 sm:p-8">
            <CircleAlert className="size-8 text-destructive" />
            <h1 className="mt-4 text-3xl font-semibold">The store desk could not open.</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{errorMessage}</p>
            {user ? (
              <Button type="button" className="mt-6" onClick={() => void loadAccount(user)}>
                Try again
              </Button>
            ) : (
              <Button type="button" className="mt-6" onClick={() => setStatus("signed-out")}>
                Return to sign in
              </Button>
            )}
          </div>
        </section>
      ) : null}

      {status === "admin" && user ? (
        <AdminDashboard
          user={user}
          products={products}
          settings={settings}
          profile={profile}
          onProductsChange={setProducts}
          onSettingsChange={setSettings}
          onProfileChange={setProfile}
          onPublicStoreChange={invalidatePublicStore}
          onSignOut={() => void signOut()}
        />
      ) : null}
    </main>
  );
}

function EmailAccessForm({
  busy,
  errorMessage,
  notice,
  onSubmit,
  onModeChange,
}: {
  busy: boolean;
  errorMessage: string;
  notice: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onModeChange: () => void;
}) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const isSignUp = mode === "signup";

  function toggleMode() {
    setMode(isSignUp ? "signin" : "signup");
    onModeChange();
  }

  return (
    <form onSubmit={onSubmit} className="mt-7 space-y-4">
      <input type="hidden" name="mode" value={mode} />
      {isSignUp ? (
        <div className="space-y-2">
          <Label htmlFor="displayName">Display name</Label>
          <Input id="displayName" name="displayName" autoComplete="name" required maxLength={100} />
        </div>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="email">Email address</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          required
          minLength={8}
        />
      </div>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
      </Button>
      <div className="flex flex-wrap items-center justify-center gap-1 text-sm text-muted-foreground">
        <span>{isSignUp ? "Already have an account?" : "New to the store desk?"}</span>
        <Button type="button" variant="link" size="sm" onClick={toggleMode} disabled={busy}>
          {isSignUp ? "Sign in" : "Create account"}
        </Button>
      </div>
      {errorMessage ? <MessageBox kind="error">{errorMessage}</MessageBox> : null}
      {notice ? <MessageBox kind="success">{notice}</MessageBox> : null}
    </form>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function MessageBox({ children, kind }: { children: React.ReactNode; kind: "error" | "success" }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={kind === "error" ? "mt-4 border border-destructive/35 bg-destructive/5 px-3 py-2 text-sm text-destructive" : "mt-4 border border-leaf/25 bg-leaf/5 px-3 py-2 text-sm text-primary"}
    >
      {children}
    </p>
  );
}

function AdminDashboard({
  user,
  products,
  settings,
  profile,
  onProductsChange,
  onSettingsChange,
  onProfileChange,
  onPublicStoreChange,
  onSignOut,
}: {
  user: User;
  products: StoreProduct[];
  settings: StoreSettings;
  profile: UserProfile | null;
  onProductsChange: (products: StoreProduct[]) => void;
  onSettingsChange: (settings: StoreSettings) => void;
  onProfileChange: (profile: UserProfile) => void;
  onPublicStoreChange: () => void;
  onSignOut: () => void;
}) {
  const [tab, setTab] = useState<AdminTab>("catalog");
  const activeCount = products.filter((product) => product.is_active).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-leaf">Store desk</p>
          <h1 className="mt-2 text-4xl font-semibold text-foreground sm:text-5xl">Good to see you.</h1>
          <p className="mt-2 text-sm text-muted-foreground">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="border border-border bg-card px-3 py-2 text-sm font-medium">
            {activeCount} active {activeCount === 1 ? "product" : "products"}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={onSignOut}>
            <LogOut /> Sign out
          </Button>
        </div>
      </div>

      <nav className="flex flex-wrap gap-2 border-b border-border py-4" aria-label="Store admin sections">
        <Button type="button" variant={tab === "catalog" ? "default" : "ghost"} onClick={() => setTab("catalog")}>
          <PackagePlus /> Products
        </Button>
        <Button type="button" variant={tab === "payments" ? "default" : "ghost"} onClick={() => setTab("payments")}>
          <QrCode /> UPI payments
        </Button>
        <Button type="button" variant={tab === "profile" ? "default" : "ghost"} onClick={() => setTab("profile")}>
          <UserRound /> Profile
        </Button>
      </nav>

      {tab === "catalog" ? (
        <ProductManager products={products} onProductsChange={onProductsChange} onPublicStoreChange={onPublicStoreChange} />
      ) : null}
      {tab === "payments" ? (
        <StoreSettingsForm settings={settings} onSettingsChange={onSettingsChange} onPublicStoreChange={onPublicStoreChange} />
      ) : null}
      {tab === "profile" ? <ProfileForm user={user} profile={profile} onProfileChange={onProfileChange} /> : null}
    </div>
  );
}

type ProductDraft = {
  name: string;
  description: string;
  category: string;
  price: string;
  imageUrl: string;
  isActive: boolean;
};

const emptyProductDraft = (): ProductDraft => ({
  name: "",
  description: "",
  category: naturePillars[0]?.category ?? "Natural Food & Sustainable Living",
  price: "",
  imageUrl: "",
  isActive: true,
});

function ProductManager({
  products,
  onProductsChange,
  onPublicStoreChange,
}: {
  products: StoreProduct[];
  onProductsChange: (products: StoreProduct[]) => void;
  onPublicStoreChange: () => void;
}) {
  const [draft, setDraft] = useState<ProductDraft>(emptyProductDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function beginEdit(product: StoreProduct) {
    setEditingId(product.id);
    setDraft({
      name: product.name,
      description: product.description,
      category: product.category,
      price: (product.price_paise / 100).toFixed(2),
      imageUrl: product.image_url ?? "",
      isActive: product.is_active,
    });
    setError("");
    setNotice("");
  }

  function resetForm() {
    setEditingId(null);
    setDraft(emptyProductDraft());
    setError("");
    setNotice("");
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setWorking(true);
    setError("");
    setNotice("");

    try {
      if (!draft.name.trim()) throw new Error("Add a product name.");
      const pricePaise = rupeesToPaise(draft.price);
      const imageUrl = draft.imageUrl.trim();
      if (imageUrl) {
        const parsedUrl = new URL(imageUrl);
        if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
          throw new Error("Product images must use an http or https address.");
        }
      }

      const values = {
        name: draft.name.trim(),
        description: draft.description.trim(),
        category: draft.category,
        price_paise: pricePaise,
        image_url: imageUrl || null,
        is_active: draft.isActive,
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        const { data, error: updateError } = await supabase
          .from("products")
          .update(values)
          .eq("id", editingId)
          .select("*")
          .single();
        if (updateError) throw updateError;
        if (!data) throw new Error("The product could not be saved.");
        onProductsChange(products.map((product) => (product.id === data.id ? data : product)));
      } else {
        const { data, error: insertError } = await supabase.from("products").insert(values).select("*").single();
        if (insertError) throw insertError;
        if (!data) throw new Error("The product could not be saved.");
        onProductsChange([data, ...products]);
      }

      onPublicStoreChange();
      resetForm();
      setNotice(editingId ? "Product updated." : "Product added.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The product could not be saved.");
    } finally {
      setWorking(false);
    }
  }

  async function setProductAvailability(product: StoreProduct, isActive: boolean) {
    setError("");
    const { data, error: updateError } = await supabase
      .from("products")
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq("id", product.id)
      .select("*")
      .single();
    if (updateError || !data) {
      setError(updateError?.message ?? "The product could not be updated.");
      return;
    }
    onProductsChange(products.map((item) => (item.id === data.id ? data : item)));
    onPublicStoreChange();
  }

  return (
    <section className="grid gap-8 py-7 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-10">
      <div>
        <div className="mb-5 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-leaf/10 text-leaf"><PackagePlus className="size-5" /></span>
          <div>
            <h2 className="text-2xl font-semibold">{editingId ? "Edit product" : "Add a product"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Prices are entered in Indian rupees.</p>
          </div>
        </div>
        <form onSubmit={saveProduct} className="space-y-4 border border-border bg-card p-4 sm:p-6">
          <div className="space-y-2">
            <Label htmlFor="productName">Product name</Label>
            <Input id="productName" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required maxLength={120} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="productCategory">Category</Label>
            <Select value={draft.category} onValueChange={(category) => setDraft({ ...draft, category })}>
              <SelectTrigger id="productCategory"><SelectValue /></SelectTrigger>
              <SelectContent>
                {naturePillars.map((pillar) => <SelectItem key={pillar.category} value={pillar.category}>{pillar.category}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="productPrice">Price (₹)</Label>
            <Input id="productPrice" type="number" inputMode="decimal" min="0.01" step="0.01" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="productDescription">Description</Label>
            <Textarea id="productDescription" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} rows={3} maxLength={500} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="productImage">Image address</Label>
            <Input id="productImage" type="url" placeholder="https://" value={draft.imageUrl} onChange={(event) => setDraft({ ...draft, imageUrl: event.target.value })} />
          </div>
          <div className="flex items-center justify-between border-t border-border pt-4">
            <div>
              <Label htmlFor="productActive">Visible in shop</Label>
              <p className="mt-1 text-xs text-muted-foreground">Turn off to hide this product.</p>
            </div>
            <Switch id="productActive" checked={draft.isActive} onCheckedChange={(checked) => setDraft({ ...draft, isActive: checked })} />
          </div>
          {error ? <MessageBox kind="error">{error}</MessageBox> : null}
          {notice ? <MessageBox kind="success">{notice}</MessageBox> : null}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="submit" disabled={working} className="gap-2"><Save /> {working ? "Saving…" : editingId ? "Save changes" : "Add product"}</Button>
            {editingId ? <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button> : null}
          </div>
        </form>
      </div>

      <div>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold">Product list</h2>
            <p className="mt-1 text-sm text-muted-foreground">{products.length} total</p>
          </div>
        </div>
        {products.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center border border-dashed border-border px-5 py-8 text-center">
            <ImagePlus className="size-8 text-muted-foreground" />
            <p className="mt-3 font-semibold">Your product list is empty.</p>
          </div>
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {products.map((product) => (
              <article key={product.id} className="flex flex-wrap items-center gap-3 py-4 sm:gap-4">
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden border border-border bg-muted">
                  {product.image_url ? <img src={product.image_url} alt="" className="size-full object-cover" /> : <Leaf className="size-6 text-leaf" />}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold text-foreground">{product.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{product.category} · {formatRupees(product.price_paise)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={product.is_active}
                    onCheckedChange={(checked) => void setProductAvailability(product, checked)}
                    aria-label={`${product.is_active ? "Hide" : "Show"} ${product.name}`}
                  />
                  <Button type="button" variant="outline" size="icon" aria-label={`Edit ${product.name}`} title="Edit product" onClick={() => beginEdit(product)}>
                    <Pencil />
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function StoreSettingsForm({
  settings,
  onSettingsChange,
  onPublicStoreChange,
}: {
  settings: StoreSettings;
  onSettingsChange: (settings: StoreSettings) => void;
  onPublicStoreChange: () => void;
}) {
  const [storeName, setStoreName] = useState(settings?.store_name ?? "Tuli Nature");
  const [upiId, setUpiId] = useState(settings?.upi_id ?? "");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setWorking(true);
    setError("");
    setNotice("");
    const normalizedUpiId = upiId.trim();

    if (normalizedUpiId && !isValidUpiId(normalizedUpiId)) {
      setError("Enter a valid UPI ID, such as name@bank.");
      setWorking(false);
      return;
    }

    const { data, error: saveError } = await supabase
      .from("store_settings")
      .upsert({
        id: "main",
        store_name: storeName.trim() || "Tuli Nature",
        upi_id: normalizedUpiId || null,
        updated_at: new Date().toISOString(),
      })
      .select("*")
      .single();
    setWorking(false);
    if (saveError || !data) {
      setError(saveError?.message ?? "Payment settings could not be saved.");
      return;
    }
    onSettingsChange(data);
    onPublicStoreChange();
    setNotice("Payment settings saved.");
  }

  return (
    <section className="max-w-2xl py-7">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-water/10 text-water"><QrCode className="size-5" /></span>
        <div>
          <h2 className="text-2xl font-semibold">UPI payments</h2>
          <p className="mt-1 text-sm text-muted-foreground">Payment QR codes use the saved UPI ID and each product’s price.</p>
        </div>
      </div>
      <form onSubmit={saveSettings} className="space-y-5 border border-border bg-card p-4 sm:p-6">
        <div className="space-y-2">
          <Label htmlFor="storeName">Payee name</Label>
          <Input id="storeName" value={storeName} onChange={(event) => setStoreName(event.target.value)} required maxLength={80} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="upiId">UPI ID</Label>
          <Input id="upiId" value={upiId} onChange={(event) => setUpiId(event.target.value)} placeholder="name@bank" autoComplete="off" maxLength={120} />
        </div>
        {error ? <MessageBox kind="error">{error}</MessageBox> : null}
        {notice ? <MessageBox kind="success">{notice}</MessageBox> : null}
        <Button type="submit" disabled={working} className="gap-2"><Save /> {working ? "Saving…" : "Save payment settings"}</Button>
      </form>
    </section>
  );
}

function ProfileForm({
  user,
  profile,
  onProfileChange,
}: {
  user: User;
  profile: UserProfile | null;
  onProfileChange: (profile: UserProfile) => void;
}) {
  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? "");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setWorking(true);
    setError("");
    setNotice("");
    const normalizedAvatar = avatarUrl.trim();
    if (normalizedAvatar) {
      try {
        const parsedUrl = new URL(normalizedAvatar);
        if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
          throw new Error("Use an http or https image address.");
        }
      } catch (parseError) {
        setError(parseError instanceof Error ? parseError.message : "Enter a valid image address.");
        setWorking(false);
        return;
      }
    }

    const { data, error: saveError } = await supabase
      .from("profiles")
      .upsert({
        id: user.id,
        display_name: displayName.trim(),
        avatar_url: normalizedAvatar || null,
        updated_at: new Date().toISOString(),
      })
      .select("display_name, avatar_url")
      .single();
    setWorking(false);
    if (saveError || !data) {
      setError(saveError?.message ?? "Profile could not be saved.");
      return;
    }
    onProfileChange(data);
    setNotice("Profile saved.");
  }

  return (
    <section className="max-w-2xl py-7">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-bloom/10 text-bloom"><UserRound className="size-5" /></span>
        <div>
          <h2 className="text-2xl font-semibold">Administrator profile</h2>
          <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <form onSubmit={saveProfile} className="space-y-5 border border-border bg-card p-4 sm:p-6">
        <div className="space-y-2">
          <Label htmlFor="profileName">Display name</Label>
          <Input id="profileName" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={100} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="avatarUrl">Profile picture address</Label>
          <Input id="avatarUrl" type="url" placeholder="https://" value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} />
        </div>
        {avatarUrl ? <img src={avatarUrl} alt="Profile preview" className="size-16 rounded-full border border-border object-cover" /> : null}
        {error ? <MessageBox kind="error">{error}</MessageBox> : null}
        {notice ? <MessageBox kind="success">{notice}</MessageBox> : null}
        <Button type="submit" disabled={working} className="gap-2"><Save /> {working ? "Saving…" : "Save profile"}</Button>
      </form>
    </section>
  );
}