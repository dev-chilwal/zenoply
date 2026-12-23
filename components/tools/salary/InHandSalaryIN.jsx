"use client";
// India take-home pay — CTC-based, tied to the chosen tax regime.
// Pinned to INR: the maths is Indian statute (PF, gratuity, professional tax,
// old/new regime slabs), so re-denominating it would be meaningless.

import { useState, useMemo } from "react";
import {
  NumberInput, Segmented, CalcMain, CalcRail,
  ResultStatement, SumRows, SumRow, Donut,
  RailNote, RailStat, RailFormula, ShareLink,
} from "@/components/calc/Calc";
import { useShareLink } from "@/components/calc/useShareLink";
import { formatMoney, currencySymbol } from "@/lib/formatters";
import { REGIONS } from "@/lib/locales";
import { NEW_REGIME, OLD_REGIME, TAX_YEAR, computeTax } from "@/lib/incometax";

const fmt = (n) => formatMoney(n, REGIONS.IN);
const sym = currencySymbol(REGIONS.IN);

export default function InHandSalaryIN() {
  const [ctc, setCtc] = useState(1200000);
  const [basicPct, setBasicPct] = useState(50);
  const [pt, setPt] = useState(200); // monthly professional tax
  const [regime, setRegime] = useState("new");

  // Inputs and ?region= round-trip through the URL (Copy link).
  const share = useShareLink({
    ctc: { value: ctc, set: setCtc, min: 0, max: 1e15 },
    basic: { value: basicPct, set: setBasicPct, min: 30, max: 60 },
    pt: { value: pt, set: setPt, min: 0, max: 300 },
    regime: { value: regime, set: setRegime, options: ["new", "old"] },
  });

  const r = useMemo(() => {
    const basic = ctc * (basicPct / 100);
    const employerPF = 0.12 * basic;
    const gratuity = 0.0481 * basic;
    const gross = Math.max(0, ctc - employerPF - gratuity);
    const employeePF = 0.12 * basic;
    const cfg = regime === "new" ? NEW_REGIME : OLD_REGIME;
    const taxable = Math.max(0, gross - cfg.standardDeduction);
    const tax = computeTax(taxable, cfg);
    const annualTax = tax.total;
    const annualPT = pt * 12;
    const netAnnual = Math.max(0, gross - employeePF - annualPT - annualTax);
    return { gross, employerPF, gratuity, employeePF, annualPT, annualTax, netAnnual, monthly: netAnnual / 12, tax };
  }, [ctc, basicPct, pt, regime]);

  return (
    <>
      <CalcMain>
        <NumberInput
          label="Annual CTC" hint="Total cost to company, per year."
          prefix={sym} value={ctc} onChange={setCtc}
          min={300000} max={10000000} step={50000}
        />
        <NumberInput
          label="Basic (% of CTC)" hint="Basic pay as a share of CTC."
          suffix="%" value={basicPct} onChange={setBasicPct}
          min={30} max={60} step={1}
        />
        <NumberInput
          label="Professional tax (monthly)" hint="State professional tax deducted each month."
          prefix={sym} value={pt} onChange={setPt}
          min={0} max={300} step={50}
        />
        <Segmented
          ariaLabel="Tax regime"
          value={regime}
          onChange={setRegime}
          options={[{ value: "new", label: "New regime" }, { value: "old", label: "Old regime" }]}
        />

        <ResultStatement>
          Your monthly in-hand salary is <span className="pop">{fmt(r.monthly)}</span>.
        </ResultStatement>

        <Donut
          caption="Where your CTC goes each year"
          format={fmt}
          parts={[
            { label: "In-hand pay", value: r.netAnnual },
            { label: "Income tax", value: r.annualTax },
            { label: "PF (yours + employer's)", value: r.employeePF + r.employerPF },
            { label: "Gratuity (paid on leaving)", value: r.gratuity },
            { label: "Professional tax", value: r.annualPT },
          ]}
          center={ctc > 0 ? { value: `${Math.round((r.netAnnual / ctc) * 100)}%`, label: "reaches you" } : null}
          total={{ label: "Annual CTC", value: fmt(ctc) }}
        />

        <SumRows>
          <SumRow label="Annual in-hand" value={fmt(r.netAnnual)} />
          <SumRow label="Gross salary (CTC − employer PF & gratuity)" value={fmt(r.gross)} />
          <SumRow label="Employee PF (annual)" value={fmt(r.employeePF)} />
          <SumRow label="Professional tax (annual)" value={fmt(r.annualPT)} />
          <SumRow label="Income tax (annual)" value={fmt(r.annualTax)} />
          {r.tax.surcharge > 0 && (
            <SumRow label={`Surcharge included in that (${r.tax.surchargeRate}%${r.tax.relief > 0 ? ", after marginal relief" : ""})`} value={fmt(r.tax.surcharge)} />
          )}
        </SumRows>

        <p className="calc-disclaimer">
          Estimate for FY {TAX_YEAR.fy}. Assumes Basic = the chosen % of CTC, employer and employee PF at 12% of Basic, gratuity at 4.81% of Basic, and income tax on (gross − standard deduction) under the selected regime, including surcharge above ₹50 lakh of taxable income (with marginal relief) and 4% cess. Actual pay slips vary with your company&apos;s CTC structure, PF wage ceiling and other allowances. Figures in ₹.
        </p>
      </CalcMain>

      <CalcRail>
        <RailNote title="What lands in your account">
          In-hand pay is your gross salary minus PF, professional tax and income tax.
        </RailNote>
        <RailStat
          label="Annual in-hand" tone="data"
          value={fmt(r.netAnnual)}
          sub={`${fmt(r.monthly)} per month`}
        />
        <RailStat
          label="Income tax (annual)" tone="loss"
          value={fmt(r.annualTax)}
          sub={`${regime === "new" ? "New" : "Old"} regime, FY ${TAX_YEAR.fy}`}
        />
        <RailFormula
          label="The calculation"
          formula={<>In-hand = Gross − PF − PT − Tax</>}
          note="Gross = CTC − employer PF − gratuity; tax on (gross − standard deduction)."
        />
        <ShareLink share={share} />
      </CalcRail>
    </>
  );
}
