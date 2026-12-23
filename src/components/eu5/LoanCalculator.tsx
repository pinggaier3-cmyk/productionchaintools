import { useMemo, useState } from 'react';
import { fmt, fmtPct } from '../../lib/format';
import { loanCalc } from '../../lib/eu5/data';
import { calculateLoan, DEFAULT_INTEREST, DEFAULT_LOAN_TERM } from '../../lib/eu5/engine';
import { Notes, Num, Row, Stat } from './ui';

const bankruptcy = loanCalc.constants.bankruptcy;

export default function LoanCalculator() {
  const [principal, setPrincipal] = useState(1000);
  const [loanCount, setLoanCount] = useState(1);
  const [interestPct, setInterestPct] = useState(DEFAULT_INTEREST * 100);
  const [term, setTerm] = useState(DEFAULT_LOAN_TERM);

  const result = useMemo(
    () =>
      calculateLoan({
        principal,
        loanCount,
        interestRate: interestPct / 100,
        termMonths: term,
      }),
    [principal, loanCount, interestPct, term],
  );

  return (
    <div className="space-y-6">
      <div className="panel grid gap-4 p-4 md:grid-cols-2">
        <Num label="Loan principal (enter the in-game amount)" value={principal} onChange={setPrincipal} min={0} />
        <Num label="Number of loans" value={loanCount} onChange={setLoanCount} min={0} />
        <label className="text-sm">
          Interest rate: {fmt(interestPct)}% (1%–25%, default 10%)
          <input type="range" min={1} max={25} step={0.1} value={interestPct} onChange={(e) => setInterestPct(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <label className="text-sm">
          Loan term: {term} months (12–360, default 60 for estate loans)
          <input type="range" min={12} max={360} value={term} onChange={(e) => setTerm(Number(e.target.value))} className="mt-2 w-full" />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total principal" value={fmt(result.totalPrincipal)} />
        <Stat label="Total interest (approx.)" value={fmt(result.totalInterest)} />
        <Stat label="Total repayment" value={fmt(result.totalRepayment)} />
        <Stat label="Monthly repayment" value={fmt(result.monthlyRepayment)} />
      </div>

      <div className="panel p-4">
        <h3 className="mb-2 font-semibold text-[#7eb6ff]">Payment breakdown</h3>
        <Row label="Interest rate used" value={fmtPct(result.interestRate * 100)} />
        <Row label="Term used" value={`${result.termMonths} months`} />
        <Row label="Monthly interest (even spread)" value={fmt(result.monthlyInterest)} />
        <Row label="Monthly repayment (principal + interest)" value={fmt(result.monthlyRepayment)} />
        <p className="mt-2 text-sm text-[#c5d0e0]">
          A community guide, not the wiki, states that a 1,000 loan at 10% costs about 100 interest in total. This tool labels total interest as principal × interest rate and does not claim compounding.
        </p>
      </div>

      <div className="panel p-4">
        <h3 className="mb-2 font-semibold text-[#7eb6ff]">Patch 1.4.10 bankruptcy penalties</h3>
        <Row label="Stability" value={String(bankruptcy.stability)} />
        <Row label="Gold reset to" value={String(bankruptcy.gold_reset_to)} />
        <Row label="Buildings downgraded" value={`${bankruptcy.buildings_downgraded_percent}%`} />
        <Row label="Duration" value={`${bankruptcy.duration_months} months`} />
        <Row label="Inflation change define" value={fmtPct(bankruptcy.inflation_change_percent_define * 100)} />
        <Row label="Control change define" value={fmtPct(bankruptcy.control_change_percent_define * 100)} />
        <Row label="Total loan capacity" value={fmtPct(bankruptcy.total_loan_capacity * 100)} />
        <Row label="Construction speed" value={fmtPct(bankruptcy.construction_speed * 100)} />
        <Row label="Crown power" value={fmtPct(bankruptcy.crown_power * 100)} />
        <p className="mt-2 text-sm text-[#c5d0e0]">
          Loan repay grace period: {loanCalc.constants.loan_repay_grace_period_months} months. Defines also list estate loan size 0.5, minimum estate loan 2, loan minimum amount 10, bond size 2, and minimum bond size 10. Those size defines do not document a usable loan-size formula.
        </p>
      </div>

      <Notes>
        <p>Enter loan principal yourself. Estate and bank loan size formulas are omitted: ESTATE_LOAN_SIZE = 0.5 exists, but its base is undocumented.</p>
        <p>Interest defaults to 10% and is clamped to 1%–25%. Estate loans default to 60 months. Duration is clamped to 12–360 months.</p>
        <p>Loans are repaid monthly over the duration. Monthly figures here spread principal and the approximate total interest evenly across the term.</p>
        <p>Bankruptcy trigger is negative gold with no borrowing left. No numeric debt threshold is documented. Inflation per loan is also omitted. Minting above the threshold adds +0.5% inflation per 1% above threshold, and inflation decays −0.1% per month.</p>
        <p>Creditworthiness effects on interest come from a community guide and are not wiki-verified, so they are not applied automatically.</p>
      </Notes>
    </div>
  );
}
