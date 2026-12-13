import { writeFileSync } from "node:fs";
const { sin, cos, PI } = Math;
let out =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 600" fill="none"><defs>';
for (let [id, a, b, c] of [
  ["v", "#b7a3ff", "#7246e5", "#5530bb"],
  ["o", "#ffbf7c", "#ff8960", "#f36949"],
]) {
  out +=
    '<linearGradient id="' +
    id +
    '" gradientUnits="userSpaceOnUse" x1="210" y1="70" x2="390" y2="510"><stop stop-color="' +
    a +
    '"/><stop offset=".54" stop-color="' +
    b +
    '"/><stop offset="1" stop-color="' +
    c +
    '"/></linearGradient>';
}
out += "</defs>";
function ring(right, half) {
  let text = "";
  for (let j = 0; j <= 102; j++) {
    const u = j / 102,
      phase = (u - 0.5) * 1.63;
    function point(t) {
      let ang = (right ? -0.78 : 0.7) + phase * 0.65;
      let rx = 132 + u * 39 + 15 * sin(2 * t + phase),
        ry = 196 + 29 * sin(phase * 2) + 19 * sin(3 * t + phase);
      let x = cos(t) * rx,
        y = sin(t) * ry;
      let xx = x * cos(ang) - y * sin(ang),
        yy = x * sin(ang) + y * cos(ang);
      return [
        (right ? 455 : 264) + xx + phase * 36,
        (right ? 336 : 261) + yy + phase * 10,
      ]
        .map((x) => x.toFixed(1))
        .join(" ");
    }
    let t = half * PI;
    let path = "M" + point(t);
    for (let k = 1; k <= 84; k++) path += "L" + point(t + (k * PI) / 84);
    text +=
      '<path d="' +
      path +
      '" stroke="url(#' +
      (right ? "o" : "v") +
      ')" stroke-width="' +
      (j % 8 === 0 ? 1.35 : 0.96) +
      '" opacity=".82"/>';
  }
  return text;
}
out += ring(false, 0) + ring(true, 1) + ring(false, 1) + ring(true, 0);
out += "</svg>";
writeFileSync("public/duet.svg", out);
