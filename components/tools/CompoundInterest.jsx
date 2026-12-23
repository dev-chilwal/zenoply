"use client";
import { useState, useMemo, useEffect } from "react";
import {
  NumberInput, CalcGrid, CalcMain, CalcRail,
  ResultStatement, MiniChart, SumRows, SumRow,
  RailNote, RailStat, RailFormula, Field, SplitBar, Legend, ShareLink,
} from "@/components/calc/Calc";
import { useRegion } from "@/components/LocaleContext";
import { useShareLink } from "@/components/calc/useShareLink";
import { formatMoney, currencySymbol } from "@/lib/formatters";
import { yearPoints } from "@/lib/chartPoints";
import { moneyRange, MONEY_BASE } from "@/lib/locales";
import { realTerms } from "@/lib/realReturn";

const FREQ = { Annually: 1, "Half-yearly": 2, Quarterly: 4, Monthly: 12 };

export default function CompoundInterest() {
  const reg = useRegion();
  const range = useMemo(() => moneyRange(MONEY_BASE.lumpsum, reg.scale), [reg.scale]);
  const sym = currencySymbol(reg);
  const fmt = (n) => formatMoney(n, reg);
  const fmtCompact = (n) => formatMoney(n, reg, { notation: "compact" });

  const [principal, setPrincipal] = useState(range.default);
  const [rate, setRate] = useState(8);
  const [years, setYears] = useState(5);
  const [freq, setFreq] = useState("Annually");
  const [inflPct, setInflPct] = useState(0);

  useEffect(() => { setPrincipal(range.default); }, [reg.code]); // eslint-disable-line react-hooks/exhaustive-deps

  // Inputs round-trip through the URL (Copy link). Must follow the reset above.
  const share = useShareLink({
    principal: { value: principal, set: setPrincipal, min: 0, max: 1e15 },
    rate: { value: rate, set: setRate, min: 0, max: 100 },
    years: { value: years, set: setYears, min: 1, max: 100 },
    freq: { value: freq, set: setFreq, options: Object.keys(FREQ) },
    inflPct: { value: inflPct, set: setInflPct, min: 0, max: 100 },
  });

  const r = useMemo(() => {
    const nfreq = FREQ[freq];
    const amount = principal * Math.pow(1 + rate / 100 / nfreq, nfreq * years);
    const interest = amount - principal;
    const pPct = amount > 0 ? (principal / amount) * 100 : 0;
    const iPct = amount > 0 ? (interest / amount) * 100 : 0;
    const xs = yearPoints(years);
    const series = xs.map((y) => principal * Math.pow(1 + rate / 100 / nfreq, nfreq * y));
    const real = realTerms({
      future: amount, years, inflPct,
      nominalRatePct: (Math.pow(1 + rate / 100 / nfreq, nfreq) - 1) * 100,
    });
    return { amount, interest, pPct, iPct, xs, series, real };
  }, [principal, rate, years, freq, inflPct]);

  const yearsLabel = `${years} ${years === 1 ? "year" : "years"}`;

  return (
    <CalcGrid>
      <CalcMain>
        <NumberInput
          label="Principal amount" hint="The lump sum you invest today."
          prefix={sym} value={principal} onChange={setPrincipal}
          min={range.min} max={range.max} step={range.step}
        />
        <NumberInput
          label="Interest rate (p.a.)" hint="Annual rate of return."
          suffix="%" value={rate} onChange={setRate}
          min={0.5} max={30} step={0.5}
        />
        <NumberInput
          label="Time period" hint="How long the money stays invested."
          suffix="yrs" value={years} onChange={setYears}
          min={1} max={40} step={1}
        />
        <Field label="Compounding frequency">
          <select className="inp" value={freq} onChange={(e) => setFreq(e.target.value)}>
            {Object.keys(FREQ).map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </Field>
        <NumberInput
          label="Inflation (p.a.)" hint="Expected average price rise. Leave at 0 to see nominal figures only."
          suffix="%" value={inflPct} onChange={setInflPct}
          min={0} max={15} step={0.5}
        />

        <ResultStatement>
          After {yearsLabel}, {fmt(principal)} grows to <span className="pop">{fmt(r.amount)}</span>.
          {inflPct > 0 && <> In today&apos;s money that is <span className="pop">{fmt(r.real.todayValue)}</span> at {inflPct}% inflation.</>}
        </ResultStatement>

        <MiniChart
          series={r.series} xs={r.xs}
          format={fmtCompact}
          caption="Value over time"
        />

        <SplitBar a={r.pPct} b={r.iPct} />
        <Legend
          left={{ k: "Principal", v: fmt(principal) }}
          right={{ k: `Interest · ${Math.round(r.iPct)}%`, v: fmt(r.interest) }}
        />

        <SumRows>
          <SumRow label="Principal invested" value={fmt(principal)} />
          <SumRow label="Interest earned" value={fmt(r.interest)} />
          <SumRow label="Maturity value" value={fmt(r.amount)} />
          {inflPct > 0 && <SumRow label="Maturity in today's money" value={fmt(r.real.todayValue)} />}
          {inflPct > 0 && <SumRow label="Real return (p.a.)" value={`${r.real.realRate.toFixed(2)}%`} />}
        </SumRows>
      </CalcMain>

      <CalcRail>
        <RailNote title="The power of compounding">
          Interest earns interest, so your money grows faster the longer it stays invested.
        </RailNote>
        <RailStat
          label="Maturity value" tone="data"
          value={fmt(r.amount)}
          sub={`after ${yearsLabel} at ${rate}% p.a.`}
        />
        <RailStat
          label="Interest earned" tone="data"
          value={fmt(r.interest)}
          sub={`${Math.round(r.iPct)}% of the maturity value`}
        />
        <RailFormula
          label="The calculation"
          formula={<>A = P × (1 + r/n)<sup>n·t</sup></>}
          note={"Amount = principal × (1 + rate/freq) ^ (freq × years)"
            + (inflPct > 0 ? " · Today's money = amount ÷ (1 + inflation)^years" : "")}
        />
        <ShareLink share={share} />
      </CalcRail>
    </CalcGrid>
  );
}
