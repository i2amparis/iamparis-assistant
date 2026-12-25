/** Wording that asks for a tool: a general word for one, not the words in tool titles. */
const toolNoun =
  /\b(tools?|apps?|applications?|platforms?|dashboards?|calculators?|simulators?|emulators?|portals?|software|web ?sites?|(python|r) packages?|games?|data ?(sets?|bases?|platforms?|portals?|sources?))\b/i;
/** Whether the text uses a general word for a tool ("is there a dashboard for…"). */
export const asksForTool = (text: string) => toolNoun.test(text);
