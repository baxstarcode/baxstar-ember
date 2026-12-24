// Loads Ember 2.0's logic (dates, board, commands) in plain Node, cut from the source files
// themselves. Each call gets its own storage, so tests never share a board.
import { readFileSync } from "node:fs";

export const dir = new URL("../src/ember2/", import.meta.url);
const code = ["05-logic.jsx", "10-board.jsx", "15-intent.jsx", "17-contacts.jsx", "35-crew.jsx"].map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
export function load(saved = {}, { full = () => false, fetch, crew = false } = {}) {
  const store = new Map(Object.entries(saved).map(([k, v]) => [k, JSON.stringify(v)]));
  const localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { if (full()) throw new DOMException("full", "QuotaExceededError"); store.set(k, String(v)); } };
  const window = { addEventListener() {}, open: (u) => opened.push(u) }, opened = [];
  const skins = [];
  const names = "e2DayKey,e2AddDays,e2When,e2SortLine,e2Sun,e2Moon,e2Ice,e2Levels,e2Quiet,e2Streak,e2Merge,e2GCal,e2Phone,e2Unlink,e2ValidBoard,e2Starter,e2Board,e2Do,e2Undo,e2Intent,e2TakeActions,e2BoardContext,e2TopThree,e2BlocksOn,e2TodayList,e2Someday,e2Restore,e2SyncNow,e2Sync,e2Settings,e2AskedToSave,e2TimerLeft,e2Clock,e2OnDay,e2Live,E2_COMMANDS,e2NeedKind,e2NeedsSplit,e2AskedOfApp,e2SelfRules,e2WallBoards,e2WallKind,e2WallSides,e2CrewCalled,e2CrewFor,e2CrewTurn,e2CrewNow,e2CrewManner,e2CrewStore,e2Contact,e2ContactParts,e2ContactStart,e2ContactIntent,e2ContactTap,e2ContactType,e2ContactHalt,e2ContactLink,e2ContactReturn,e2ContactConnect,E2_ASK_MS";
  const api = new Function("useState", "useEffect", "localStorage", "window", "document", "E2_PLACES", "e2SetPlace", "e2Place", "E2_LINKS", "fetch", "EMBER_VOICES", "EMBER_VOICE", "liveDataNeed", "WEB_REQUEST", "WEATHER_Q", `${code}\nreturn {${names}};`)(
    () => [0, () => {}], () => {}, localStorage, window, {}, [{ id: "engine", name: "The Engine Room", built: true }, { id: "throne", name: "The Furnace Throne", built: true }, { id: "icehouse", name: "The Ice House", built: true }, { id: "valves", name: "The Valve Room", built: false }], (k) => skins.push(k), (id) => ({ crew, id: skins.at(-1) || "engine", name: { throne: "The Furnace Throne", icehouse: "The Ice House" }[skins.at(-1)] || "The Engine Room" }), [{ key: "quo", label: "Quo", url: "https://my.quo.com" }], fetch, [["elevenlabs-declan", "Declan"], ["elevenlabs-storm", "Storm"], ["elevenlabs-maven", "Maven"]], "en-US-AriaNeural", (q) => (/calendar|email|call/i.test(q) ? "calendar" : null), /search the web/i, /weather/i);
  return { ...api, store, opened, skins };
}
