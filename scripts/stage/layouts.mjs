/* A rough guess at where the page puts things, for looking at a place before the page exists.
   The real numbers come from the browser: the check writes layout-<size>.json files with the
   measured boxes, and frame.mjs takes one with --layout. Sample words are made up. */

const cl = (x, a, b) => Math.min(b, Math.max(a, x));
const INK = [243, 233, 216], SOFT = [190, 170, 140], HOT = [255, 150, 70];

export function roughLayout(place, W, H, { drawer = "none", messages = 0 } = {}) {
  const shape = H < 520 && W / H > 1.4 ? "low" : W / H >= 1.3 ? "wide" : W / H <= 0.8 ? "tall" : "square";
  const m = shape === "tall" || shape === "low" ? 8 : 16, parts = [], labels = [], boxes = {};
  const part = (id, skin, x, y, w, h, extra = {}) => { parts.push({ id, skin, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), ...extra }); return { x, y, w, h }; };
  const text = (t, x, y, size = 16, color = INK, font = "", a = 1, anchor = "la") => labels.push({ text: t, x, y, size, color, font, a, anchor });
  const reading = (id, x, y, w, h, title, big, small) => {
    part(id, "reading", x, y, w, h);
    text(title, x + 26, y + 22, 11.5, SOFT, "b");
    text(big, x + 26, y + 40, Math.min(44, h * 0.3), INK, "d");
    if (small && h > 110) text(small, x + 26, y + h - 44, 14.5, INK);
  };
  const keys = ["The day", "Needs you", "To-do", "Goals", "Week", "Your mix", "Counts", "Outside", "Kit", "More"];
  const win = (x, y, w, h) => {
    part("window", "window", x, y, w, h);
    const f = 22, rail = 34;
    text("ASK", x + f + 18, y + f + 9, 12, HOT, "b"); text("CLEAR YOUR HEAD", x + f + 70, y + f + 9, 12, SOFT, "b");
    text("Past chats", x + w - f - 100, y + f + 9, 12.5, SOFT, "b");
    const cy = y + h - f - rail - 50;
    part("composer", "chip", x + f + 10, cy, w - 2 * f - 20 - 96, 44, { press: false });
    part("send", "go", x + w - f - 10 - 88, cy, 88, 44, { press: true });
    text("Ask Ember anything", x + f + 26, cy + 12, 17, SOFT); text("Ask", x + w - f - 10 - 44, cy + 12, 16, INK, "b", 1, "ma");
    text("Sonnet 5.6", x + f + 18, y + h - f - 26, 12.5, SOFT, "b"); text("Effort: Medium", x + f + 110, y + h - f - 26, 12.5, SOFT, "b"); text("Deep search", x + f + 232, y + h - f - 26, 12.5, SOFT, "b");
    if (messages) {
      text("What's on my calendar tomorrow?", x + w - f - 22, y + f + rail + 12, 16, SOFT, "", 1, "ra");
      text("Three things. Staff meeting at 8:00, the ice house turnover at 1:00, and a client call at 3:30.", x + f + 18, y + f + rail + 44, 17.5, INK);
      text("The afternoon is open after 4:15 if you want to move the call.", x + f + 18, y + f + rail + 72, 17.5, INK);
    } else text("Ask out loud or type. She can read your calendar, email, calls and files.", x + f + 18, y + f + rail + 12, 15.5, SOFT);
  };
  if (shape === "wide") {
    const pyl = cl(0.215 * W, 240, 340), winH = cl(0.26 * H, 196, 250) + (messages ? 0.2 * H : 0), cy = H - m - winH, wx = pyl + 2 * m, ww = W - 2 * wx;
    boxes.ember = [wx, 6, ww, H - m - cl(0.26 * H, 196, 250) - 16]; boxes.far = [0, 0, W, H];
    part("console", "console", m - 6, cy - 8, W - 2 * m + 12, winH + 16 + m, { press: false });
    part("strutL", "strut", m + pyl * 0.5 - 7, H * 0.1, 14, cy - H * 0.1, {}); part("strutR", "strut", W - m - pyl * 0.5 - 7, H * 0.1, 14, cy - H * 0.1, {});
    reading("next", m, H * 0.15, pyl, H * 0.2, "NEXT", "1 h 35", "Staff meeting, 8:00 AM");
    reading("needs", m, H * 0.37, pyl, H * 0.18, "NEEDS YOU", "1", "Sam Rivera");
    reading("step", W - m - pyl, H * 0.15, pyl, H * 0.23, "ONE SMALL STEP", "", "Message one person who already knows your work");
    reading("clock", W - m - pyl, H * 0.4, pyl, H * 0.15, "TUESDAY, DECEMBER 22", "10:40", "");
    win(wx, cy, ww, winH);
    const kh = (winH - 4 * 6) / 5;
    keys.forEach((k, i) => { const left = i < 5, x = left ? m + 6 : W - m - pyl + 6, y = cy + (i % 5) * (kh + 6); part("key-" + i, "key", x, y, pyl - 12, kh, { press: true, lamp: i === 1 ? 1 : 0 }); text(k, x + 34, y + kh / 2 - 9, 15, INK, "b"); });
    if (drawer !== "none") { const dw = cl(0.3 * W, 360, 460), dx = drawer === "left" ? m : W - m - dw; part("drawer", "drawer", dx, m, dw, cy - 2 * m - 8, { hinge: drawer, open: true });
      text("THE DAY", dx + 36, m + 34, 13, HOT, "b"); ["8:00 AM   Staff meeting", "1:00 PM   Ice house turnover", "3:30 PM   Client call"].forEach((t, i) => text(t, dx + 36, m + 76 + i * 40, 17, INK)); }
  } else if (shape === "square") {
    const pyl = cl(0.2 * W, 168, 210), dockH = 46, winH = cl(0.27 * H, 220, 290) + (messages ? 0.08 * H : 0), wy = H - m - dockH - 8 - winH;
    boxes.ember = [pyl + m, 6, W - 2 * (pyl + m), H - m - dockH - 8 - cl(0.27 * H, 220, 290) - 16]; boxes.far = [0, 0, W, H];
    part("console", "console", m - 6, wy - 8, W - 2 * m + 12, winH + dockH + 24 + m, { press: false });
    reading("next", m, H * 0.12, pyl, H * 0.17, "NEXT", "1 h 35", "Staff meeting, 8:00"); reading("needs", m, H * 0.31, pyl, H * 0.15, "NEEDS YOU", "1", "Sam Rivera");
    reading("step", W - m - pyl, H * 0.12, pyl, H * 0.2, "ONE SMALL STEP", "", "Message one person"); reading("clock", W - m - pyl, H * 0.34, pyl, H * 0.12, "TUE DEC 22", "10:40", "");
    win(m, wy, W - 2 * m, winH);
    const kw = (W - 2 * m - 9 * 6) / 10;
    keys.forEach((k, i) => { const x = m + i * (kw + 6), y = H - m - dockH; part("key-" + i, "key", x, y, kw, dockH, { press: true, lamp: i === 1 ? 1 : 0 }); text(k, x + kw / 2 + 8, y + dockH / 2 - 8, 13, INK, "b", 1, "ma"); });
  } else if (shape === "tall") {
    const dockH = 52, rH = 66, eH = Math.round(H * 0.42), wy = eH + rH + 12, winH = H - m - dockH - 6 - wy;
    boxes.ember = [0, 0, W, eH - 4]; boxes.far = [0, 0, W, eH + rH + 60];
    const rw = (W - 2 * m - 12) / 3;
    [["next", "NEXT", "1 h 35"], ["needs", "NEEDS YOU", "1"], ["step", "STEP", "Message one"]].forEach(([id, t, b], i) => { const x = m + i * (rw + 6); part(id, "reading", x, eH + 4, rw, rH); text(t, x + 20, eH + 18, 10.5, SOFT, "b"); text(b, x + 20, eH + 34, i === 2 ? 13 : 22, INK, i === 2 ? "" : "d"); });
    win(m, wy, W - 2 * m, winH);
    const kw = (W - 2 * m - 4 * 6) / 5;
    ["Day", "Needs", "To-do", "Goals", "More"].forEach((k, i) => { const x = m + i * (kw + 6), y = H - m - dockH; part("key-" + i, "key", x, y, kw, dockH, { press: true, lamp: i === 1 ? 1 : 0 }); text(k, x + kw / 2 + 8, y + dockH / 2 - 8, 13, INK, "b", 1, "ma"); });
  } else {
    const ew = Math.round(W * 0.36); boxes.ember = [0, 0, ew, H * 1.5]; boxes.far = [0, 0, W, H];
    win(ew + m, m, W - ew - 2 * m, H - 2 * m - 48);
    const kw = (W - ew - 2 * m - 4 * 6) / 5;
    ["Day", "Needs", "To-do", "Goals", "More"].forEach((k, i) => { const x = ew + m + i * (kw + 6), y = H - m - 42; part("key-" + i, "key", x, y, kw, 42, { press: true }); text(k, x + kw / 2 + 8, y + 12, 13, INK, "b", 1, "ma"); });
  }
  return { shape, boxes, parts, labels };
}
