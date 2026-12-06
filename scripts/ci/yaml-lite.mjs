// scripts/ci/yaml-lite.mjs: a small YAML reader for the repository's own CI files (.github/**), with no dependency.
//
// It reads the subset those files are written in: block mappings and sequences, plain, single- and double-quoted
// scalars, one-line flow collections ([a, b], {a: b}), block scalars (| |- |+ > >- >+), comments and one leading
// "---". Scalars follow the YAML 1.2 core schema, as GitHub reads workflows ("on" stays a string). Anything outside
// that subset (anchors, aliases, tags, multi-line plain or flow scalars, several documents) is refused with the line
// number: a CI file that needs more YAML than this should say so loudly, not be half read.
//
// usage: import { parseYaml } from "./yaml-lite.mjs"; parseYaml(text, "file name for errors")

export function parseYaml(text, name = "<yaml>") {
  const raw = text.replace(/\r\n?/g, "\n").split("\n");
  if (raw.length && raw[raw.length - 1] === "") raw.pop();
  const fail = (i, msg) => { throw new Error(`${name}:${i + 1}: ${msg}`); };
  // Logical lines: indent and content without the comment. Blank and comment-only lines are kept as null so that
  // block scalars, which read the raw lines, still see them.
  // A line that cannot be read is only an error if the parser reaches it: inside a block scalar it is just text.
  const lines = raw.map((l, i) => {
    const indent = l.match(/^ */)[0].length;
    try {
      if (/\t/.test(l.match(/^[ \t]*/)[0])) fail(i, "tab in indentation");
      const content = stripComment(l.slice(indent), i);
      return content === "" ? null : { indent, text: content };
    } catch (err) {
      return { indent, text: l.slice(indent), err };
    }
  });
  let i = 0;
  while (i < lines.length && lines[i] === null) i++;
  if (i < lines.length && lines[i].indent === 0 && lines[i].text === "---") i++;
  for (let k = i; k < lines.length; k++) {
    if (lines[k] && lines[k].indent === 0 && (lines[k].text === "---" || lines[k].text === "...")) fail(k, "several documents are not supported");
  }

  function stripComment(s, ln) {
    if (s.startsWith("#")) return "";
    // A comment starts at " #" outside a quoted scalar. Quotes count only where a scalar starts with one.
    let out = "", q = null;
    for (let k = 0; k < s.length; k++) {
      const c = s[k];
      if (q) {
        out += c;
        if (q === "'" && c === "'" && s[k + 1] === "'") { out += "'"; k++; continue; }
        if (q === '"' && c === "\\") { out += s[k + 1] ?? ""; k++; continue; }
        if (c === q) q = null;
        continue;
      }
      if (c === "#" && k > 0 && /\s/.test(s[k - 1])) break;
      if (c === "'" || c === '"') {
        const before = out.replace(/ +$/, ""), spaced = out.endsWith(" ");
        if (before === "" || /[\[{,]$/.test(before) || (spaced && /(^|\s)-$/.test(before)) || (spaced && /:$/.test(before))) q = c;
      }
      out += c;
    }
    if (q) fail(ln, "unterminated quoted scalar (multi-line quoted scalars are not supported)");
    return out.replace(/\s+$/, "");
  }

  function next(from) {
    let k = from;
    while (k < lines.length && lines[k] === null) k++;
    if (k < lines.length && lines[k].err) throw lines[k].err;
    return k;
  }

  // Where the key ends: the first ": " (or a final ":") outside quotes. -1 when the text is not "key: value".
  function keyEnd(s) {
    if (s.startsWith("[") || s.startsWith("{")) return -1;
    let k = 0;
    if (s[0] === '"' || s[0] === "'") {
      const q = s[0];
      for (k = 1; k < s.length; k++) {
        if (q === '"' && s[k] === "\\") { k++; continue; }
        if (q === "'" && s[k] === "'" && s[k + 1] === "'") { k++; continue; }
        if (s[k] === q) break;
      }
      k++;
      return s[k] === ":" && (k + 1 === s.length || s[k + 1] === " ") ? k : -1;
    }
    for (; k < s.length; k++) if (s[k] === ":" && (k + 1 === s.length || s[k + 1] === " ")) return k;
    return -1;
  }

  function isSeq(t) { return t === "-" || t.startsWith("- "); }

  function parseBlock(indent) {
    i = next(i);
    if (i >= lines.length) return null;
    const l = lines[i];
    if (l.indent < indent) return null;
    return isSeq(l.text) ? parseSeq(l.indent) : parseMap(l.indent);
  }

  function parseMap(indent) {
    const obj = {};
    for (i = next(i); i < lines.length; i = next(i)) {
      const l = lines[i];
      if (l.indent < indent) break;
      if (l.indent > indent) fail(i, "unexpected indentation");
      if (isSeq(l.text)) break;
      const e = keyEnd(l.text);
      if (e < 0) fail(i, `expected "key: value", got ${JSON.stringify(l.text)}`);
      const key = String(scalar(l.text.slice(0, e).trim(), i));
      if (Object.prototype.hasOwnProperty.call(obj, key)) fail(i, `duplicate key ${JSON.stringify(key)}`);
      obj[key] = value(l.text.slice(e + 1).trim(), indent, true);
    }
    return obj;
  }

  function parseSeq(indent) {
    const arr = [];
    for (i = next(i); i < lines.length; i = next(i)) {
      const l = lines[i];
      if (l.indent < indent) break;
      if (l.indent > indent) fail(i, "unexpected indentation");
      if (!isSeq(l.text)) break;
      const rest = l.text.slice(1).replace(/^ +/, "");
      if (rest === "") { i++; arr.push(parseBlock(indent + 1)); continue; }
      const off = l.text.length - rest.length;
      if (keyEnd(rest) >= 0) {
        // "- key: value": the mapping goes on at the column of its first key.
        lines[i] = { indent: indent + off, text: rest };
        arr.push(parseMap(indent + off));
      } else if (isSeq(rest)) {
        lines[i] = { indent: indent + off, text: rest };
        arr.push(parseSeq(indent + off));
      } else arr.push(value(rest, indent, false));
    }
    return arr;
  }

  // The value after "key:" or "- ". In a mapping, a sequence may sit at the key's own indentation.
  function value(rest, indent, inMap) {
    const here = i;
    if (rest === "") {
      i++;
      const k = next(i);
      if (k < lines.length && (lines[k].indent > indent || (inMap && lines[k].indent === indent && isSeq(lines[k].text)))) {
        i = k;
        return isSeq(lines[k].text) ? parseSeq(lines[k].indent) : parseMap(lines[k].indent);
      }
      return null;
    }
    if (/^[|>]/.test(rest)) return blockScalar(rest, indent);
    if (/^[&*!]/.test(rest)) fail(here, "anchors, aliases and tags are not supported");
    i++;
    const k = next(i);
    if (k < lines.length && lines[k].indent > indent) {
      fail(k, "unexpected indentation (multi-line plain scalars are not supported)");
    }
    if (rest[0] === "[" || rest[0] === "{") {
      const [v, end] = flow(rest, 0, here);
      if (rest.slice(end).trim() !== "") fail(here, "text after a flow collection");
      return v;
    }
    return scalar(rest, here);
  }

  function blockScalar(head, indent) {
    const m = head.match(/^([|>])([+-]?)$/);
    if (!m) fail(i, `unsupported block scalar header ${JSON.stringify(head)}`);
    const [, style, chomp] = m;
    const body = [];
    let k = i + 1, contentIndent = -1;
    for (; k < raw.length; k++) {
      const r = raw[k];
      if (r.trim() === "") { body.push(""); continue; }
      const ind = r.match(/^ */)[0].length;
      if (ind <= indent) break;
      if (contentIndent < 0) contentIndent = ind;
      if (ind < contentIndent) fail(k, "block scalar line less indented than its first line");
      body.push(r.slice(contentIndent));
    }
    i = k;
    let trailing = 0;
    while (body.length && body[body.length - 1] === "") { body.pop(); trailing++; }
    let text;
    if (style === "|") text = body.join("\n");
    else {
      text = "";
      for (let n = 0; n < body.length; n++) {
        const line = body[n], prev = n > 0 ? body[n - 1] : null;
        if (n === 0) { text = line; continue; }
        const moreIndented = /^ /.test(line) || (prev !== null && /^ /.test(prev));
        if (line === "") text += "\n";
        else if (prev === "" || moreIndented) text += (prev === "" ? "" : "\n") + line;
        else text += " " + line;
      }
    }
    if (body.length === 0) return "";
    if (chomp === "-") return text;
    if (chomp === "+") return text + "\n".repeat(trailing + 1);
    return text + "\n";
  }

  function flow(s, p, ln) {
    const ws = () => { while (s[p] === " ") p++; };
    if (s[p] === "[") {
      const arr = []; p++; ws();
      if (s[p] === "]") return [arr, p + 1];
      for (;;) {
        ws();
        let v;
        if (s[p] === "[" || s[p] === "{") [v, p] = flow(s, p, ln);
        else [v, p] = flowScalar(s, p, ",]", ln);
        arr.push(v); ws();
        if (s[p] === ",") { p++; continue; }
        if (s[p] === "]") return [arr, p + 1];
        fail(ln, "unterminated flow sequence (multi-line flow collections are not supported)");
      }
    }
    const obj = {}; p++; ws();
    if (s[p] === "}") return [obj, p + 1];
    for (;;) {
      ws();
      let key;
      [key, p] = flowScalar(s, p, ":,}", ln);
      ws();
      let v = null;
      if (s[p] === ":") {
        p++; ws();
        if (s[p] === "[" || s[p] === "{") [v, p] = flow(s, p, ln);
        else [v, p] = flowScalar(s, p, ",}", ln);
      }
      obj[String(key)] = v; ws();
      if (s[p] === ",") { p++; continue; }
      if (s[p] === "}") return [obj, p + 1];
      fail(ln, "unterminated flow mapping (multi-line flow collections are not supported)");
    }
  }

  function flowScalar(s, p, stops, ln) {
    if (s[p] === '"' || s[p] === "'") {
      const q = s[p]; let k = p + 1;
      for (; k < s.length; k++) {
        if (q === '"' && s[k] === "\\") { k++; continue; }
        if (q === "'" && s[k] === "'" && s[k + 1] === "'") { k++; continue; }
        if (s[k] === q) break;
      }
      return [scalar(s.slice(p, k + 1), ln), k + 1];
    }
    let k = p;
    while (k < s.length && !stops.includes(s[k])) {
      if (s[k] === ":" && stops.includes(":") && s[k + 1] !== " " && s[k + 1] !== undefined) { k++; continue; }
      k++;
    }
    return [scalar(s.slice(p, k).trim(), ln), k];
  }

  function scalar(s, ln) {
    if (s.startsWith('"')) {
      if (!s.endsWith('"') || s.length < 2) fail(ln, "bad double-quoted scalar");
      return s.slice(1, -1).replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, c) => {
        if (c[0] === "u") return String.fromCharCode(parseInt(c.slice(1), 16));
        return { n: "\n", t: "\t", r: "\r", "0": "\0", '"': '"', "\\": "\\", "/": "/", " ": " " }[c] ?? fail(ln, `unknown escape \\${c}`);
      });
    }
    if (s.startsWith("'")) {
      if (!s.endsWith("'") || s.length < 2) fail(ln, "bad single-quoted scalar");
      return s.slice(1, -1).replace(/''/g, "'");
    }
    if (/^[&*!]/.test(s)) fail(ln, "anchors, aliases and tags are not supported");
    if (s === "" || s === "~" || /^(null|Null|NULL)$/.test(s)) return null;
    if (/^(true|True|TRUE)$/.test(s)) return true;
    if (/^(false|False|FALSE)$/.test(s)) return false;
    if (/^[-+]?[0-9]+$/.test(s)) return Number(s);
    if (/^0x[0-9a-fA-F]+$/.test(s)) return parseInt(s, 16);
    if (/^[-+]?(\.[0-9]+|[0-9]+(\.[0-9]*)?)([eE][-+]?[0-9]+)?$/.test(s)) return Number(s);
    return s;
  }

  const doc = parseBlock(0);
  i = next(i);
  if (i < lines.length) fail(i, "unexpected text after the document (check the indentation)");
  return doc;
}
