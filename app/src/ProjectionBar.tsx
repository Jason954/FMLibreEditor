// Above the attributes of a player while the profile is read: the switch that shows beside each attribute what it
// might be once he reaches his potential (see `projection.ts`), at his main position or another one.

import { positionLabel, projectionText as text } from "./labels";
import { POSITION_ROLES } from "./abilityFit";
import type { PlayerDetails } from "./types";

/** The position the player plays best: the first of those he plays well, else the one he is rated highest at. */
export function mainPosition(details: PlayerDetails): string {
  const playable = details.positions.find((key) => key in POSITION_ROLES);
  if (playable !== undefined) {
    return playable;
  }
  return Object.keys(POSITION_ROLES).reduce((best, key) =>
    (details.positionRatings[key] ?? 0) > (details.positionRatings[best] ?? 0) ? key : best,
  );
}

export function ProjectionBar({
  on,
  position,
  details,
  reached,
  onToggle,
  onPosition,
}: {
  on: boolean;
  position: string;
  details: PlayerDetails;
  /** False when the position's attributes cannot gain what the potential asks for. */
  reached: boolean;
  onToggle: (on: boolean) => void;
  onPosition: (position: string) => void;
}) {
  const room = details.potentialAbility > details.currentAbility;
  return (
    <div className="projection-bar">
      <label className="scout-check">
        <input type="checkbox" checked={on && room} disabled={!room} onChange={(e) => onToggle(e.currentTarget.checked)} />
        {text.toggle}
      </label>
      {on && room && (
        <label className="projection-position">
          <span>{text.position}</span>
          <select value={position} onChange={(e) => onPosition(e.currentTarget.value)}>
            {Object.keys(POSITION_ROLES).map((key) => (
              <option key={key} value={key}>
                {positionLabel(key)}
              </option>
            ))}
          </select>
        </label>
      )}
      {!room && <span className="muted">{text.reached}</span>}
      {on && room && (
        <p className="muted projection-note">
          {text.note(details.currentAbility, details.potentialAbility)}
          {!reached && ` ${text.short}`}
        </p>
      )}
    </div>
  );
}
