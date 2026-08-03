import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, TerminalSquare } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { searchPlayers, type SearchResult } from "@/lib/players.functions";

export function PlayerSearch({
  onSelect,
  placeholder = "EXECUTE_PLAYER_SEARCH_QUERY...",
}: {
  onSelect?: (player: SearchResult) => void;
  placeholder?: string;
}) {
  const navigate = useNavigate();
  const search = useServerFn(searchPlayers);
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const mutation = useMutation({
    mutationFn: (query: string) => search({ data: { query } }),
  });
  const { mutate, reset } = mutation;

  useEffect(() => {
    const q = term.trim();
    if (q.length < 2) {
      reset();
      return;
    }
    const id = setTimeout(() => mutate(q), 350);
    return () => clearTimeout(id);
  }, [term, mutate, reset]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const results = mutation.data ?? [];

  const choose = (player: SearchResult) => {
    setOpen(false);
    setTerm("");
    reset();
    if (onSelect) onSelect(player);
    else navigate({ to: "/player/$playerId", params: { playerId: String(player.id) } });
  };

  return (
    <div className="relative" ref={boxRef}>
      <div className="relative flex items-center">
        <TerminalSquare className="absolute left-4 h-5 w-5 animate-pulse text-primary" />
        <input
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          aria-label="Search players"
          className="terminal-focus w-full border border-outline-variant/30 bg-black/40 py-4 pl-12 pr-md font-mono text-sm text-primary transition-all placeholder:text-primary/25"
        />
        {mutation.isPending ? (
          <Loader2 className="absolute right-4 h-4 w-4 animate-spin text-primary/70" />
        ) : null}
      </div>

      <div className="mt-sm flex justify-between px-1 font-mono text-[10px] uppercase">
        <p className="text-on-surface-variant/40">
          {mutation.isPending
            ? "Scanning database..."
            : term.trim().length >= 2
              ? `${results.length} match(es) resolved`
              : "Awaiting input command..."}
        </p>
        <p className="text-primary/60">Fuzzy search enabled</p>
      </div>

      {open && term.trim().length >= 2 ? (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-80 overflow-y-auto border border-primary/30 bg-surface-lowest/95 backdrop-blur-md">
          {mutation.isError ? (
            <p className="p-md font-mono text-[11px] uppercase tracking-widest text-primary">
              Data link error — retry query
            </p>
          ) : null}
          {!mutation.isPending && !mutation.isError && results.length === 0 ? (
            <p className="p-md font-mono text-[11px] uppercase tracking-widest text-on-surface-variant/50">
              No personnel matched
            </p>
          ) : null}
          {results.map((player) => (
            <button
              key={player.id}
              onClick={() => choose(player)}
              className="flex w-full items-center justify-between gap-4 border-b border-outline-variant/20 px-md py-3 text-left transition-colors last:border-b-0 hover:bg-primary/10"
            >
              <span className="min-w-0">
                <span className="block truncate font-display text-sm font-bold uppercase text-on-surface">
                  {player.name}
                </span>
                <span className="block truncate font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/50">
                  {player.team_name ?? "FREE_AGENT"} / {player.specific_position ?? "N/A"}
                  {player.nationality ? ` / ${player.nationality}` : ""}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-primary/60">
                {Math.round(player.score * 100)}%
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
