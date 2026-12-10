import type { ReactNode } from "react";
import { AttributeFilters, PLAYER_ATTRIBUTES } from "./AttributeFilters";
import {
  AbilityInput,
  AgeInputs,
  CheckInput,
  ContractEndInput,
  countPersonFilters,
  FilterBar,
  GenderInput,
  NO_PERSON_FILTERS,
  RangeInputs,
  TextInput,
  toPersonFilter,
  whole,
  type PersonFilterFields,
} from "./FilterBar";
import { currency, toPounds } from "./currency";
import { currencySymbolOf } from "./format";
import { playerListText, POSITION_LABELS, type PositionKey } from "./labels";
import type { PlayerFilter } from "./types";

const text = playerListText.filters;

/** The positions in the select, from the goal to the front; their labels are in `POSITION_LABELS`. */
export const POSITION_ORDER: readonly PositionKey[] = [
  "gk", "sw", "dl", "dc", "dr", "wbl", "wbr", "dm", "ml", "mc", "mr", "aml", "amc", "amr", "st",
];

/** The players the game made (newgens): with the others (""), on their own, or left out. */
export type Newgens = "" | "only" | "excluded";

/** What the filter inputs hold, as typed: an empty string, or `false`, is no filter. */
export interface PlayerFilterFields extends PersonFilterFields {
  /** A position key. */
  position: string;
  /** Transfer value, in millions of the chosen currency. */
  minValue: string;
  maxValue: string;
  minHomeReputation: string;
  maxHomeReputation: string;
  minCurrentReputation: string;
  maxCurrentReputation: string;
  minWorldReputation: string;
  maxWorldReputation: string;
  freeAgents: boolean;
  transferListed: boolean;
  loanListed: boolean;
  newgens: Newgens;
}

export const NO_PLAYER_FILTERS: PlayerFilterFields = {
  ...NO_PERSON_FILTERS,
  position: "",
  minValue: "",
  maxValue: "",
  minHomeReputation: "",
  maxHomeReputation: "",
  minCurrentReputation: "",
  maxCurrentReputation: "",
  minWorldReputation: "",
  maxWorldReputation: "",
  freeAgents: false,
  transferListed: false,
  loanListed: false,
  newgens: "",
};

const REPUTATION_RANGE = { min: 0, max: 10_000 };

/** The largest transfer value the game keeps, in pounds: what it holds for a player who is not for sale. */
const MOST_VALUE = 300_000_000;

/** Millions typed in the chosen currency as the pounds the game keeps; nothing for an empty or unreadable input. */
function toValue(input: string): number | undefined {
  const millions = Number(input);
  return input.trim() === "" || !Number.isFinite(millions)
    ? undefined
    : Math.min(MOST_VALUE, Math.max(0, toPounds(millions * 1_000_000)));
}

/** The filter the inputs ask for, or `undefined` while none is in effect. */
export function toPlayerFilter(fields: PlayerFilterFields): PlayerFilter | undefined {
  const filter: PlayerFilter = {
    ...toPersonFilter(fields),
    position: fields.position || undefined,
    minValue: toValue(fields.minValue),
    maxValue: toValue(fields.maxValue),
    minHomeReputation: whole(fields.minHomeReputation, REPUTATION_RANGE),
    maxHomeReputation: whole(fields.maxHomeReputation, REPUTATION_RANGE),
    minCurrentReputation: whole(fields.minCurrentReputation, REPUTATION_RANGE),
    maxCurrentReputation: whole(fields.maxCurrentReputation, REPUTATION_RANGE),
    minWorldReputation: whole(fields.minWorldReputation, REPUTATION_RANGE),
    maxWorldReputation: whole(fields.maxWorldReputation, REPUTATION_RANGE),
    freeAgents: fields.freeAgents || undefined,
    transferListed: fields.transferListed || undefined,
    loanListed: fields.loanListed || undefined,
    madeByGame: fields.newgens === "" ? undefined : fields.newgens === "only",
  };
  return countFilters(filter) > 0 ? filter : undefined;
}

/** How many filters are in effect; the two ends of a range count as one, and each attribute bound as one. */
export function countFilters(filter: PlayerFilter | undefined): number {
  if (!filter) {
    return 0;
  }
  const single = [
    filter.position,
    filter.minValue ?? filter.maxValue,
    filter.minHomeReputation ?? filter.maxHomeReputation,
    filter.minCurrentReputation ?? filter.maxCurrentReputation,
    filter.minWorldReputation ?? filter.maxWorldReputation,
    filter.freeAgents,
    filter.transferListed,
    filter.loanListed,
    filter.madeByGame,
  ].filter((value) => value !== undefined).length;
  return single + countPersonFilters(filter);
}

interface PlayerFilterBarProps {
  fields: PlayerFilterFields;
  onChange: (fields: PlayerFilterFields) => void;
  /** How many filters are in effect, from `countFilters`. */
  active: number;
  /** Whether the game's layout tells women from men: only then is there a choice between them. */
  genderKnown: boolean;
  /** Whether the game's layout places its mark of the players it made: only then can the list keep to or leave them. */
  madeByGameKnown: boolean;
  /** More controls after Clear in the head of the bar, e.g. those of the saved filters. */
  actions?: ReactNode;
}

/** The filter bar of the player list: a button with the number of filters in effect, and the inputs behind it. */
export function PlayerFilterBar({
  fields,
  onChange,
  active,
  genderKnown,
  madeByGameKnown,
  actions,
}: PlayerFilterBarProps) {
  const set = <K extends keyof PlayerFilterFields>(key: K, value: PlayerFilterFields[K]) =>
    onChange({ ...fields, [key]: value });
  const input = <K extends keyof PlayerFilterFields>(key: K) => ({
    value: fields[key],
    onChange: (value: PlayerFilterFields[K]) => set(key, value),
  });

  return (
    <FilterBar active={active} onClear={() => onChange(NO_PLAYER_FILTERS)} actions={actions}>
      <label className="filter-field">
        <span>{text.position}</span>
        <select value={fields.position} onChange={(e) => set("position", e.currentTarget.value)}>
          <option value="">{text.any}</option>
          {POSITION_ORDER.map((key) => (
            <option key={key} value={key}>
              {POSITION_LABELS[key]}
            </option>
          ))}
        </select>
      </label>
      {genderKnown && <GenderInput {...input("gender")} />}
      <AgeInputs min={input("minAge")} max={input("maxAge")} />
      <AbilityInput
        label={text.minCurrentAbility}
        title={text.minCurrentAbilityTitle}
        {...input("minCurrentAbility")}
      />
      <AbilityInput
        label={text.minPotentialAbility}
        title={text.minPotentialAbilityTitle}
        {...input("minPotentialAbility")}
      />
      <RangeInputs
        label={text.value(currencySymbolOf(currency))}
        range={{ min: 0 }}
        step="any"
        min={input("minValue")}
        max={input("maxValue")}
      />
      <RangeInputs
        label={text.reputationHome}
        range={REPUTATION_RANGE}
        min={input("minHomeReputation")}
        max={input("maxHomeReputation")}
      />
      <RangeInputs
        label={text.reputationCurrent}
        range={REPUTATION_RANGE}
        min={input("minCurrentReputation")}
        max={input("maxCurrentReputation")}
      />
      <RangeInputs
        label={text.reputationWorld}
        range={REPUTATION_RANGE}
        min={input("minWorldReputation")}
        max={input("maxWorldReputation")}
      />
      <TextInput label={text.nation} {...input("nation")} />
      <TextInput label={text.club} {...input("club")} />
      <CheckInput label={text.freeAgentsOnly} {...input("freeAgents")} />
      <ContractEndInput {...input("contractExpiresBy")} />
      <CheckInput label={text.transferListedOnly} {...input("transferListed")} />
      <CheckInput label={text.loanListedOnly} {...input("loanListed")} />
      {madeByGameKnown && (
        <label className="filter-field" title={text.newgensTitle}>
          <span>{text.newgens}</span>
          <select
            className="newgens-select"
            value={fields.newgens}
            onChange={(e) => set("newgens", e.currentTarget.value as Newgens)}
          >
            <option value="">{text.any}</option>
            <option value="only">{text.newgensOnly}</option>
            <option value="excluded">{text.newgensExcluded}</option>
          </select>
        </label>
      )}
      <AttributeFilters
        rows={fields.attributes}
        choices={PLAYER_ATTRIBUTES}
        onChange={(rows) => set("attributes", rows)}
      />
    </FilterBar>
  );
}
