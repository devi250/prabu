"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

type SavedProvider = {
  name: string;
  model: string;
  hint: string;
  active: boolean;
};

const providerOptions = [
  { name: "Victopia", address: "https://llm.victopialabs.com/v1" },
  {
    name: "Gemini",
    address: "https://generativelanguage.googleapis.com/v1beta/openai",
  },
  { name: "Other", address: "" },
] as const;

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    const data: unknown = await response.json();
    if (data && typeof data === "object" && !Array.isArray(data)) {
      return data as Record<string, unknown>;
    }
  } catch {
    // Ignore invalid JSON from failed requests.
  }
  return {};
}

async function loadProviders(): Promise<SavedProvider[]> {
  const response = await fetch("/api/settings/ai", { cache: "no-store" });
  const data = await readJson(response);
  if (!response.ok || !data.ok || !Array.isArray(data.providers)) {
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : "Could not load AI settings."
    );
  }
  return data.providers as SavedProvider[];
}

export default function SettingsPage() {
  const [providers, setProviders] = useState<SavedProvider[]>([]);
  const [loading, setLoading] = useState(true);

  const [providerName, setProviderName] = useState("Victopia");
  const [address, setAddress] = useState<string>(providerOptions[0].address);
  const [apiKey, setApiKey] = useState("");
  const [models, setModels] = useState<string[]>([]);
  const [model, setModel] = useState("");

  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const list = await loadProviders();
        if (!cancelled) setProviders(list);
      } catch (loadError) {
        const reason =
          loadError instanceof Error ? loadError.message : String(loadError);
        if (!cancelled) setError(reason);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleProviderChange(nextName: string) {
    setProviderName(nextName);
    const selected = providerOptions.find((option) => option.name === nextName);
    setAddress(selected?.address ?? "");
    setModels([]);
    setModel("");
    setMessage("");
    setError("");
  }

  async function handleCheckKey() {
    setChecking(true);
    setMessage("");
    setError("");
    setModels([]);
    setModel("");
    try {
      const response = await fetch("/api/settings/ai/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, apiKey }),
      });
      const data = await readJson(response);
      if (!response.ok || !data.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not check the API key."
        );
      }

      const found = Array.isArray(data.models)
        ? (data.models as unknown[]).filter(
            (item): item is string => typeof item === "string"
          )
        : [];
      setModels(found);
      if (found.length > 0) {
        setModel(found[0]);
        setMessage(`Key accepted. Found ${found.length} model(s).`);
      } else {
        setMessage("Key accepted, but no models were returned.");
      }
    } catch (checkError) {
      const reason =
        checkError instanceof Error ? checkError.message : String(checkError);
      setError(reason);
    } finally {
      setChecking(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/settings/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: providerName,
          address,
          model,
          apiKey,
        }),
      });
      const data = await readJson(response);
      if (!response.ok || !data.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not save the AI provider."
        );
      }

      const list = await loadProviders();
      setProviders(list);
      setApiKey("");
      setModels([]);
      setModel("");
      setMessage(`Saved ${providerName}. The API key is encrypted.`);
    } catch (saveError) {
      const reason =
        saveError instanceof Error ? saveError.message : String(saveError);
      setError(reason);
    } finally {
      setSaving(false);
    }
  }

  async function handleUse(name: string) {
    setBusyAction(`use:${name}`);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/settings/ai/use", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await readJson(response);
      if (!response.ok || !data.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not use this provider."
        );
      }
      const list = await loadProviders();
      setProviders(list);
      setMessage(`Now using ${name}.`);
    } catch (useError) {
      const reason =
        useError instanceof Error ? useError.message : String(useError);
      setError(reason);
    } finally {
      setBusyAction("");
    }
  }

  async function handleTurnOff() {
    setBusyAction("off");
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/settings/ai/off", {
        method: "POST",
      });
      const data = await readJson(response);
      if (!response.ok || !data.ok) {
        throw new Error(
          typeof data.error === "string" ? data.error : "Could not turn AI off."
        );
      }
      const list = await loadProviders();
      setProviders(list);
      setMessage("AI is turned off.");
    } catch (offError) {
      const reason =
        offError instanceof Error ? offError.message : String(offError);
      setError(reason);
    } finally {
      setBusyAction("");
    }
  }

  async function handleRemove(name: string) {
    setBusyAction(`remove:${name}`);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/settings/ai/remove", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await readJson(response);
      if (!response.ok || !data.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not remove the provider."
        );
      }
      const list = await loadProviders();
      setProviders(list);
      setMessage(`Removed ${name}.`);
    } catch (removeError) {
      const reason =
        removeError instanceof Error ? removeError.message : String(removeError);
      setError(reason);
    } finally {
      setBusyAction("");
    }
  }

  const anyActive = providers.some((provider) => provider.active);
  const selectedProvider = providerOptions.find(
    (option) => option.name === providerName
  );

  return (
    <main className="min-h-screen bg-white px-6 py-12 text-neutral-900">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          Back to list
        </Link>

        <h1 className="mt-6 text-3xl font-semibold text-blue-600">
          AI Settings
        </h1>
        <p className="mt-2 text-neutral-600">
          Choose an AI provider for ticket priority suggestions.
        </p>

        <section className="mt-8 rounded-lg border border-neutral-200 p-6">
          <h2 className="text-lg font-semibold text-neutral-900">
            Add or update a provider
          </h2>

          <form
            onSubmit={handleSave}
            autoComplete="off"
            noValidate
            className="mt-4"
          >
            <div>
              <label
                htmlFor="ai-provider"
                className="block text-sm font-medium text-neutral-700"
              >
                Provider
              </label>
              <select
                id="ai-provider"
                value={providerName}
                onChange={(event) => handleProviderChange(event.target.value)}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none sm:w-64"
              >
                {providerOptions.map((option) => (
                  <option key={option.name} value={option.name}>
                    {option.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4">
              <label
                htmlFor="ai-address"
                className="block text-sm font-medium text-neutral-700"
              >
                Address
              </label>
              <input
                id="ai-address"
                name="ai_provider_address"
                type="url"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                readOnly={selectedProvider?.name !== "Other"}
                placeholder="https://example.com/v1"
                autoComplete="off"
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-blue-600 focus:outline-none read-only:bg-neutral-50"
              />
              {providerName === "Other" && (
                <p className="mt-1 text-xs text-neutral-500">
                  Address must start with https://
                </p>
              )}
            </div>

            <div className="mt-4">
              <label
                htmlFor="ai-api-key"
                className="block text-sm font-medium text-neutral-700"
              >
                API key
              </label>
              <input
                id="ai-api-key"
                name="ai_provider_key"
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                autoComplete="new-password"
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleCheckKey()}
                disabled={checking || saving}
                className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:border-blue-600 hover:text-blue-600 disabled:opacity-60"
              >
                {checking ? "Checking..." : "Check key"}
              </button>
              <span className="text-xs text-neutral-500">
                Check the key first to load model names.
              </span>
            </div>

            <div className="mt-4">
              <label
                htmlFor="ai-model"
                className="block text-sm font-medium text-neutral-700"
              >
                Model
              </label>
              <select
                id="ai-model"
                name="ai_model_choice"
                value={model}
                onChange={(event) => setModel(event.target.value)}
                autoComplete="off"
                disabled={models.length === 0}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none disabled:bg-neutral-50 sm:w-96"
              >
                {models.length === 0 ? (
                  <option value="">Check the key to choose a model</option>
                ) : (
                  models.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving || checking || models.length === 0}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save"}
              </button>
              {message !== "" && (
                <span className="text-sm text-blue-600">{message}</span>
              )}
              {error !== "" && (
                <span className="text-sm text-red-600">{error}</span>
              )}
            </div>
          </form>
        </section>

        <section className="mt-6 rounded-lg border border-neutral-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-neutral-900">
              Saved providers
            </h2>
            <button
              type="button"
              onClick={() => void handleTurnOff()}
              disabled={!anyActive || busyAction !== ""}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:border-blue-600 hover:text-blue-600 disabled:opacity-60"
            >
              {busyAction === "off" ? "Turning off..." : "Turn AI off"}
            </button>
          </div>

          {loading ? (
            <p className="mt-4 text-sm text-neutral-600">Loading...</p>
          ) : providers.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-600">
              No AI providers saved.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-neutral-200 rounded-lg border border-neutral-200">
              {providers.map((provider) => (
                <li
                  key={provider.name}
                  className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="font-medium text-neutral-900">
                      {provider.name}
                    </span>
                    <span className="text-neutral-700">{provider.model}</span>
                    <span className="text-neutral-500">
                      Last 4: {provider.hint}
                    </span>
                    {provider.active && (
                      <StatusBadgeLabel text="Active" />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleUse(provider.name)}
                      disabled={busyAction !== "" || provider.active}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {busyAction === `use:${provider.name}`
                        ? "Using..."
                        : "Use this"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemove(provider.name)}
                      disabled={busyAction !== ""}
                      className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 hover:border-blue-600 hover:text-blue-600 disabled:opacity-60"
                    >
                      {busyAction === `remove:${provider.name}`
                        ? "Removing..."
                        : "Remove"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

function StatusBadgeLabel({ text }: { text: string }) {
  return (
    <span className="inline-block rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-medium text-white">
      {text}
    </span>
  );
}
