"use client";
import { useState, useMemo } from "react";
import {
  NumberInput, CalcGrid, CalcMain, CalcRail,
  ResultStatement, SumRows, SumRow, Segmented, Field, SplitBar, Legend,
  RailNote, RailStat, RailFormula, ShareLink,
} from "@/components/calc/Calc";
import { useShareLink } from "@/components/calc/useShareLink";
import { RegionPinned } from "@/components/calc/RegionNotice";
import { formatMoney, currencySymbol } from "@/lib/formatters";
import { REGIONS } from "@/lib/locales";

const basicRange = { min: 0, max: 10000000, step: 10000, default: 600000 };
const hraRange = { min: 0, max: 10000000, step: 10000, default: 300000 };
const rentRange = { min: 0, max: 10000000, step: 10000, default: 240000 };

// Pinned to India: the HRA exemption is Section 10(13A) of the Indian Income
// Tax Act, including the metro/non-metro split. No other country has an
// equivalent, so re-denominating it would imply a relief that doesn't exist.

// Which cities get the 50% limit. The Income-tax Rules, 2026 (notified 20 March
// 2026, in force from 1 April 2026 with the Income-tax Act, 2025) added
// Bengaluru, Hyderabad, Pune and Ahmedabad to the original four. For FY 2025-26
// and earlier those four were still 40% cities, so the year matters only there.
const CITIES = [
  { value: "metro", label: "Delhi, Mumbai, Kolkata or Chennai" },
  { value: "new", label: "Bengaluru, Hyderabad, Pune or Ahmedabad" },
  { value: "non", label: "Any other city" },
];
const YEARS = [
  { value: "fy27", label: "FY 2026-27 onward" },
  { value: "fy26", label: "FY 2025-26 or earlier" },
];
const fmt = (n) => formatMoney(n, REGIONS.IN);
const sym = currencySymbol(REGIONS.IN);

export default function HraCalculator() {
  const [basic, setBasic] = useState(basicRange.default);
  const [hra, setHra] = useState(hraRange.default);
  const [rent, setRent] = useState(rentRange.default);
  const [city, setCity] = useState("metro");
  const [year, setYear] = useState("fy27");

  // Inputs round-trip through the URL (Copy link). No ?region=: always rupees.
  const share = useShareLink({
    basic: { value: basic, set: setBasic, min: basicRange.min, max: basicRange.max },
    hra: { value: hra, set: setHra, min: hraRange.min, max: hraRange.max },
    rent: { value: rent, set: setRent, min: rentRange.min, max: rentRange.max },
    city: { value: city, set: setCity, options: ["metro", "new", "non"] },
    year: { value: year, set: setYear, options: ["fy27", "fy26"] },
  }, { region: false });

  const r = useMemo(() => {
    // Exempt HRA = least of the three statutory limits (Section 10(13A)).
    const fifty = city === "metro" || (city === "new" && year === "fy27");
    const cityPct = fifty ? 0.5 : 0.4;
    const limit1 = hra;                              // actual HRA received
    const limit2 = cityPct * basic;                  // 50% (metro) / 40% of Basic+DA
    const limit3 = Math.max(0, rent - 0.1 * basic);  // rent paid − 10% of Basic+DA
    const exempt = Math.min(limit1, limit2, limit3);
    const taxable = Math.max(0, hra - exempt);
    const exemptPct = hra > 0 ? (exempt / hra) * 100 : 0;
    const taxablePct = hra > 0 ? (taxable / hra) * 100 : 0;
    return { fifty, limit1, limit2, limit3, exempt, taxable, exemptPct, taxablePct };
  }, [basic, hra, rent, city, year]);
  const pctLabel = r.fifty ? "50%" : "40%";

  return (
    <CalcGrid>
      <CalcMain>
        <RegionPinned
          code="IN"
          reason="HRA exemption is a Section 10(13A) relief under India's Income Tax Act. No other country has an equivalent, so this stays in rupees."
        />
        <NumberInput
          label="Basic salary + DA (annual)" hint="Your annual Basic plus Dearness Allowance."
          prefix={sym} value={basic} onChange={setBasic}
          min={basicRange.min} max={basicRange.max} step={basicRange.step}
        />
        <NumberInput
          label="HRA received (annual)" hint="House Rent Allowance received over the year."
          prefix={sym} value={hra} onChange={setHra}
          min={hraRange.min} max={hraRange.max} step={hraRange.step}
        />
        <NumberInput
          label="Rent paid (annual)" hint="Total rent you actually paid in the year."
          prefix={sym} value={rent} onChange={setRent}
          min={rentRange.min} max={rentRange.max} step={rentRange.step}
        />
        <Field label="City where you rent">
          <select className="inp" value={city} onChange={(e) => setCity(e.target.value)}>
            {CITIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </Field>
        {city === "new" && (
          <Field label="Financial year">
            <Segmented ariaLabel="Financial year" value={year} onChange={setYear} options={YEARS} />
          </Field>
        )}

        <ResultStatement>
          Of your {fmt(hra)} HRA, <span className="pop">{fmt(r.exempt)}</span> is exempt from tax.
        </ResultStatement>

        <SplitBar a={r.exemptPct} b={r.taxablePct} />
        <Legend left={{ k: "Exempt", v: fmt(r.exempt) }} right={{ k: `Taxable · ${Math.round(r.taxablePct)}%`, v: fmt(r.taxable) }} />

        <SumRows>
          <SumRow label="Actual HRA received" value={fmt(r.limit1)} />
          <SumRow label={`${pctLabel} of Basic + DA`} value={fmt(r.limit2)} />
          <SumRow label="Rent paid − 10% of Basic + DA" value={fmt(r.limit3)} />
        </SumRows>

        <p className="calc-disclaimer">
          Enter all amounts annually. Exempt HRA is the least of the three limits above. The 50% limit applies in Delhi, Mumbai, Kolkata and Chennai, and from FY 2026-27 also in Bengaluru, Hyderabad, Pune and Ahmedabad; every other city uses 40%. Exemption applies only under the old tax regime.
        </p>
      </CalcMain>

      <CalcRail>
        <RailNote title="What you keep tax-free">
          HRA exemption is the least of three statutory limits under Section 10(13A).
        </RailNote>
        <RailStat
          label="Exempt HRA" tone="data"
          value={fmt(r.exempt)}
          sub={`${Math.round(r.exemptPct)}% of the HRA you received`}
        />
        <RailStat
          label="Taxable HRA" tone="loss"
          value={fmt(r.taxable)}
          sub={`${Math.round(r.taxablePct)}% added to taxable income`}
        />
        <RailFormula
          label="The calculation"
          formula={<>Exempt = min(HRA, {pctLabel}×Basic, Rent − 10%×Basic)</>}
          note="Exempt HRA = least of the three limits"
        />
        <ShareLink share={share} />
      </CalcRail>
    </CalcGrid>
  );
}
