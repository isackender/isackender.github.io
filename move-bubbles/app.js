"use strict";

const $ = (id) => document.getElementById(id);
const types = [
  { id: "book", name: "Book move", icon: 4, color: "#b68964" },
  { id: "excellent", name: "Good", icon: 16, color: "#86bd3e" },
  { id: "best", name: "Excellent", icon: 6, color: "#8abc3f" },
  { id: "good", name: "Normal", icon: 14, color: "#8db18b" },
  { id: "forced", name: "Forced", icon: 15, color: "#8db18b" },
  { id: "blunder", name: "Bad", icon: 5, color: "#ea312c" },
  { id: "inaccuracy", name: "Confusing", icon: 12, color: "#ffc235" },
  { id: "great", name: "Unexpected", icon: 13, color: "#00b0a9" },
  { id: "brilliant", name: "Very unexpected", icon: 3, color: "#00afa7" },
  { id: "mistake", name: "Mistake", icon: 2, color: "#ff8f1a" },
  { id: "miss", name: "Missed opportunity", icon: 11, color: "#ea312c" },
];

const defaults = {
  type: "brilliant",
  title: "Knight Sacrifice is brilliant",
  subtitle: "18. Nxf7!!",
  description:
    "The knight draws the king into the open, creating a decisive attack on the exposed position.",
  betterEnabled: false,
  betterLabel: "Better was:",
  better: "",
  tags: ["Sacrifice"],
  width: 560,
  iconSize: 120,
  fontSize: 21,
  gap: 24,
  opacity: 100,
  accent: types[8].color,
  scale: 2,
  part: "all",
  bg: "checker",
};

const storageKey = "move-bubbles.v1";
const fields = [
  "title",
  "subtitle",
  "description",
  "betterLabel",
  "better",
  "width",
  "iconSize",
  "fontSize",
  "gap",
  "opacity",
  "accent",
  "scale",
];
const numeric = ["width", "iconSize", "fontSize", "gap", "opacity", "scale"];
const ranges = {
  width: [320, 1000],
  iconSize: [56, 220],
  fontSize: [14, 34],
  gap: [0, 120],
  opacity: [30, 100],
  scale: [1, 3],
};
const presets = [
  "Novelty",
  "Sacrifice",
  "Fork",
  "Pin",
  "Skewer",
  "Checkmate",
  "Only move",
  "Tactic",
];

const pathFor = (i) => "assets/chess_" + String(i).padStart(2, "0") + ".png";
const images = {};
let state = { ...defaults, tags: [...defaults.tags] };
let ready = false;
let renderId;

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
  if (saved && typeof saved === "object") {
    for (const k of fields) {
      if (numeric.includes(k)) {
        const [min, max] = ranges[k];
        if (Number.isFinite(saved[k])) state[k] = Math.max(min, Math.min(max, saved[k]));
      } else if (typeof saved[k] === "string") {
        state[k] = saved[k].slice(0, k === "description" ? 2500 : 180);
      }
    }
    if (!/^#[0-9a-f]{6}$/i.test(state.accent)) state.accent = defaults.accent;
    if (types.some((t) => t.id === saved.type)) state.type = saved.type;
    if (typeof saved.betterEnabled === "boolean") state.betterEnabled = saved.betterEnabled;
    if (Array.isArray(saved.tags)) {
      state.tags = [
        ...new Set(
          saved.tags
            .filter((x) => typeof x === "string")
            .map((x) => x.trim().slice(0, 36))
            .filter(Boolean),
        ),
      ].slice(0, 12);
    }
    if (["all", "bubble", "icon"].includes(saved.part)) state.part = saved.part;
    if (["checker", "light", "dark"].includes(saved.bg)) state.bg = saved.bg;
  }
} catch {}

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {}
}

function message(text) {
  $("message").textContent = text;
}

function schedule() {
  persist();
  cancelAnimationFrame(renderId);
  renderId = requestAnimationFrame(render);
}

function button(label, cls, handler) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = label;
  b.addEventListener("click", handler);
  return b;
}

function updateTypes() {
  document.querySelectorAll(".type").forEach((b) => {
    const selected = b.dataset.type === state.type;
    b.classList.toggle("selected", selected);
    b.setAttribute("aria-pressed", String(selected));
  });
}

for (const t of types) {
  const b = button(t.name, "type", () => {
    state.type = t.id;
    state.accent = t.color;
    $("accent").value = t.color;
    updateTypes();
    schedule();
  });
  b.dataset.type = t.id;
  b.style.setProperty("--type", t.color);
  const img = new Image();
  img.src = pathFor(t.icon);
  img.alt = "";
  b.prepend(img);
  $("types").append(b);
}

function removeTag(tag) {
  state.tags = state.tags.filter((x) => x !== tag);
  renderTags();
  schedule();
}

function addTag(tag) {
  tag = tag.trim().slice(0, 36);
  if (!tag) return;
  if (state.tags.includes(tag)) return;
  if (state.tags.length >= 12) {
    message("You can add up to 12 tags.");
    return;
  }
  state.tags.push(tag);
  renderTags();
  schedule();
  message("");
}

function renderTags() {
  $("presetTags").replaceChildren();
  for (const tag of presets) {
    const selected = state.tags.includes(tag);
    const b = button(
      (selected ? "✓ " : "+ ") + tag,
      "tag-choice" + (selected ? " selected" : ""),
      () => selected ? removeTag(tag) : addTag(tag),
    );
    b.setAttribute("aria-pressed", String(selected));
    $("presetTags").append(b);
  }
  $("activeTags").replaceChildren();
  for (const tag of state.tags) {
    const item = document.createElement("span");
    item.className = "active-tag";
    item.textContent = tag;
    const b = button("×", "", () => removeTag(tag));
    b.setAttribute("aria-label", "Remove " + tag);
    item.append(b);
    $("activeTags").append(item);
  }
}

function sync() {
  for (const k of fields) $(k).value = state[k];
  $("betterEnabled").checked = state.betterEnabled;
  $("betterFields").hidden = !state.betterEnabled;
  $("exportPart").value = state.part;
  $("stage").className = "stage " + state.bg;
  document.querySelectorAll(".view-option").forEach((b) => {
    const selected = b.dataset.bg === state.bg;
    b.classList.toggle("selected", selected);
    b.setAttribute("aria-pressed", String(selected));
  });
  updateTypes();
  renderTags();
  updateOutputs();
}

function updateOutputs() {
  for (const k of ["width", "iconSize", "fontSize", "gap", "opacity"]) {
    $(k + "Value").textContent = state[k] + (k === "opacity" ? "%" : " px");
  }
}

for (const k of fields) {
  $(k).addEventListener("input", () => {
    state[k] = numeric.includes(k) ? Number($(k).value) : $(k).value;
    updateOutputs();
    schedule();
  });
}

$("betterEnabled").addEventListener("change", () => {
  state.betterEnabled = $("betterEnabled").checked;
  $("betterFields").hidden = !state.betterEnabled;
  schedule();
});

$("exportPart").addEventListener("change", () => {
  state.part = $("exportPart").value;
  schedule();
});

$("tagForm").addEventListener("submit", (e) => {
  e.preventDefault();
  addTag($("tagInput").value);
  $("tagInput").value = "";
});

$("reset").addEventListener("click", () => {
  state = { ...defaults, tags: [...defaults.tags] };
  sync();
  schedule();
  message("Example restored.");
});

document.querySelectorAll(".view-option").forEach((b) =>
  b.addEventListener("click", () => {
    state.bg = b.dataset.bg;
    sync();
    schedule();
  })
);

const measure = document.createElement("canvas").getContext("2d");
measure.textBaseline = "top";
const font = (size, weight = 400) => weight + " " + size + "px Arial, Helvetica, sans-serif";

function wrap(text, maxWidth, fontSpec) {
  measure.font = fontSpec;
  const lines = [];
  for (const paragraph of String(text).replace(/\r/g, "").split("\n")) {
    if (!paragraph.trim()) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const word of paragraph.trim().split(/\s+/)) {
      const candidate = line ? line + " " + word : word;
      if (measure.measureText(candidate).width <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) {
        lines.push(line);
        line = "";
      }
      if (measure.measureText(word).width <= maxWidth) {
        line = word;
        continue;
      }
      for (const ch of Array.from(word)) {
        if (line && measure.measureText(line + ch).width > maxWidth) {
          lines.push(line);
          line = "";
        }
        line += ch;
      }
    }
    lines.push(line);
  }
  return lines;
}

function layout() {
  const w = state.width,
    size = state.fontSize,
    pad = Math.max(16, Math.round(size * .95)),
    left = pad + 6,
    right = pad;
  const contentWidth = w - left - right;
  let y = pad;
  const rows = [];
  const text = (value, spec, lineHeight, color, x, width, space = 0) => {
    if (!value.trim()) return;
    if (rows.length) y += space;
    const lines = wrap(value, width, spec);
    rows.push({ kind: "text", x, y, lines, font: spec, lineHeight, color });
    y += lines.length * lineHeight;
  };
  text(
    state.title,
    font(Math.round(size * 1.14), 700),
    Math.ceil(size * 1.36),
    state.accent,
    left,
    contentWidth,
  );
  text(
    state.subtitle,
    font(Math.max(12, Math.round(size * .7)), 600),
    Math.ceil(size * .96),
    "#b9bec5",
    left,
    contentWidth,
    3,
  );
  text(state.description, font(size), Math.ceil(size * 1.43), "#f4f4f5", left, contentWidth, 9);
  let tagGap = 12;
  if (state.betterEnabled && state.better.trim()) {
    const alternativeGap = 13;
    tagGap = alternativeGap;
    const previousText = rows.at(-1);
    if (previousText) {
      y += alternativeGap;
      measure.font = previousText.font;
      const lastLine = measure.measureText(previousText.lines.at(-1));
      const textBottom = previousText.y + (previousText.lines.length - 1) * previousText.lineHeight +
        lastLine.actualBoundingBoxDescent;
      tagGap = y - textBottom;
    }

    const alternateSize = Math.max(13, Math.round(size * .88));
    const icon = alternateSize + 4;
    const spec = font(alternateSize, 700), lineHeight = Math.ceil(alternateSize * 1.4);
    const lines = wrap(
      [state.betterLabel.trim(), state.better.trim()].filter(Boolean).join(" "),
      contentWidth - icon - 8,
      spec,
    );
    const firstLine = measure.measureText(lines[0]);
    const lastLine = measure.measureText(lines.at(-1));
    const textY = y +
      (icon + firstLine.actualBoundingBoxAscent - firstLine.actualBoundingBoxDescent) / 2;
    rows.push({ kind: "image", image: 7, x: left, y, w: icon, h: icon });
    rows.push({
      kind: "text",
      x: left + icon + 8,
      y: textY,
      lines,
      font: spec,
      lineHeight,
      color: "#9ec78e",
    });
    const textBottom = textY + (lines.length - 1) * lineHeight + lastLine.actualBoundingBoxDescent;
    y = Math.max(y + icon, textBottom);
  }
  if (state.tags.length) {
    if (rows.length) y += tagGap;
    const tagFont = font(Math.max(11, Math.round(size * .65)), 600);
    const lineHeight = Math.ceil(size * .95), height = lineHeight + 8;
    let x = left;
    for (const tag of state.tags) {
      measure.font = tagFont;
      const lines = wrap(tag, contentWidth - 18, tagFont);
      const width = Math.min(
        contentWidth,
        Math.max(...lines.map((l) => measure.measureText(l).width)) + 18,
      );
      const h = lines.length * lineHeight + 8;
      if (x + width > w - right && x !== left) {
        x = left;
        y += height + 6;
      }
      // Long or wrapped tags occupy their own row.
      if (lines.length > 1 && x !== left) {
        x = left;
        y += height + 6;
      }
      // Use the single-line height so wrapped text keeps its space at the corners.
      const radius = Math.min(width, height) / 2;
      rows.push({ kind: "tag", x, y, w: width, h, radius, lines, font: tagFont, lineHeight });
      if (lines.length > 1) {
        x = left;
        y += h + 6;
      } else x += width + 7;
    }
    if (x !== left) y += height;
    else y = Math.max(y - 6, pad);
  }
  return { w, h: Math.max(pad * 2 + 10, Math.ceil(y + pad)), rows };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawBubble(ctx, layout, x, y) {
  ctx.save();
  ctx.translate(x, y);
  roundRect(ctx, 0, 0, layout.w, layout.h, 12);
  ctx.fillStyle = "rgba(28,31,37," + state.opacity / 100 + ")";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = state.accent;
  ctx.fillRect(0, 0, 5, layout.h);
  ctx.restore();
  ctx.textBaseline = "top";
  for (const row of layout.rows) {
    if (row.kind === "image") {
      ctx.drawImage(images[row.image], row.x, row.y, row.w, row.h);
      continue;
    }
    if (row.kind === "tag") {
      roundRect(ctx, row.x, row.y, row.w, row.h, row.radius);
      ctx.fillStyle = "#3d434b";
      ctx.fill();
      ctx.fillStyle = "#f1f3f5";
      ctx.font = row.font;
      row.lines.forEach((s, i) => ctx.fillText(s, row.x + 9, row.y + Math.floor(row.lineHeight/2) - 2));
      continue;
    }
    ctx.font = row.font;
    ctx.fillStyle = row.color;
    row.lines.forEach((s, i) => ctx.fillText(s, row.x, row.y + i * row.lineHeight));
  }
  ctx.restore();
}

function geometry(part) {
  const bubble = layout(), icon = images[types.find((t) => t.id === state.type).icon];
  const iconW = state.iconSize, iconH = Math.ceil(iconW * icon.naturalHeight / icon.naturalWidth);
  const w = part === "icon" ? iconW : part === "bubble" ? bubble.w : Math.max(bubble.w, iconW);
  const h = part === "icon" ? iconH : part === "bubble" ? bubble.h : iconH + state.gap + bubble.h;
  return { w, h, bubble, icon, iconW, iconH };
}

function paint(canvas, part, scale) {
  const g = geometry(part);
  if (g.w * scale > 16384 || g.h * scale > 16384 || g.w * g.h * scale * scale > 40000000) {
    throw new Error("Image is too large. Lower the resolution or shorten the text.");
  }
  canvas.width = Math.ceil(g.w * scale);
  canvas.height = Math.ceil(g.h * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (part !== "bubble") ctx.drawImage(g.icon, 0, 0, g.iconW, g.iconH);
  if (part !== "icon") drawBubble(ctx, g.bubble, 0, part === "all" ? g.iconH + state.gap : 0);
  return g;
}

function render() {
  if (!ready) return;
  try {
    const g = geometry(state.part);
    const displayScale = Math.min(2, 16384 / Math.max(g.w, g.h), Math.sqrt(10000000 / (g.w * g.h)));
    paint($("preview"), state.part, displayScale);
    $("preview").style.width = g.w + "px";
    $("dimensions").textContent = Math.ceil(g.w * state.scale) + " × " +
      Math.ceil(g.h * state.scale) + " px";
  } catch (e) {
    message(e.message);
  }
}

function makeBlob() {
  if (!ready) return Promise.reject(new Error("Icons are still loading."));
  const canvas = document.createElement("canvas");
  paint(canvas, state.part, state.scale);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error("Could not generate the PNG.")),
      "image/png",
    )
  );
}

$("download").addEventListener("click", async () => {
  try {
    const blob = await makeBlob(), url = URL.createObjectURL(blob), a = document.createElement("a");
    const filename =
      state.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(
        /[^a-z0-9]+/g,
        "-",
      ).replace(/^-|-$/g, "").slice(0, 60) || "move-bubble";
    a.href = url;
    a.download = filename + "-" + state.part + ".png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    message("PNG generated.");
  } catch (e) {
    message(e.message);
  }
});

$("copy").addEventListener("click", async () => {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    message("Copying PNG images is unavailable here. Use Download PNG.");
    return;
  }
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": makeBlob() })]);
    message("Image copied to the clipboard.");
  } catch (e) {
    message("Could not copy the image. You can download the PNG instead.");
  }
});

sync();
$("download").disabled = $("copy").disabled = true;
Promise.all(
  [...new Set(types.map((t) => t.icon).concat(7))].map((i) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        images[i] = img;
        resolve();
      };
      img.onerror = () => reject(new Error("Could not load " + pathFor(i)));
      img.src = pathFor(i);
    })
  ),
).then(() => {
  ready = true;
  $("download").disabled = $("copy").disabled = false;
  schedule();
}).catch((e) => message(e.message));
