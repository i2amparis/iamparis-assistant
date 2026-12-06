import { useState } from "react";
import type { DiscoveryResponse } from "../../../server/src/integrations/discovery-v1/schema.ts";
import { displayIdentifier, searchDiscoveryOptions } from "./discovery-display.ts";

/** Read-only availability, independent of pending choices and of active conversation status. */
export function DiscoveryResults({ result }: { result: DiscoveryResponse }) {
  const [search, setSearch] = useState("");
  const { options, provenance } = result;
  const matches = searchDiscoveryOptions(options, search);
  return (
    <div className="discovery-results">
      {result.status === "ok" && options.length > 0 && (
        <details>
          <summary>Browse all {options.length} available options</summary>
          <div className="discovery-panel">
            {options.length > 20 && (
              <label className="discovery-search">
                Search labels or source IDs
                <input type="search" value={search} placeholder="Search all options…"
                  onChange={event => setSearch(event.target.value)} />
              </label>
            )}
            <p className="discovery-count" role="status">{matches.length} of {options.length} options</p>
            {matches.length ? (
              <ul className="discovery-options" aria-label="Discovery availability options" tabIndex={0}>
                {matches.map(option => (
                  <li key={option.value}>
                    <span>
                      <span className="discovery-label">{displayIdentifier(option.label)}</span>
                      {option.value !== option.label && (
                        <small className="discovery-id">Source ID: {displayIdentifier(option.value)}</small>
                      )}
                    </span>
                    <span className="discovery-series">{option.series_count} series</span>
                  </li>
                ))}
              </ul>
            ) : <p>No matching options in this result. Clear or change the search.</p>}
            <small>Availability counts, not measured or projected values.
              {result.target === "year" && " Year counts may overlap."}</small>
          </div>
        </details>
      )}
      <details>
        <summary>Discovery provenance</summary>
        <dl className="discovery-provenance">
          <div><dt>Source engine</dt><dd>{result.engine} · v{result.schema_version}</dd></div>
          <div><dt>Cache timestamp</dt><dd>{provenance.cache_timestamp ?? "unavailable"}</dd></div>
          <div><dt>Snapshot ID</dt><dd>{provenance.snapshot_id}</dd></div>
          <div><dt>Source digest</dt><dd>{provenance.source_digest}</dd></div>
          <div><dt>Matched series</dt><dd>{provenance.matched_series_count}</dd></div>
        </dl>
      </details>
    </div>
  );
}
