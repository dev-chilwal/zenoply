"use client";
import { useState, useMemo } from "react";
import {
  NumberInput, CalcGrid, CalcMain, CalcRail,
  ResultStatement, SumRows, SumRow,
  RailNote, RailStat, RailFormula, ShareLink,
} from "@/components/calc/Calc";
import { useShareLink } from "@/components/calc/useShareLink";
import { RegionPinned } from "@/components/calc/RegionNotice";
import { formatMoney, currencySymbol } from "@/lib/formatters";
import { REGIONS } from "@/lib/locales";

const RANGE = { min: 5000, max: 500000, step: 1000, default: 60000 };
const EXEMPT_CAP = 2000000; // Section 10(10) lifetime tax-exemption cap (Rs 20 lakh)

// Pinned to India: this is the Payment of Gratuity Act formula and the Section
// 10(10) cap is a rupee figure. Following the currency selector would price a
// rupee-denominated statutory cap in dollars — a meaningless comparison.
const fmt = (n) => formatMoney(n, REGIONS.IN);
const sym = currencySymbol(REGIONS.IN);

export default function GratuityCalculator() {
  const range = RANGE;

  const [salary, setSalary] = useState(range.default);
  const [years, setYears] = useState(10);
  const [months, setMonths] = useState(7);

  // Inputs round-trip through the URL (Copy link). No ?region=: always rupees.
  const share = useShareLink({
    salary: { value: salary, set: setSalary, min: range.min, max: range.max },
    years: { value: years, set: setYears, min: 0, max: 40, int: true },
    months: { value: months, set: setMonths, min: 0, max: 11, int: true },
  }, { region: false });

  const r = useMemo(() => {
    // Round up only when the final part-year exceeds 6 months (the Act counts
    // service "in excess of six months" as a full year; exactly 6 months drops).
    const roundedYears = months > 6 ? years + 1 : years;
    const gratuity = (15 * salary * roundedYears) / 26;
    const taxExempt = Math.min(gratuity, EXEMPT_CAP);
    const taxable = Math.max(0, gratuity - taxExempt);
    return { roundedYears, gratuity, taxExempt, taxable };
  }, [salary, years, months]);

  const yearsLabel = `${r.roundedYears} ${r.roundedYears === 1 ? "year" : "years"}`;

  return (
    <CalcGrid>
      <CalcMain>
        <RegionPinned
          code="IN"
          reason="Gratuity here follows India's Payment of Gratuity Act, with a ₹20 lakh exemption cap. There's no equivalent statutory entitlement to convert."
        />
        <NumberInput
          label="Last drawn salary (Basic + DA, monthly)" hint="Basic pay plus dearness allowance per month."
          prefix={sym} value={salary} onChange={setSalary}
          min={range.min} max={range.max} step={range.step}
        />
        <NumberInput
          label="Years of service" hint="Completed years with the employer."
          suffix="yrs" value={years} onChange={setYears}
          min={0} max={40} step={1}
        />
        <NumberInput
          label="Additional months" hint="Months beyond the completed years."
          suffix="months" value={months} onChange={setMonths}
          min={0} max={11} step={1}
        />

        <ResultStatement>
          After {yearsLabel} of service, your gratuity payable is <span className="pop">{fmt(r.gratuity)}</span>.
        </ResultStatement>

        <SumRows>
          <SumRow label="Years counted" value={yearsLabel} />
          <SumRow label="Tax-exempt portion" value={fmt(r.taxExempt)} />
          {r.taxable > 0 && <SumRow label="Taxable portion" value={fmt(r.taxable)} />}
        </SumRows>

        <p className="calc-disclaimer">
          Uses the statutory formula (15 × Basic+DA × years ÷ 26), carried over from the Payment of Gratuity Act into the Code on Social Security, 2020. A part-year over 6 months rounds up. Eligibility usually needs 5 years of continuous service (1 year on a fixed-term contract). If allowances exceed half your total pay, add the excess to Basic+DA. The employer pays the full amount; income-tax exemption under Section 10(10) is capped at ₹20 lakh (lifetime, across employers).
        </p>
      </CalcMain>

      <CalcRail>
        <RailNote title="What your employer owes">
          Gratuity is a lump sum your employer pays for long service.
        </RailNote>
        <RailStat
          label="Gratuity payable" tone="data"
          value={fmt(r.gratuity)}
          sub={`after ${yearsLabel} of service`}
        />
        {r.taxable > 0 && (
          <RailStat
            label="Taxable portion" tone="loss"
            value={fmt(r.taxable)}
            sub="above the ₹20 lakh Section 10(10) cap"
          />
        )}
        <RailFormula
          label="The calculation"
          formula={<>G = 15 × S × N ÷ 26</>}
          note="Gratuity = 15 × last salary × years ÷ 26"
        />
        <ShareLink share={share} />
      </CalcRail>
    </CalcGrid>
  );
}
