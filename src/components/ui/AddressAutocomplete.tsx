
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

function normalizeAustralianState(state: string): string {
  const states: Record<string, string> = {
    "new south wales": "NSW",
    "nsw": "NSW",
    "queensland": "QLD",
    "qld": "QLD",
    "victoria": "VIC",
    "vic": "VIC",
    "western australia": "WA",
    "wa": "WA",
    "south australia": "SA",
    "sa": "SA",
    "tasmania": "TAS",
    "tas": "TAS",
    "australian capital territory": "ACT",
    "act": "ACT",
    "northern territory": "NT",
    "nt": "NT",
  };

  return states[state.trim().toLowerCase()] ?? state;
}

function parseAddressQuery(value: string) {
  const match = value.trim().match(
    /^\s*(\d+[a-z]?(?:\/\d+[a-z]?)?)\s+(.+?\b(?:street|st|road|rd|avenue|ave|drive|dr|court|ct|parade|pde|crescent|cres|place|pl|terrace|tce))\s+(.+)$/i,
  );

  if (!match) return null;

  return {
    housenumber: match[1],
    street: match[2],
    district: match[3],
  };
}

function getTypedHouseNumber(value: string): string {
  return (
    value.trim().match(/^\d+[a-z]?(?:\/\d+[a-z]?)?(?:-\d+[a-z]?)?/i)?.[0] ?? ""
  );
}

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

        const structured = parseAddressQuery(value);

        const params = new URLSearchParams({
          limit: "10",
          lang: "en",
          countrycode: "AU",
        });

        let searchUrl: string;

        if (structured) {
          params.set("housenumber", structured.housenumber);
          params.set("street", structured.street);
          params.set("district", structured.district);

          searchUrl = `https://photon.komoot.io/structured?${params.toString()}`;
        } else {
          params.set("q", `${value} Australia`);
          searchUrl = `https://photon.komoot.io/api/?${params.toString()}`;
        }

        const response = await fetch(searchUrl, {
          signal: controller.signal,
        });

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

    const street =
      properties.street ??
      properties.name ??
      "";

    // Prefer the house number returned by Photon.
    // If unavailable, preserve the number typed by the customer.
    const typedHouseNumber =
      query.trim().match(/^\s*(\d+[a-z]?(?:\/\d+[a-z]?)?)/i)?.[1] ?? "";

    const houseNumber =
      properties.housenumber || typedHouseNumber;

    // Prevent accidentally duplicating the house number.
    const address1 = street.match(
      new RegExp(`^${houseNumber.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"),
    )
      ? street
      : [houseNumber, street].filter(Boolean).join(" ");

    const city =
      properties.city ??
      properties.town ??
      properties.village ??
      properties.suburb ??
      properties.district ??
      properties.county ??
      "";

    // Convert Queensland to QLD, New South Wales to NSW, etc.
    const province = normalizeAustralianState(
      properties.state ?? "",
    );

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

    const street = p.street ?? p.name ?? "";
    const typedHouseNumber = getTypedHouseNumber(query);
    const houseNumber = p.housenumber || typedHouseNumber;

    const streetWithNumber =
      houseNumber &&
      !street.toLowerCase().startsWith(houseNumber.toLowerCase())
        ? `${houseNumber} ${street}`
        : street;

    const suburb =
      p.suburb ??
      p.district ??
      p.locality ??
      p.city ??
      p.town ??
      p.village ??
      "";

    return [
      streetWithNumber,
      suburb,
      normalizeAustralianState(p.state ?? ""),
      p.postcode,
    ]
      .filter(Boolean)
      .join(", ");
  }

  return (
    <div ref={containerRef} className="space-y-4 pt-5">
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

      <p className="text-xs text-muted-foreground mb-0">
        Select a suggestion to automatically fill in your street
        address, suburb, state and postcode. You can still edit
        the fields manually.
      </p>

      <p className="text-xs text-muted-foreground mb-0">
        Address data © OpenStreetMap contributors. Search powered by Photon.
      </p>
    </div>
  );
}
