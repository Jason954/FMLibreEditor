// The continent and nation filters of the scouting screens: the nations to choose from are those of the last answer
// (kept while another one loads), the nation list narrows to the continent chosen, and a continent that leaves the
// nation out clears it.

import { useEffect, useMemo, useState } from "react";
import { scoutingText } from "./labels";
import type { ScoutNation } from "./types";

const text = scoutingText.opportunities;

export interface NationBrief {
  /** A continent's name; empty for any. */
  continent: string;
  /** A nation's UID, as typed in a field; empty for any. */
  nationUid: string;
}

/** What a request holds of a nation brief. */
export function nationRequest(brief: NationBrief): { continent: string | null; nationUid: number | null } {
  const uid = brief.nationUid === "" ? NaN : Number(brief.nationUid);
  return { continent: brief.continent || null, nationUid: Number.isFinite(uid) ? uid : null };
}

export function ScoutNationFields({
  nations: answered,
  brief,
  onBrief,
  className = "",
}: {
  /** The nations of the last answer, none while there is none yet. */
  nations: ScoutNation[] | undefined;
  brief: NationBrief;
  onBrief: (patch: Partial<NationBrief>) => void;
  /** Added to each field's class. */
  className?: string;
}) {
  const [nations, setNations] = useState<ScoutNation[]>([]);
  useEffect(() => {
    if (answered) {
      setNations(answered);
    }
  }, [answered]);
  const continents = useMemo(
    () => [...new Set(nations.flatMap((n) => (n.continent ? [n.continent] : [])))].sort((a, b) => a.localeCompare(b)),
    [nations],
  );
  const choices = brief.continent ? nations.filter((n) => n.continent === brief.continent) : nations;
  const pickContinent = (continent: string) => {
    const kept = nations.find((n) => String(n.uid) === brief.nationUid);
    onBrief({ continent, nationUid: kept && continent && kept.continent !== continent ? "" : brief.nationUid });
  };
  return (
    <>
      <label className={`scout-field ${className}`.trim()}>
        <span>{text.continent}</span>
        <select value={brief.continent} onChange={(e) => pickContinent(e.currentTarget.value)}>
          <option value="">{text.anyContinent}</option>
          {brief.continent && !continents.includes(brief.continent) && (
            <option value={brief.continent}>{brief.continent}</option>
          )}
          {continents.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className={`scout-field ${className}`.trim()}>
        <span>{text.nation}</span>
        <select value={brief.nationUid} onChange={(e) => onBrief({ nationUid: e.currentTarget.value })}>
          <option value="">{text.anyNation}</option>
          {brief.nationUid && !choices.some((n) => String(n.uid) === brief.nationUid) && (
            <option value={brief.nationUid}>{brief.nationUid}</option>
          )}
          {choices.map((n) => (
            <option key={n.uid} value={n.uid}>
              {n.name}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
