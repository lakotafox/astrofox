"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SearchBar() {
  const [query, setQuery] = useState("");
  const router = useRouter();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (query.trim()) {
          router.push(`/vault?q=${encodeURIComponent(query)}`);
        }
      }}
      className="nes-container is-dark is-rounded"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="nes-field flex-1">
          <label htmlFor="search" className="text-[10px] text-nes-white">
            Search the Archive
          </label>
          <input
            type="search"
            id="search"
            className="nes-input is-dark"
            placeholder="Find a game..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button type="submit" className="nes-btn is-primary">
          Search
        </button>
      </div>
    </form>
  );
}
