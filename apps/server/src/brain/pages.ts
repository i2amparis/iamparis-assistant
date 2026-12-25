/** The pages of the site by the names people use for them, and what each is for. */
export type SitePage = { path: string; title: string; purpose: string; next: string[] };
const pages: [RegExp, SitePage][] = [
  [/\b(sdg|sustainable development)\b/, { path: "/models/sdg", title: "SDG coverage matrix", purpose: "It shows which models can say something about each Sustainable Development Goal.", next: ["Which models cover health?", "Which model should I use?"] }],
  [/\b(model comparison|compar\w+ (the )?models|models? side by side)\b/, { path: "/models/comparison", title: "Model comparison", purpose: "Put models side by side: sectors, policies, regions and time steps.", next: ["Compare GCAM and TIAM", "Which model should I use?"] }],
  [/\b(app(lication)? library|applications|tool library)\b/, { path: "/application_library", title: "Application library", purpose: "A catalogue of climate and energy tools: maps, dashboards, datasets, models and games.", next: ["Tools with interactive maps", "Is there a game about climate policy?"] }],
  [/\b(data ?stories|stories)\b/, { path: "/datastories", title: "Data stories", purpose: "Short illustrated pages that explain one finding with charts.", next: ["Where did the recovery money go?", "What stands in the way of mitigation in Kenya?"] }],
  [/\b(studio|chart (builder|editor)|configurable analysis|analysis page|visuali[sz]er)\b/, { path: "/analysis", title: "Studio", purpose: "Choose a study, variable, region, models and scenarios, and make your own chart from them.", next: ["How do I save a chart?", "How do I download the data?"] }],
  [/\b(workspace|my dashboard|scientific module|my charts|my uploads)\b/, { path: "/scientific_module", title: "My workspace", purpose: "Signed-in users find their uploads, studies and saved charts here.", next: ["How do I upload results?", "How do I get an account?"] }],
  [/\b(sign ?in|log ?in|login)\b/, { path: "/login", title: "Sign in", purpose: "Reading, charting and downloading need no account. An account lets a team save charts and publish studies.", next: ["How do I get an account?", "Do I need an account?"] }],
  [/\b(register|sign ?up|create an account)\b/, { path: "/register", title: "Register", purpose: "An account lets a team save charts, upload results and publish studies.", next: ["Do I need an account?", "How do I upload results?"] }],
  [/\b(docs?|documentation|manual|guides?|tutorial)\b/, { path: "/docs", title: "Documentation", purpose: "It explains uploading results, creating studies, charts and folders, with a tutorial.", next: ["What format do results need?", "How do I upload results?"] }],
  [/\b(privacy|cookies?)\b/, { path: "/privacy", title: "Privacy and cookies", purpose: "What the site stores about you, and why.", next: ["Who can read my chat?", "Who is behind IAM PARIS?"] }],
  [/\bcontact\b/, { path: "/contact", title: "Contact", purpose: "Write to the team that runs the platform.", next: ["Who is behind IAM PARIS?", "How do I report an error?"] }],
  [/\bprojects?\b/, { path: "/projects", title: "Projects", purpose: "The research projects that publish their studies here.", next: ["What is IAM COMPACT about?", "Who funds this?"] }],
  [/\bmodels?\b/, { path: "/models", title: "Models", purpose: "Every documented model, with filters for sector, policy, region and goal.", next: ["Which models cover transport?", "Compare GCAM and TIAM"] }],
  [/\b(results?|stud(y|ies))\b/, { path: "/results", title: "Results", purpose: "All published studies, with filters for project, sector, region and topic. Each one has findings, charts and its data.", next: ["Which studies are about Greece?", "What did the EU path to net zero study find?"] }],
  [/\bdata ?sets?\b/, { path: "/results", title: "Results", purpose: "Every study here has its data to filter and download. Datasets made by others are in the application library.", next: ["How do I download the data?", "Datasets about emissions"] }],
  [/\b(home ?page|home|start page|main page)\b/, { path: "/", title: "Home", purpose: "The start page, with the latest studies and stories.", next: ["What can I do here?", "Which studies are there?"] }],
];
const wantsPage = /^\s*(please |can you |could you )?(open|go to|take me to|bring me to|show me|get me to|navigate to|i want to (see|open|go to)|where (is|are|can i (find|see)|do i find|'s)|how do i get to|link to)\b/i;
/** The page a message asks to be taken to: it says so, and names little else. */
export function pageAsked(text: string): SitePage | undefined {
  const t = text.toLowerCase().replace(/[?.!“”"]/g, " ").trim();
  const bare = /^(sign ?in|log ?in|login|register|sign ?up|contact|documentation|docs|home|projects|privacy)( page)?$/.test(t);
  if (!bare && (!wantsPage.test(t) || t.split(/\s+/).length > 10)) return undefined;
  const hit = pages.find(([p]) => p.test(t));
  if (!hit) return undefined;
  // "Show me studies about hydrogen" is a search, not the way to a page.
  const rest = t.replace(wantsPage, " ").replace(hit[0], " ").replace(/\b(the|a|an|all|your|list|catalogue|catalog|overview|collection|of|page|pages|section|site|website|iam|paris|here|to|me|find|see|is|are|for|on)\b/g, " ").trim();
  return rest ? undefined : hit[1];
}
export const pageAt = (path: string) => pages.find(([, p]) => p.path === path)?.[1] ?? (/^\/visualiser/.test(path) ? pages.find(([, p]) => p.path === "/analysis")![1] : /^\/docs/.test(path) ? pages.find(([, p]) => p.path === "/docs")![1] : undefined);
