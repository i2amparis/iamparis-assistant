/** Deterministic binary64 calculations over a uniquely bound series; no source fetch. */
import { bindScientific, bindingMessage, type Binding, type ScientificRequest } from "./scientific-binding.ts";
export type Calculation = {
  status: string;
  value: number | string | null;
  years: number[];
  observations: [number, number][];
};
const result = (status: string, value: Calculation["value"] = null, years: number[] = [], observations: Calculation["observations"] = []): Calculation => ({status, value, years, observations});
export function calculateScientific(request: ScientificRequest, binding: Binding): Calculation {
  if (binding.status !== "bound") return result(binding.status);
  if (!binding.row) return result("invalid_binding");
  const checked = bindScientific(request, [binding.row], true);
  if (checked.status !== "bound") return result(checked.status);
  const {startYear:a, endYear:b, operation:op} = request.intent;
  const values = binding.row.years as Record<string, unknown>;
  if (op === "maximum") {
    const obs: Calculation["observations"] = [];
    for (const [k,v] of Object.entries(values)) {
      if (/^[0-9]{4}$/.test(k) && Number(k)>=a && Number(k)<=b && typeof v === "number" && Number.isFinite(v)) obs.push([Number(k),v]);
    }
    obs.sort((x,y)=>x[0]-y[0]);
    let maximum = obs[0][1];
    for (const [,v] of obs) if (v>maximum) maximum=v;
    return result("ok", maximum, obs.filter(([,v])=>v===maximum).map(([k])=>k), obs);
  }
  const x = values[String(a)] as number, y = values[String(b)] as number;
  const obs: Calculation["observations"] = a===b ? [[a,x]] : [[a,x],[b,y]];
  if (op === "value") return a===b ? result("ok",x,[a],obs) : result("invalid_range");
  if (op === "direction") return result("ok", y>x?"increase":y<x?"decrease":"unchanged",[a,b],obs);
  if (op === "percentage_change" && x===0) return result("zero_baseline",null,[],obs);
  if (op !== "absolute_change" && op !== "percentage_change") return result("unsupported_operation");
  const delta=y-x;
  if (!Number.isFinite(delta)) return result("numeric_overflow",null,[],obs);
  const value=op==="percentage_change" ? (delta/x)*100 : delta;
  if (op==="percentage_change" && delta!==0 && value===0) return result("numeric_underflow",null,[],obs);
  if (!Number.isFinite(value)) return result("numeric_overflow",null,[],obs);
  return result("ok",value,[a,b],obs);
}
const fmt = (v: number) => String(v);
export function calculationMessage(request: ScientificRequest, binding: Binding, calculation: Calculation): string {
  if (binding.status!=="bound") return bindingMessage(request.intent,binding);
  const {operation:op,startYear:a,endYear:b}=request.intent;
  if (calculation.status!=="ok") return `Recognized scientific operation: ${op}. Calculation unavailable (${calculation.status}). No calculation was performed. No wider scope was tried. Previous query and pending choices are unchanged.`;
  const unit=request.scope.unit;
  let answer: string;
  if (op==="value") answer=`Value in ${a}: ${fmt(calculation.value as number)} ${unit}.`;
  else if (op==="maximum") answer=`Maximum reported value in ${a}–${b} (inclusive): ${fmt(calculation.value as number)} ${unit}; year(s): ${calculation.years.join(", ")}. Compared ${calculation.observations.length} finite reported observations; no interpolation.`;
  else {
    const x=calculation.observations[0][1], y=calculation.observations[calculation.observations.length-1][1];
    if (op==="direction") answer=`Direction between ${a} and ${b}: ${calculation.value} (endpoint comparison, not a monotonic trend).`;
    else if (op==="absolute_change") answer=`Absolute change (end minus start), ${a}–${b}: ${fmt(calculation.value as number)} ${unit}.`;
    else {
      answer=`Percentage change ((end minus start) / start × 100), ${a}–${b}: ${fmt(calculation.value as number)}%.`;
      if (x<0) answer+=" The baseline is negative; this is the signed formula, not a growth-rate interpretation.";
    }
    answer+=` Endpoints: ${a} = ${fmt(x)} ${unit}; ${b} = ${fmt(y)} ${unit}.`;
  }
  const scope=Object.entries(request.scope).map(([k,v])=>`${k}=${v}`).join("; ");
  return `${answer}\nScope: ${scope}.\nSource: IAMPARIS results service (returned rows); completeness and snapshot equivalence are not independently verified. Previous query and pending choices are unchanged.`;
}
