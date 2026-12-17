// CodeMirror 6 editor for the panel. Bundled by esbuild into panel/editor.js (see package.json "build").
import { EditorState, Compartment } from "@codemirror/state";
import { EditorView, keymap, drawSelection, highlightActiveLine, placeholder } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { StreamLanguage, indentUnit, bracketMatching, indentOnInput, syntaxHighlighting, defaultHighlightStyle } from "@codemirror/language";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { searchKeymap } from "@codemirror/search";
import { markdown, markdownKeymap } from "@codemirror/lang-markdown";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import { json } from "@codemirror/lang-json";
import { ruby } from "@codemirror/legacy-modes/mode/ruby";
import { shell } from "@codemirror/legacy-modes/mode/shell";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { oneDarkHighlightStyle } from "@codemirror/theme-one-dark";

const LANGS = {
  md: () => markdown(), markdown: () => markdown(),
  rb: () => StreamLanguage.define(ruby), sh: () => StreamLanguage.define(shell), bash: () => StreamLanguage.define(shell), zsh: () => StreamLanguage.define(shell),
  py: () => python(), ts: () => javascript({ typescript: true }), js: () => javascript(), json: () => json(), sql: () => sql(),
};
const langFor = (name) => (LANGS[(name.split(".").pop() || "").toLowerCase()] || (() => []))();

const theme = EditorView.theme({
  "&": { height: "100%", backgroundColor: "var(--bg)", color: "var(--fg)", fontSize: "13px" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--mono)", lineHeight: "1.55", overflow: "auto" },
  ".cm-content": { padding: "12px 0", caretColor: "var(--fg)" },
  ".cm-line": { padding: "0 12px" },
  ".cm-activeLine": { backgroundColor: "rgba(255,255,255,.03)" },
  ".cm-cursor": { borderLeftColor: "var(--fg)" },
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": { backgroundColor: "#3d4f66" },
  ".cm-matchingBracket": { backgroundColor: "rgba(240,201,74,.25)", outline: "none" },
  ".cm-placeholder": { color: "var(--muted)" },
  ".cm-panels": { backgroundColor: "var(--surface)", color: "var(--fg)" },
}, { dark: true });

/** Mounts an editor in `parent`. onChange fires on edits; onSave on Mod-s. */
function create(parent, { doc, name, onChange, onSave }) {
  const lang = new Compartment();
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [
        theme, syntaxHighlighting(oneDarkHighlightStyle), syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        lang.of(langFor(name)), indentUnit.of("  "), EditorState.tabSize.of(2),
        history(), drawSelection(), highlightActiveLine(), bracketMatching(), closeBrackets(), indentOnInput(), EditorView.lineWrapping,
        placeholder("Write here. Saves on its own."),
        keymap.of([{ key: "Mod-s", preventDefault: true, run: () => { onSave(); return true; } }, ...markdownKeymap, ...closeBracketsKeymap, ...searchKeymap, ...historyKeymap, indentWithTab, ...defaultKeymap]),
        EditorView.updateListener.of((u) => { if (u.docChanged) onChange(); }),
      ],
    }),
  });
  return {
    value: () => view.state.doc.toString(),
    setName: (n) => view.dispatch({ effects: lang.reconfigure(langFor(n)) }),
    focus: () => view.focus(),
    destroy: () => view.destroy(),
  };
}
// Markdown to sanitized HTML for the preview. Links open outside the frame.
DOMPurify.addHook("afterSanitizeAttributes", (n) => { if (n.tagName === "A") { n.setAttribute("target", "_blank"); n.setAttribute("rel", "noopener noreferrer"); } });
const render = (md) => DOMPurify.sanitize(marked.parse(md, { gfm: true, breaks: true }), { USE_PROFILES: { html: true } });
window.ScratchEditor = { create, render };
