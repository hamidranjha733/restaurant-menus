import { Fragment, type ReactNode } from "react";
import { linkHref, sectionId } from "@/lib/guides";

const INLINE_RE = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*(.+?)\*\*/g;

/** Inline markup: "[anchor](slug)" links and "**bold**". An unknown slug stops the build. */
function inline(text: string, where: string): ReactNode[] {
  const out: ReactNode[] = [];
  let pos = 0;
  let k = 0;
  for (const m of text.matchAll(INLINE_RE)) {
    if (m.index! > pos) out.push(text.slice(pos, m.index));
    if (m[1]) {
      const href = m[2].startsWith("/") || m[2].startsWith("#") ? m[2] : linkHref(m[2]);
      if (!href) throw new Error(`${where}: link slug "${m[2]}" does not exist`);
      out.push(
        <a key={k++} href={href}>
          {m[1]}
        </a>,
      );
    } else {
      out.push(<strong key={k++}>{m[3]}</strong>);
    }
    pos = m.index! + m[0].length;
  }
  if (pos < text.length) out.push(text.slice(pos));
  return out;
}

const cells = (row: string) =>
  row
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());

/** Renders guide section text (see the body field in lib/types.ts). */
export function RichText({ text, where }: { text: string; where: string }) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <>
      {blocks.map((b, i) => {
        const lines = b.split("\n").map((l) => l.trim());
        if (lines[0].startsWith("### ")) {
          const h = lines[0].slice(4);
          const rest = lines.slice(1).join("\n");
          return (
            <Fragment key={i}>
              <h3 id={sectionId(h)}>{inline(h, where)}</h3>
              {rest ? <RichText text={rest} where={where} /> : null}
            </Fragment>
          );
        }
        if (lines.every((l) => l.startsWith("|"))) {
          const rows = lines.filter((l) => !/^\|?\s*:?-{2,}/.test(l)).map(cells);
          return (
            <div className="table-scroll" key={i}>
              <table className="menu-table">
                <thead>
                  <tr>
                    {rows[0].map((c, j) => (
                      <th key={j}>{inline(c, where)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(1).map((r, ri) => (
                    <tr key={ri}>
                      {r.map((c, j) => (
                        <td key={j}>{inline(c, where)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (lines.every((l) => /^- /.test(l))) {
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.slice(2), where)}</li>
              ))}
            </ul>
          );
        }
        if (lines.every((l) => /^\d+\. /.test(l))) {
          return (
            <ol key={i}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\d+\. /, ""), where)}</li>
              ))}
            </ol>
          );
        }
        return <p key={i}>{inline(lines.join(" "), where)}</p>;
      })}
    </>
  );
}
