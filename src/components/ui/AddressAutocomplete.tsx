
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";

type AddressResult = {
  address1: string;
  city: string;
  province: string;
  zip: string;
  country: string;
};

type Props = {
  onSelect: (address: AddressResult) => void;
};

type PhotonFeature = {
  properties: {
    name?: string;
    housenumber?: string;
    street?: string;
    postcode?: string;
    city?: string;
    town?: string;
    village?: string;
    suburb?: string;
    district?: string;
    county?: string;
    state?: string;
    country?: string;
    countrycode?: string;
  };
};

export function AddressAutocomplete({ onSelect }: Props) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PhotonFeature[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setSuggestions([]);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const value = query.trim();

    if (value.length < 3) {
      setSuggestions([]);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();

    const timeout = window.setTimeout(async () => {
      try {
        setLoading(true);
        setError(null);

        const params = new URLSearchParams({
          q: `${value} Australia`,
          limit: "10",
          lang: "en",
        });

        const response = await fetch(
          `https://photon.komoot.io/api/?${params.toString()}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error(`Address search failed: ${response.status}`);
        }

        const data = await response.json();

        const australianResults: PhotonFeature[] = (
          data.features ?? []
        ).filter(
          (feature: PhotonFeature) =>
            feature.properties.countrycode?.toLowerCase() === "au",
        );

        setSuggestions(australianResults.slice(0, 5));
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        console.error("Photon address autocomplete error:", err);
        setError(
          "Unable to load address suggestions. Please enter your address manually.",
        );
        setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  function selectAddress(feature: PhotonFeature) {
    const properties = feature.properties;

    const street = properties.street ?? "";
    const houseNumber = properties.housenumber ?? "";

    const address1 = [houseNumber, street]
      .filter(Boolean)
      .join(" ");

    const city =
      properties.city ??
      properties.town ??
      properties.village ??
      properties.suburb ??
      properties.district ??
      properties.county ??
      "";

    const province = properties.state ?? "";
    const zip = properties.postcode ?? "";
    const country = properties.country ?? "Australia";

    onSelect({
      address1: address1 || properties.name || "",
      city,
      province,
      zip,
      country,
    });

    setQuery(
      [
        address1 || properties.name,
        city,
        province,
        zip,
      ]
        .filter(Boolean)
        .join(", "),
    );

    setSuggestions([]);
    setError(null);
  }

  function formatSuggestion(feature: PhotonFeature) {
    const p = feature.properties;

    return [
      [p.housenumber, p.street].filter(Boolean).join(" ") || p.name,
      p.city || p.town || p.village || p.suburb || p.district,
      p.state,
      p.postcode,
    ]
      .filter(Boolean)
      .join(", ");
  }

  return (
    <div ref={containerRef} className="space-y-2">
      <label className="text-sm font-medium">
        Search your address
      </label>

      <div className="relative">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Start typing your Australian address..."
          autoComplete="off"
          aria-label="Search Australian address"
          aria-autocomplete="list"
          aria-expanded={suggestions.length > 0}
        />

        {loading && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
            Searching...
          </span>
        )}

        {suggestions.length > 0 && (
          <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-md border bg-background shadow-lg">
            {suggestions.map((feature, index) => (
              <button
                key={`${feature.properties.countrycode}-${feature.properties.postcode}-${index}`}
                type="button"
                onClick={() => selectAddress(feature)}
                className="block w-full border-b px-4 py-3 text-left text-sm last:border-b-0 hover:bg-muted"
              >
                {formatSuggestion(feature)}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <p className="text-xs text-destructive">
          {error}
        </p>
      )}

      {query.trim().length >= 3 &&
        !loading &&
        !error &&
        suggestions.length === 0 && (
          <p className="text-xs text-muted-foreground">
            No Australian address suggestions found. Please enter your address manually.
          </p>
        )}

      <p className="text-xs text-muted-foreground">
        Select a suggestion to automatically fill in your street
        address, suburb, state and postcode. You can still edit
        the fields manually.
      </p>

      <p className="text-xs text-muted-foreground">
        Address data © OpenStreetMap contributors. Search powered by Photon.
      </p>
    </div>
  );
}
