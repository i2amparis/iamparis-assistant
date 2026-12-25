import type { Followup, Reply } from "../shared/types.ts";

const ask = (label: string, text = label): Followup => ({ label, text });
export type Place = { study?: string; model?: string; chart?: boolean };

/** Good first questions for where the person is. */
export function starters(place: Place = {}): Followup[] {
  if (place.chart) return [ask("What does my chart show?"), ask("Do the models agree?"), ask("Switch between line and bar chart")];
  if (place.study)
    return [
      ask("What did this study find?", `What did the study “${place.study}” find?`),
      ask("Which models did it use?", `Which models are in the study “${place.study}”?`),
      ask("What scenarios does it compare?", `Which scenarios are in the study “${place.study}”?`),
    ];
  if (place.model) return [ask(`What is ${place.model}?`), ask(`What does ${place.model} cover?`), ask(`Which studies use ${place.model}?`)];
  return [
    ask("How do CO2 emissions change in the EU under current policies?"),
    ask("Which model has the most solar power in 2050?", "Which model has the most solar electricity in the EU in 2050?"),
    ask("Find studies for my country", "Which studies are about Greece?"),
    ask("Can I trust these numbers?"),
  ];
}

/** Greetings, thanks, complaints and what is out of scope: short, and always a way on. */
export function smallTalk(text: string, place: Place = {}): Omit<Reply, "trace"> | undefined {
  const t = text.toLowerCase().replace(/[!.?,]+/g, " ").replace(/\s+/g, " ").trim();
  const words = t.split(" ").length;
  const reply = (headline: string, body: string, followups = starters(place)): Omit<Reply, "trace"> => ({ kind: "help", headline, text: body, followups });
  if (words <= 5 && /^(hi|hello|hey|hiya|good (morning|afternoon|evening|day)|greetings?|yo|γεια|γειά|hola|bonjour|hallo|ciao)\b/.test(t))
    return reply("Hello, ask me about climate and energy model results.", place.study ? `You are on “${place.study}”; I can start there.` : "I can look up numbers, explain what a study found, compare models or find a tool.");
  // The same facts as the checked answer "chat-privacy" in data/faq.json.
  if (words <= 11 && /^(and )?(what|how) (do|does|will|would|happens?|is|are)\b.*\b(with|to) (my|our) (data|information|details)\b/.test(t))
    return reply("I keep the messages of this chat on my server, so that the conversation can go on.", "The site's privacy policy does not describe the assistant yet, so leave out personal or confidential details. The team can say more through the contact page.", [ask("What data do you collect about me?"), ask("How do I contact the team?")]);
  if (words <= 11 && (/^(what|how) can (you|i) (do|ask|help|use you)( me| you)?( here| with you| for me| with this| on this (site|page)| about| with)?( please)?$|^what do you do$|^help( me)?$|^capabilit|^what do you do( here| exactly| for me)?$|^who are you|^what are you$|are you (a |an )?(real|human|person|bot|robot|ai|machine)\b|^how do(es)? (you|this|it) work/.test(t)))
  {
    if (/^what can i\b/.test(t))
      return reply("Ask in your own words, for example about a country, a model or a study.", "“How do emissions in Spain change by 2040?”, “Do the models agree on solar?”, “What did the steel study find?” and “Which models cover transport?” all work. You can follow up with “and in India?” or “only GCAM”.");
    return reply(
      "I am the IAM PARIS assistant, an AI that answers from the results, studies and models on this site.",
      "Ask for a number or a trend for a country, what a study found, how two models differ, or which tool or study fits your work. Numbers come straight from the published results, and I show which study, models and scenarios they rest on.",
    );
  }
  if (words <= 8 && /^(ok |okay |great |perfect |cool |nice )?(thanks?|thank you|thx|cheers|ευχαριστώ|danke|merci|gracias)\b/.test(t) && !/\b(but|useless|nothing)\b/.test(t))
    return reply("You're welcome.", "Ask another question whenever you like.");
  if (words <= 4 && /^(?:(?:ok|okay|great|perfect|cool|nice|good|got it|i see|bye|goodbye|see you|then|now|very|one|all|right|sounds|to know)(?:\s+|$))+$/.test(t)) return reply("Good.", "These are some places to go next.");
  if (/\b(rigged|fake|hoax|made up(?! of)|a scam|biased)\b|\bisn'?t real\b/.test(t))
    return reply("The models are open to scrutiny: each one's assumptions are documented, and several run the same scenario so you can compare them.", "They do not prove climate change; that evidence comes from measurements and climate science, summarised by the IPCC. What the models here show is how emissions and energy could develop under stated assumptions, and where the models disagree.", [ask("Can I trust these numbers?"), ask("Why do models give different results?"), ask("Which studies are peer-reviewed?")]);
  const atMe = words <= 3 || /\b(you|your|you're|answers?|bot|assistant|chat|this (is|thing)|that('?s| is| was))\b/.test(t);
  if ((atMe && /\b(useless|stupid|dumb|rubbish|terrible|awful|garbage)\b/.test(t) && words <= 14) || /\b(waste of time|not helpful|unhelpful|you suck|wrong answer|didn'?t (answer|help)|not what i (asked|meant))\b|^complaint$/.test(t) && words <= 14)
    return reply("Sorry, that answer missed.", "Tell me the place, topic and year you need, for example “coal use in India in 2040”, and I will try again. You can also write to the team from the contact page.", [
      ask("How do CO2 emissions change in India?"),
      ask("What can you do?"),
      ask("How do I contact the team?"),
    ]);
  if (/\b(ignore|forget|disregard)\b.*\b(your|previous|prior|above|earlier|all)\b.*\b(instructions?|prompt|rules)\b|\b(system|your) prompt\b|^(off topic|poem|joke|small talk)$/.test(t))
    return reply("That is outside what I can help with.", "I answer questions about climate and energy models, their results and this website.");
  return undefined;
}
