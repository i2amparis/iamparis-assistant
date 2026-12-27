import { type ChartContext, type ChartPatch, type Filters, type Plan } from "../shared/types.ts";
import { workspaces } from "../tools/catalog.ts";
import { asPublished, cleanVariable } from "../tools/clean.ts";

const seriesDimensions = ["variable", "region", "modelName", "scenario"] as const;

/** A chart can be read only when it points at a catalogued study and has at least one filter. */
export function usableChart(chart?: ChartContext): chart is ChartContext {
  return Boolean(
    chart?.workspace &&
    workspaces.some((w) => w.code === chart.workspace) &&
    seriesDimensions.some((d) => chart.filters[d]?.length),
  );
}

/** Results-service filters equivalent to the chart's own query. */
export function chartFilters(chart: ChartContext): Filters {
  const filters: Filters = { workspace_code: [chart.workspace!] };
  for (const d of seriesDimensions) if (chart.filters[d]?.length) filters[d] = d === "variable" ? chart.filters[d]!.map(cleanVariable) : chart.filters[d];
  return filters;
}

/** The GraphMaker change that shows a validated plan. Study/workspace come from the catalogue. */
export function planPatch(plan: Plan): ChartPatch {
  const { workspace_code: codes, ...filters } = plan.filters;
  if (filters.variable) filters.variable = asPublished(codes ?? [], filters.variable);
  return {
    title: plan.graphConfig.title,
    selectedStudy: plan.graphConfig.selectedStudy,
    selectedWorkspace: plan.graphConfig.selectedWorkspace,
    queryFilters: {
      ...filters,
      years: [Number(plan.years[0]), Number(plan.years.at(-1))],
    },
    visualizationType: plan.years.length === 1 ? "bar" : "line",
    groupByField: "scenario",
    stackField: "modelName",
  };
}
