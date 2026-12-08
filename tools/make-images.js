// Draws the sample pictures in images/. Run: node tools/make-images.js
const fs = require("fs");
const path = require("path");
const out = path.resolve(__dirname, "..", "public", "images");
fs.mkdirSync(out, { recursive: true });

const grad = (id, stops, x2 = 1, y2 = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;

const defs = [
  grad("white", ["#ffffff", "#f1efeb", "#d3d0c9"]),
  grad("steel", ["#9b9a96", "#f6f5f2", "#a9a7a2", "#76746f"], 1, 0),
  grad("dark", ["#55565b", "#2a2b2f", "#151619"]),
  grad("body", ["#75777d", "#3f4146", "#222327"]),
  grad("accent", ["#e8bd96", "#c4824f", "#8f5227"]),
  grad("copper", ["#ffc59a", "#c9713c", "#8a431c"]),
  `<radialGradient id="light"><stop offset="0" stop-color="#fdf0dc"/><stop offset=".5" stop-color="#efc9a0" stop-opacity=".55"/><stop offset="1" stop-color="#d9a273" stop-opacity="0"/></radialGradient>`,
  `<radialGradient id="floor"><stop offset="0" stop-color="#17181a" stop-opacity=".28"/><stop offset="1" stop-color="#17181a" stop-opacity="0"/></radialGradient>`
].join("");

// Each picture is drawn twice: images/ is still, images/play/ moves. The store swaps
// to the moving one while the cursor is on the product. Reduced motion settings keep it still.
const motion = [
  ".spin{animation:spin 1.1s linear infinite}",
  ".glow{animation:glow 3.2s ease-in-out infinite}",
  ".lit{opacity:0;animation:lit 3.2s ease-in-out infinite}",
  ".flow{stroke-dasharray:14 86;animation:flow 1.8s linear infinite}",
  ".blink{animation:blink 1.6s ease-in-out infinite}",
  ".steam{opacity:0;animation:steam 2.4s ease-out infinite}",
  ".press{animation:press 2.8s ease-in-out infinite}",
  ".trip{animation:trip 3s ease-in-out infinite}",
  ".dial{animation:dial 4s ease-in-out infinite}",
  ".shake{animation:shake .18s linear infinite}",
  ".glide{animation:glide 3s ease-in-out infinite}",
  ".wind{stroke-dasharray:100 100;animation:wind 4s ease-in-out infinite backwards}",
  ".plug{animation:plug 4s ease-in-out infinite}",
  ".power{opacity:0;animation:power 4s linear infinite}",
  "@keyframes wind{0%{stroke-dashoffset:100}40%,100%{stroke-dashoffset:0}}",
  "@keyframes plug{0%{opacity:0;transform:translate(90px,80px) scale(1.25)}12%{opacity:1}40%,88%{opacity:1;transform:translate(0,0) scale(1)}100%{opacity:0;transform:translate(0,0) scale(1)}}",
  "@keyframes power{0%,40%{opacity:0}44%{opacity:1}50%{opacity:.3}56%,88%{opacity:1}100%{opacity:0}}",
  "@keyframes spin{to{transform:rotate(360deg)}}",
  "@keyframes glow{0%,100%{opacity:.25}50%{opacity:1}}",
  "@keyframes lit{0%,100%{opacity:0}50%{opacity:.8}}",
  "@keyframes flow{to{stroke-dashoffset:-100}}",
  "@keyframes blink{0%,100%{opacity:.2}50%{opacity:1}}",
  "@keyframes steam{0%{opacity:0;transform:translateY(14px)}35%{opacity:.8}100%{opacity:0;transform:translateY(-26px)}}",
  "@keyframes press{0%,40%,100%{transform:translateY(0)}50%,90%{transform:translateY(5px)}}",
  "@keyframes trip{0%,40%,100%{transform:translateY(0)}50%,90%{transform:translateY(20px)}}",
  "@keyframes dial{0%,100%{transform:rotate(-70deg)}50%{transform:rotate(70deg)}}",
  "@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-1.5px)}75%{transform:translateX(1.5px)}}",
  "@keyframes glide{0%,100%{transform:translateX(0)}50%{transform:translateX(-18px)}}",
  "@media (prefers-reduced-motion:reduce){*{animation:none!important}.fx{opacity:0}}"
].join("");
const still = ".lit,.steam,.fx{opacity:0}.glow{opacity:.25}";

const svg = (w, h, body, style) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><style>${style}</style><defs>${defs}</defs>${body}</svg>\n`;
const anim = (name, body, delay = 0, origin = "") =>
  `<g class="${name}" style="${delay ? `animation-delay:${delay}s;` : ""}${origin ? `transform-origin:${origin}` : ""}">${body}</g>`;
const steam = (x, y, color = "#b9b6ae") =>
  [0, 1, 2].map((i) => anim("steam", `<path d="M${x + i * 22} ${y}c-9-9 9-15 0-26" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/>`, i * 0.6)).join("");
const rect = (x, y, w, h, r, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const circle = (cx, cy, r, fill, extra = "") => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
const line = (d, color, width, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const shadow = (cx = 200, rx = 130) => `<ellipse cx="${cx}" cy="272" rx="${rx}" ry="16" fill="url(#floor)"/>`;
const edge = 'stroke="#cbc8c1" stroke-width="1.5"';

const wound = (shape, delay) => shape.replace("/>", ` pathLength="100" class="wind" style="animation-delay:${delay}s"/>`);
const coil = (color, deep) => shadow() +
  [96, 88, 80, 72, 64, 56].map((r, i) => wound(circle(190, 150, r, "none", `stroke="${i % 2 ? deep : color}" stroke-width="10"`), (5 - i) * 0.25)).join("") +
  wound(line("M112 100A94 94 0 0 1 214 60", "#fff", 5, 'opacity=".45"'), 1.4) +
  rect(160, 40, 60, 220, 8, "url(#white)", `${edge} opacity=".96"`) + rect(160, 112, 60, 76, 0, "url(#dark)") +
  `<path d="M193 128l-17 25h11l-3 19 18-27h-11z" fill="#d9a273"/>` +
  wound(line("M262 205c30 28 50 36 78 30", color, 14), 1.7) + wound(line("M340 235l24-5", "url(#copper)", 7), 2.2);

const plate = (inner) => shadow() + rect(100, 40, 200, 220, 22, "url(#white)", edge) + rect(116, 56, 168, 188, 12, "#fcfbf9", edge) + inner;
const rocker = (x, w) => anim("press", rect(x, 86, w, 128, 12, "url(#white)", edge) + line(`M${x + 8} 150H${x + w - 8}`, "#cfccc5", 3) + circle(x + w / 2, 110, 6, "url(#accent)") +
  anim("blink", circle(x + w / 2, 110, 11, "#ffb347", 'opacity=".75"')));

const blade = (a) => `<path transform="rotate(${a} 200 150)" d="M212 138C250 112 330 108 362 128c14 12 8 34-14 38-44 8-100 2-134-4z" fill="url(#body)"/>`;
const guard = (cx, cy, r) => [1, 0.78, 0.55].map((k) => circle(cx, cy, r * k, "none", 'stroke="#85837e" stroke-width="3"')).join("") +
  Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return line(`M${cx} ${cy}L${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`, "#a3a19b", 1.5); }).join("");
const petals = (cx, cy, r) => [0, 120, 240].map((a) => `<path transform="rotate(${a} ${cx} ${cy})" d="M${cx} ${cy}c${-r * 0.25} ${-r * 0.5} 0 ${-r} ${r * 0.4} ${-r * 0.82}s${r * 0.1} ${r * 0.7} ${-r * 0.4} ${r * 0.82}z" fill="url(#body)"/>`).join("");

const glass = "M0-62c-36 0-60 26-60 58 0 24 16 36 25 50 5 8 6 14 6 22h58c0-8 1-14 6-22 9-14 25-26 25-50 0-32-24-58-60-58z";
const bulb = (x, y, s, delay = 0) => `<g transform="translate(${x} ${y}) scale(${s})">${anim("glow", circle(0, 0, 105, "url(#light)"), delay)}<path d="M0-62c-36 0-60 26-60 58 0 24 16 36 25 50 5 8 6 14 6 22h58c0-8 1-14 6-22 9-14 25-26 25-50 0-32-24-58-60-58z" fill="url(#white)" ${edge}/>${anim("lit", `<path d="${glass}" fill="#ffd36b"/>` + line("M-16 6L0 26L16 6M0 26V62", "#fff7df", 4), delay)}${rect(-30, 68, 60, 34, 6, "url(#steel)")}${line("M-30 80h60M-30 91h60", "#76746f", 2)}${rect(-14, 102, 28, 10, 4, "url(#dark)")}</g>`;

const pictures = {
  "wire-red": coil("#b4463f", "#8c302b"),
  "wire-yellow": coil("#d6a448", "#ac7f2b"),
  "wire-blue": coil("#47648f", "#304668"),
  cable: coil("#3b3d42", "#222327"),
  switch: plate(rocker(160, 80)),
  "switch-regulator": plate(circle(200, 150, 54, "url(#white)", edge) + circle(200, 150, 38, "url(#steel)") + anim("dial", line("M200 150V118", "#26272b", 6), 0, "200px 150px") + [0, 1, 2, 3, 4].map((i) => circle(146 + i * 27, 224, 4, "#8a5a38")).join("")),
  socket: plate(circle(200, 150, 60, "url(#white)", edge) + circle(200, 122, 11, "url(#dark)") + circle(173, 170, 9, "url(#dark)") + circle(227, 170, 9, "url(#dark)") + circle(200, 228, 7, "#b9b6ae") + anim("power fx", circle(200, 228, 13, "#3fae6a", 'opacity=".35"') + circle(200, 228, 7, "#3fae6a"))) +
    anim("plug fx", line("M236 178C292 204 286 262 392 272", "url(#dark)", 20) + circle(200, 146, 66, "url(#body)") + circle(200, 146, 44, "url(#dark)") + line("M178 146h44", "#d9a273", 6), 0, "200px 146px") +
    anim("power fx", line("M116 92l-22-14M108 146H82M284 92l22-14M292 146h26", "#e0a545", 7)),
  "cover-plate": shadow(200, 150) + rect(40, 80, 320, 150, 18, "url(#dark)") + [60, 135, 210, 285].map((x, i) => anim("press", rect(x, 108, 56, 94, 8, "url(#white)") + anim("blink", circle(x + 28, 126, 5, "#ffb347"), i * 0.4), i * 0.4)).join(""),
  fan: shadow(200, 100) + line("M200 20v105", "url(#steel)", 14) + rect(180, 14, 40, 20, 8, "url(#dark)") + `<g transform="translate(0 20) scale(1 .86)">${anim("spin", [10, 130, 250].map(blade).join(""), 0, "200px 150px")}</g>` + `<ellipse cx="200" cy="150" rx="46" ry="34" fill="url(#white)" ${edge}/><ellipse cx="200" cy="162" rx="22" ry="10" fill="url(#accent)"/>`,
  "fan-table": shadow() + rect(130, 244, 140, 26, 13, "url(#dark)") + rect(188, 196, 24, 54, 6, "url(#steel)") + anim("spin", petals(200, 118, 82), 0, "200px 118px") + guard(200, 118, 96) + circle(200, 118, 18, "url(#accent)"),
  "fan-exhaust": shadow() + rect(86, 40, 228, 228, 24, "url(#white)", edge) + circle(200, 154, 96, "#e4e1db") + anim("spin", petals(200, 154, 90), 0, "200px 154px") + guard(200, 154, 96) + circle(200, 154, 20, "url(#dark)"),
  bulb: shadow() + bulb(135, 148, 1) + bulb(268, 164, 0.85, 1.6),
  batten: shadow(200, 170) + anim("glow", `<ellipse cx="200" cy="150" rx="195" ry="80" fill="url(#light)"/>`) + rect(40, 126, 320, 48, 22, "url(#white)", edge) + anim("lit", rect(54, 132, 292, 36, 18, "#ffe08a")) + rect(26, 122, 28, 56, 8, "url(#steel)") + rect(346, 122, 28, 56, 8, "url(#steel)"),
  panel: shadow() + anim("glow", circle(200, 145, 148, "url(#light)")) + circle(200, 145, 104, "url(#white)", edge) + circle(200, 145, 80, "#fdf6ea", 'stroke="#efc9a0" stroke-width="4"') + anim("lit", circle(200, 145, 78, "#ffe08a")),
  flood: shadow() + anim("glow", circle(200, 130, 165, "url(#light)")) + rect(80, 62, 240, 150, 14, "url(#dark)") + rect(98, 78, 204, 118, 6, "#fbf1e0") + Array.from({ length: 18 }, (_, i) => rect(116 + (i % 6) * 32, 94 + Math.floor(i / 6) * 34, 14, 18, 3, "url(#accent)")).join("") +
    anim("lit", Array.from({ length: 18 }, (_, i) => rect(114 + (i % 6) * 32, 92 + Math.floor(i / 6) * 34, 18, 22, 4, "#ffd36b")).join("")) + line("M110 212v36h180v-36", "url(#steel)", 12),
  mcb: shadow(200, 90) + rect(140, 30, 120, 238, 10, "url(#white)", edge) + rect(140, 96, 120, 108, 0, "#f9f8f5", edge) + rect(172, 122, 56, 62, 8, "url(#dark)") + anim("trip", rect(180, 130, 40, 24, 5, "url(#body)") + line("M188 142h24", "#d9a273", 3)) + circle(200, 60, 13, "url(#steel)") + circle(200, 238, 13, "url(#steel)") + line("M156 84h50", "#b4463f", 6),
  "distribution-board": shadow(200, 160) + rect(45, 55, 310, 205, 14, "url(#white)", edge) + rect(70, 100, 260, 112, 8, "url(#dark)") + Array.from({ length: 8 }, (_, i) => rect(78 + i * 31, 112, 26, 88, 4, "url(#white)") + anim("press", rect(84 + i * 31, 138, 14, 28, 3, "url(#body)"), i * 0.2)).join("") + rect(160, 70, 80, 14, 7, "url(#accent)") + anim("blink", circle(320, 77, 6, "#3fae6a")),
  heater: shadow() + rect(120, 30, 160, 206, 66, "url(#white)", edge) + rect(120, 160, 160, 12, 0, "url(#accent)") + circle(200, 198, 17, "url(#dark)") + circle(200, 198, 6, "#d9a273") + line("M165 236v30M235 236v30", "url(#steel)", 13) + line("M146 80v60", "#fff", 10) + anim("blink", circle(200, 198, 8, "#ff6a3d")) + steam(178, 112, "#d9a273"),
  kettle: shadow() + line("M262 96c70 6 66 110-6 112", "url(#dark)", 24) + `<path d="M140 78h118l20 174H120z" fill="url(#steel)"/><path d="M142 80l-54-18 40 56z" fill="url(#steel)"/>` + rect(134, 58, 130, 24, 12, "url(#dark)") + rect(180, 38, 38, 24, 10, "url(#dark)") + rect(110, 250, 180, 18, 9, "url(#dark)") + rect(186, 130, 20, 76, 10, "#e4e2dd") + steam(66, 54),
  mixer: shadow() + `<g class="shake"><path d="M150 40h100l-16 120h-68z" fill="#e8eaea" fill-opacity=".85" stroke="#a8a59e" stroke-width="3"/>` + line("M250 62c42 4 40 66-8 72", "url(#dark)", 14) + rect(142, 26, 116, 22, 8, "url(#dark)") + anim("flow", line("M170 105q30-22 60 0q-30 22-60 0", "#c4824f", 7, 'pathLength="100"') + line("M176 132q24-16 48 0q-24 16-48 0", "#d9a273", 6, 'pathLength="100"')) + "</g>" + rect(160, 158, 80, 22, 5, "url(#steel)") + `<path d="M144 180h112l28 90H116z" fill="url(#body)"/>` + circle(200, 228, 21, "url(#white)", edge) + line("M200 228v-15", "#26272b", 5),
  iron: shadow(200, 170) + steam(34, 190) + `<g class="glide"><path d="M40 214c14-70 74-112 164-112h92l54 112z" fill="url(#body)"/><path d="M30 214h324v22c0 10-8 16-18 16H70c-26 0-40-16-40-38z" fill="url(#steel)"/>` + line("M158 102c0-56 142-62 150 0", "url(#dark)", 24) + circle(226, 160, 27, "url(#white)", edge) + circle(226, 160, 9, "url(#accent)") + "</g>"
};

fs.mkdirSync(path.join(out, "play"), { recursive: true });
for (const [name, body] of Object.entries(pictures)) {
  fs.writeFileSync(path.join(out, name + ".svg"), svg(400, 300, body, still));
  fs.writeFileSync(path.join(out, "play", name + ".svg"), svg(400, 300, body, motion));
}

console.log(`Wrote ${Object.keys(pictures).length} images`);
