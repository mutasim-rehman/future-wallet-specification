const API_BASE = 'http://127.0.0.1:8000';

export interface AssetInput {
  id: string;
  name: string;
  currency: string;
  units: number;
  unit_price: number;
  category: 'liquid' | 'illiquid' | 'yield_generating' | 'volatile';
}

export interface DebtInput {
  id: string;
  name: string;
  currency: string;
  principal: number;
  interest_rate_apy: number;
  minimum_payment: number;
  next_due_date: string;
}

export interface CashFlowInput {
  id: string;
  name: string;
  flow_type: 'income' | 'expense';
  currency: string;
  amount: number;
  start_date: string;
  frequency_days: number;
}

export interface SimulationRequest {
  start_date: string;
  num_days: number;
  base_currency?: string;
  initial_cash: Record<string, number>;
  assets?: AssetInput[];
  debts?: DebtInput[];
  cash_flows?: CashFlowInput[];
}

export interface SimulationResponse {
  final_balance_expected: number;
  final_balance_5th: number;
  final_balance_95th: number;
  collapse_probability: number;
  financial_vibe: string;
  pet_state: string;
  final_credit_score: number;
  final_nav: number;
  final_liquidity_ratio: number;
  final_cash: Record<string, number>;
  is_bankrupt: boolean;
  nav_trajectory: number[];
  liquidity_ratio_trajectory: number[];
  credit_score_trajectory?: number[];
  shock_resilience_trajectory?: number[];
  collapse_timing_density?: number[];
  /** Demo: balance confidence band trajectories */
  nav_5th_trajectory?: number[];
  nav_95th_trajectory?: number[];
  /** Demo: cash flow summary for pie chart */
  income_total?: number;
  expense_total?: number;
}

export async function runSimulation(req: SimulationRequest): Promise<SimulationResponse> {
  const res = await fetch(`${API_BASE}/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

/** Generate realistic mock data for demo mode when backend is unavailable */
export function generateMockResult(req: SimulationRequest): SimulationResponse {
  const numDays = req.num_days;
  const initial = req.initial_cash?.USD ?? 5000;
  const income = req.cash_flows?.find((f) => f.flow_type === 'income')?.amount ?? 4000;
  const expense = req.cash_flows?.find((f) => f.flow_type === 'expense')?.amount ?? 2000;
  const monthlyNet = income - expense;
  const dailyDrift = (monthlyNet / 30) * 0.95;
  const dailyVolatility = 0.002;

  const navTrajectory: number[] = [];
  const nav5thTrajectory: number[] = [];
  const nav95thTrajectory: number[] = [];
  const liqTrajectory: number[] = [];
  let nav = initial;

  for (let d = 0; d < numDays; d++) {
    if (d > 0 && d % 30 === 0) nav += monthlyNet;
    nav += dailyDrift + (Math.random() - 0.5) * nav * dailyVolatility;
    nav = Math.max(nav, 0);
    navTrajectory.push(nav);
    nav5thTrajectory.push(nav * (0.88 + (d / numDays) * 0.06));
    nav95thTrajectory.push(nav * (1.05 + (d / numDays) * 0.08));
    liqTrajectory.push(nav > 0 ? 0.5 + Math.random() * 0.5 : 0);
  }

  const finalNav = nav;
  const isBankrupt = finalNav <= 0;
  const creditScore = Math.min(850, Math.max(300, 650 + (finalNav / 1000) * 2 + (Math.random() - 0.5) * 30));
  const liquidity = finalNav > 0 ? 0.6 + Math.random() * 0.35 : 0;

  const vibe = isBankrupt ? 'stressed' : finalNav > initial * 1.2 ? 'calm' : finalNav > initial ? 'cautious' : 'stressed';
  const pet = isBankrupt ? 'sick' : vibe === 'calm' ? 'healthy' : vibe === 'cautious' ? 'tired' : 'sick';

  const creditTraj = navTrajectory.map((_, i) => creditScore * (0.85 + (i / numDays) * 0.2) + (Math.random() - 0.5) * 20);
  const rsiTraj = liqTrajectory.map((l) => Math.min(1, Math.max(0, l * 1.2 + (Math.random() - 0.5) * 0.2)));
  const collapseDensity = isBankrupt ? Array(numDays).fill(0).map((_, i) => (i === numDays - 1 ? 1 : 0)) : [];

  const numMonths = Math.ceil(numDays / 30);
  const incomeTotal = income * numMonths;
  const expenseTotal = expense * numMonths;

  return {
    final_balance_expected: finalNav,
    final_balance_5th: finalNav * 0.92,
    final_balance_95th: finalNav * 1.08,
    collapse_probability: isBankrupt ? 1 : 0,
    financial_vibe: vibe,
    pet_state: pet,
    final_credit_score: creditScore,
    final_nav: finalNav,
    final_liquidity_ratio: liquidity,
    final_cash: { USD: finalNav },
    is_bankrupt: isBankrupt,
    nav_trajectory: navTrajectory,
    liquidity_ratio_trajectory: liqTrajectory,
    credit_score_trajectory: creditTraj,
    shock_resilience_trajectory: rsiTraj,
    collapse_timing_density: collapseDensity,
    nav_5th_trajectory: nav5thTrajectory,
    nav_95th_trajectory: nav95thTrajectory,
    income_total: incomeTotal,
    expense_total: expenseTotal,
  };
}
