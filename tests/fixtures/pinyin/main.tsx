import { useState } from "react";
import { createRoot } from "react-dom/client";
import { ChineseInput } from "../../../apps/web/src/chinese-input.js";
function Fixture() {
  const [value, setValue] = useState(""),
    [enabled, setEnabled] = useState(true),
    [events, setEvents] = useState(""),
    [submitted, setSubmitted] = useState(0),
    [showHelp, setShowHelp] = useState(true),
    [multiline, setMultiline] = useState(false),
    [longValue, setLongValue] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted((n) => n + 1);
      }}
    >
      <label>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        Enable Pinyin
      </label>
      <label><input type="checkbox" checked={showHelp} onChange={(e) => setShowHelp(e.target.checked)} />Show teaching help</label>
      <label><input type="checkbox" checked={multiline} onChange={(e) => setMultiline(e.target.checked)} />Enable multiline editor</label>
      <ChineseInput
        aria-label="Answer"
        enabled={enabled}
        showHelp={showHelp}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onCompositionStart={() => setEvents((s) => s + "start;")}
        onCompositionEnd={() => setEvents((s) => s + "end;")}
        onKeyDown={(e) =>
          setEvents(
            (s) => s + e.key + (e.defaultPrevented ? " consumed;" : ";"),
          )
        }
      />
      {multiline && <ChineseInput aria-label="Long answer" {...{ multiline: true, rows: 5 }} value={longValue} onChange={(e) => setLongValue(e.target.value)} />}
      <output aria-label="Value">{value}</output>
      <output aria-label="Events">{events}</output>
      <output aria-label="Submissions">{submitted}</output>
    </form>
  );
}
createRoot(document.getElementById("root")!).render(<Fixture />);
