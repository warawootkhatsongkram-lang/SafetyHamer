/* พิมพ์ใบ Tag QR ทั้งหมด (ขาว-ดำ / สีสัน) — A4 แนวตั้ง 4 ใบต่อแผ่น
   อ่านรายการจากตัวแปร items ใน index.html (const items = [[code,name,pdf],...]) */
(function () {
  'use strict';

  var LOGO_COLOR = 'img/logo-hamer-safety.webp';
  var LOGO_GRAY = 'img/logo-hamer-safety-gray.webp';
  var SCAN_TEXT = 'สแกนเพื่อเปิดเอกสารความปลอดภัย (SDS)';
  var DECODE_TIMEOUT_MS = 20000;

  /* ------------------------------------------------------------------
     ตัวช่วยวาดภาพ (หน่วยใน viewBox 950 x 1380 = 10 หน่วยต่อ 1 มม.)
     ------------------------------------------------------------------ */
  function sparkle(x, y, s, fill, op) {
    var q = s * 0.18;
    return '<path d="M' + x + ' ' + (y - s) + 'Q' + (x + q) + ' ' + (y - q) + ' ' + (x + s) + ' ' + y +
      'Q' + (x + q) + ' ' + (y + q) + ' ' + x + ' ' + (y + s) +
      'Q' + (x - q) + ' ' + (y + q) + ' ' + (x - s) + ' ' + y +
      'Q' + (x - q) + ' ' + (y - q) + ' ' + x + ' ' + (y - s) + 'Z" fill="' + fill + '" opacity="' + (op == null ? 1 : op) + '"/>';
  }
  function bubble(x, y, r, stroke, fill, op) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (fill || 'none') + '" fill-opacity="' + (op == null ? 0.25 : op) +
      '" stroke="' + stroke + '" stroke-width="' + Math.max(3, r * 0.14) + '"/>' +
      '<circle cx="' + (x - r * 0.38) + '" cy="' + (y - r * 0.38) + '" r="' + Math.max(2, r * 0.2) + '" fill="#fff" opacity=".85"/>';
  }
  function shadow(cx, cy, rx, ry, op) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="#000" opacity="' + (op == null ? 0.3 : op) + '"/>';
  }
  function drop(x, y, s, fill, op) {
    return '<path d="M' + x + ' ' + y + 'C' + (x + s * 0.9) + ' ' + (y + s * 1.2) + ' ' + (x + s * 0.75) + ' ' + (y + s * 1.9) + ' ' + x + ' ' + (y + s * 1.9) +
      'C' + (x - s * 0.75) + ' ' + (y + s * 1.9) + ' ' + (x - s * 0.9) + ' ' + (y + s * 1.2) + ' ' + x + ' ' + y + 'Z" fill="' + fill + '" opacity="' + (op == null ? 1 : op) + '"/>';
  }

  function rng(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function scatter(n, x0, y0, x1, y1, r, seed, fill, op, stroke) {
    var R = rng(seed), o = '';
    for (var i = 0; i < n; i++) {
      var x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), rr = r * (0.6 + R() * 0.8);
      o += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="' + fill + '" opacity="' + op + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="2"' : '') + '/>';
    }
    return o;
  }
  /* ปริซึมหกเหลี่ยมแบบไอโซเมตริก: a = หน้าบน, b = หน้าซ้าย (สว่าง), c = หน้าขวา (เงา) */
  function prism(x, y, s, h, a, b, c) {
    var w = s * 0.87;
    return '<path d="M' + x + ' ' + (y - s) + 'L' + (x + w) + ' ' + (y - s / 2) + 'L' + x + ' ' + y + 'L' + (x - w) + ' ' + (y - s / 2) + 'Z" fill="' + a + '"/>' +
      '<path d="M' + (x - w) + ' ' + (y - s / 2) + 'L' + x + ' ' + y + 'V' + (y + h) + 'L' + (x - w) + ' ' + (y + h - s / 2) + 'Z" fill="' + b + '"/>' +
      '<path d="M' + x + ' ' + y + 'L' + (x + w) + ' ' + (y - s / 2) + 'V' + (y + h - s / 2) + 'L' + x + ' ' + (y + h) + 'Z" fill="' + c + '"/>';
  }
  function snow(x, y, r, stroke, op) {
    var o = '<g stroke="' + stroke + '" stroke-width="5" stroke-linecap="round" opacity="' + op + '">';
    for (var i = 0; i < 3; i++) {
      var a = i * Math.PI / 3, dx = Math.cos(a) * r, dy = Math.sin(a) * r;
      o += '<path d="M' + (x - dx).toFixed(1) + ' ' + (y - dy).toFixed(1) + 'L' + (x + dx).toFixed(1) + ' ' + (y + dy).toFixed(1) + '"/>';
    }
    return o + '</g>';
  }
  function gearPath(cx, cy, ro, ri, n, rot) {
    var p = 2 * Math.PI / n, d = '';
    for (var i = 0; i < n; i++) {
      var a0 = rot + i * p, pts = [[a0 - 0.27 * p, ri], [a0 - 0.15 * p, ro], [a0 + 0.15 * p, ro], [a0 + 0.27 * p, ri]];
      for (var j = 0; j < 4; j++) d += (d ? 'L' : 'M') + (cx + Math.cos(pts[j][0]) * pts[j][1]).toFixed(1) + ' ' + (cy + Math.sin(pts[j][0]) * pts[j][1]).toFixed(1);
    }
    return d + 'Z';
  }
  function flame(x, y, h, w, c1, c2) {
    return '<path d="M' + x + ' ' + (y - h) + 'C' + (x + w) + ' ' + (y - h * 0.45) + ' ' + (x + w * 0.9) + ' ' + y + ' ' + x + ' ' + y + 'C' + (x - w * 0.9) + ' ' + y + ' ' + (x - w) + ' ' + (y - h * 0.45) + ' ' + x + ' ' + (y - h) + 'Z" fill="' + c1 + '"/>' +
      '<path d="M' + x + ' ' + (y - h * 0.55) + 'C' + (x + w * 0.5) + ' ' + (y - h * 0.25) + ' ' + (x + w * 0.45) + ' ' + y + ' ' + x + ' ' + y + 'C' + (x - w * 0.45) + ' ' + y + ' ' + (x - w * 0.5) + ' ' + (y - h * 0.25) + ' ' + x + ' ' + (y - h * 0.55) + 'Z" fill="' + c2 + '"/>';
  }

  /* ฉากหลังขนาดใหญ่ 3 ชั้น ต่อเนื่องลงไปสองข้างของแผ่น QR และหลังแถบข้อความ */
  function deco(sc) {
    var v = sc.v || 0, cx = [690, 700, 670, 700][v], cy = [250, 260, 240, 250][v];
    var wave = [
      'M0 360C220 300 380 400 560 330S820 250 950 300V1120H0Z',
      'M0 430L950 200V1120H0Z',
      'M0 250C200 330 420 260 600 340S850 400 950 330V1120H0Z',
      'M0 300L300 390L620 260L950 370V1120H0Z'
    ][v];
    var low = [
      'M0 800C200 760 300 860 475 830S800 760 950 820V1120H0Z',
      'M0 760L400 840L950 700V1120H0Z',
      'M0 840C250 780 330 880 500 820S820 800 950 760V1120H0Z',
      'M0 820L280 760L640 850L950 770V1120H0Z'
    ][v];
    return '<circle cx="' + cx + '" cy="' + cy + '" r="310" fill="' + sc.c1 + '"/>' +
      '<path d="' + wave + '" fill="' + sc.c2 + '"/>' +
      '<path d="' + low + '" fill="' + sc.c3 + '"/>';
  }

  /* ------------------------------------------------------------------
     ฉากภาพวาดของแต่ละสาร — draw(k) คืนค่า SVG ภายใน (k = คำนำหน้า id ไม่ซ้ำต่อใบ)
     ------------------------------------------------------------------ */
  var SCENES = {};

  /* EX-SF-02 KEROSENE — ตะเกียงเจ้าพายุ เปลวไฟเรืองแสง */
  SCENES['EX-SF-02'] = {
    ground: '#14213D', c1: '#1F3366', c2: '#182A52', c3: '#0F1B36', band: '#0B1426', accent: '#F59E0B', ink: '#FCD34D', v: 0,
    draw: function (k) {
      return '<defs><radialGradient id="' + k + 'g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FBBF24" stop-opacity=".8"/><stop offset=".55" stop-color="#F59E0B" stop-opacity=".28"/><stop offset="1" stop-color="#F59E0B" stop-opacity="0"/></radialGradient>' +
        '<clipPath id="' + k + 'f"><path d="M586 410H774C800 410 806 436 796 452C788 470 770 474 760 474H600C590 474 572 470 564 452C554 436 560 410 586 410Z"/></clipPath></defs>' +
        '<circle cx="680" cy="290" r="300" fill="url(#' + k + 'g)"/>' +
        '<circle cx="680" cy="290" r="150" fill="none" stroke="#F59E0B" stroke-opacity=".4" stroke-width="6"/>' +
        '<circle cx="680" cy="290" r="215" fill="none" stroke="#F59E0B" stroke-opacity=".25" stroke-width="6"/>' +
        '<circle cx="680" cy="290" r="280" fill="none" stroke="#F59E0B" stroke-opacity=".14" stroke-width="6"/>' +
        shadow(685, 486, 175, 15, 0.4) +
        '<g transform="translate(685 478) scale(1.1) translate(-685 -478)">' +
        '<path d="M612 150C606 60 754 60 748 150" fill="none" stroke="#92400E" stroke-width="20" stroke-linecap="round"/>' +
        '<path d="M624 138C624 86 690 70 730 96" fill="none" stroke="#F59E0B" stroke-width="6" stroke-linecap="round" opacity=".8"/>' +
        '<rect x="660" y="112" width="40" height="24" rx="8" fill="#92400E"/>' +
        '<path d="M590 194L622 130H738L770 194Z" fill="#B45309"/>' +
        '<path d="M590 194L622 130H662L632 194Z" fill="#F59E0B" opacity=".6"/>' +
        '<path d="M738 130L770 194H730Z" fill="#7C2D12" opacity=".45"/>' +
        '<rect x="582" y="188" width="196" height="22" rx="11" fill="#92400E"/>' +
        '<path d="M622 210H738C782 266 784 334 750 394H610C576 334 578 266 622 210Z" fill="#FDE68A" fill-opacity=".3" stroke="#FCD34D" stroke-width="6"/>' +
        '<ellipse cx="680" cy="305" rx="88" ry="100" fill="url(#' + k + 'g)"/>' +
        '<path d="M680 222C716 274 742 310 712 354C700 370 660 370 648 354C618 310 644 274 680 222Z" fill="#F59E0B"/>' +
        '<path d="M680 264C702 298 712 324 694 348C686 356 674 356 666 348C648 324 658 298 680 264Z" fill="#FDE68A"/>' +
        '<ellipse cx="680" cy="338" rx="11" ry="17" fill="#fff"/>' +
        '<path d="M640 210L626 394M720 210L734 394" fill="none" stroke="#92400E" stroke-width="9" opacity=".9"/>' +
        '<path d="M604 256C596 296 598 336 612 372" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".7"/>' +
        '<rect x="600" y="390" width="160" height="26" rx="10" fill="#B45309"/>' +
        '<path d="M586 410H774C800 410 806 436 796 452C788 470 770 474 760 474H600C590 474 572 470 564 452C554 436 560 410 586 410Z" fill="#D97706"/>' +
        '<g clip-path="url(#' + k + 'f)"><rect x="705" y="400" width="110" height="80" fill="#7C2D12" opacity=".5"/><rect x="560" y="402" width="30" height="80" fill="#FDE68A" opacity=".35"/></g>' +
        '<path d="M570 440H790" stroke="#92400E" stroke-width="5" opacity=".6"/>' +
        '<rect x="792" y="424" width="34" height="22" rx="7" fill="#92400E"/><rect x="800" y="428" width="10" height="14" rx="3" fill="#F59E0B"/></g>' +
        drop(520, 300, 26, '#F59E0B') + drop(470, 380, 18, '#FBBF24', 0.8) + drop(560, 420, 14, '#FDE68A', 0.8) +
        sparkle(500, 190, 34, '#FDE68A', 0.9) + sparkle(860, 150, 26, '#FDE68A', 0.8) + sparkle(880, 380, 20, '#FCD34D', 0.7) +
        '<circle cx="450" cy="250" r="7" fill="#FBBF24" opacity=".8"/><circle cx="880" cy="250" r="6" fill="#FBBF24" opacity=".7"/>';
    }
  };

  /* EX-SF-04 PF18 — แกลลอนของเหลวใส พร้อมแถบ pH ที่ตัวชี้อยู่ที่ 14 */
  SCENES['EX-SF-04'] = {
    ground: '#3A2E8F', c1: '#5043B8', c2: '#30257A', c3: '#241B5F', band: '#170F45', accent: '#67E8F9', ink: '#A5F3FC', v: 1,
    draw: function (k) {
      var body = 'M508 158H712Q740 158 740 186V442Q740 472 710 472H510Q480 472 480 442V186Q480 158 508 158Z';
      return '<defs><linearGradient id="' + k + 'p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6D28D9"/><stop offset=".2" stop-color="#2563EB"/><stop offset=".4" stop-color="#14B8A6"/><stop offset=".52" stop-color="#84CC16"/><stop offset=".68" stop-color="#FACC15"/><stop offset=".83" stop-color="#F97316"/><stop offset="1" stop-color="#DC2626"/></linearGradient>' +
        '<clipPath id="' + k + 'c"><path d="' + body + '"/></clipPath></defs>' +
        shadow(612, 482, 180, 15, 0.4) +
        '<path d="M585 160V108Q585 84 610 84H692Q716 84 716 108V160" fill="none" stroke="#DBEAFE" stroke-width="36" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M585 160V108Q585 84 610 84H692Q716 84 716 108V160" fill="none" stroke="#93C5FD" stroke-width="6" stroke-linecap="round" opacity=".7" transform="translate(10 6)"/>' +
        '<path d="' + body + '" fill="#E0F2FE"/>' +
        '<g clip-path="url(#' + k + 'c)">' +
        '<path d="M470 262C520 244 560 280 610 262S700 244 750 262V480H470Z" fill="#22D3EE"/>' +
        '<path d="M470 262C520 244 560 280 610 262S700 244 750 262V280C700 262 660 298 610 280S520 262 470 280Z" fill="#A5F3FC" opacity=".9"/>' +
        '<rect x="696" y="150" width="50" height="330" fill="#0E7490" opacity=".28"/>' +
        '<rect x="490" y="170" width="20" height="300" rx="10" fill="#fff" opacity=".75"/>' +
        '<rect x="480" y="206" width="260" height="8" fill="#7DD3FC" opacity=".6"/><rect x="480" y="226" width="260" height="8" fill="#7DD3FC" opacity=".6"/>' +
        '</g>' +
        '<rect x="526" y="312" width="170" height="124" rx="14" fill="#fff"/>' +
        drop(611, 330, 26, '#3A2E8F') +
        '<rect x="548" y="396" width="126" height="9" rx="4.5" fill="#C7D2FE"/><rect x="568" y="414" width="86" height="9" rx="4.5" fill="#C7D2FE"/>' +
        bubble(555, 268, 14, '#fff', '#fff', 0.2) + bubble(660, 250, 10, '#fff', '#fff', 0.2) + bubble(690, 300, 16, '#fff', '#fff', 0.2) + bubble(530, 455, 9, '#fff', '#fff', 0.2) +
        '<rect x="508" y="112" width="62" height="52" rx="9" fill="#FBBF24"/><rect x="508" y="112" width="20" height="52" rx="9" fill="#FDE68A" opacity=".7"/>' +
        '<path d="M536 120V158M550 120V158" stroke="#B45309" stroke-width="5" opacity=".6"/>' +
        '<rect x="802" y="108" width="64" height="364" rx="20" fill="#fff"/>' +
        '<rect x="810" y="116" width="48" height="348" rx="14" fill="url(#' + k + 'p)"/>' +
        '<path d="M810 160H826M810 190H820M810 220H826M810 250H820M810 280H826M810 310H820M810 340H826M810 370H820M810 400H826M810 430H820" stroke="#fff" stroke-width="4" opacity=".85"/>' +
        '<rect x="798" y="116" width="72" height="50" rx="14" fill="none" stroke="#fff" stroke-width="8"/>' +
        '<path d="M790 141L754 122V160Z" fill="#fff"/>' +
        drop(440, 330, 20, '#67E8F9', 0.9) + drop(900, 90, 14, '#A5F3FC', 0.8) + sparkle(460, 200, 28, '#A5F3FC', 0.9) + sparkle(900, 500, 18, '#fff', 0.7);
    }
  };

  /* EX-SF-12 OXYGEN — ถังแก๊สสูง วาล์ว ฟองก๊าซ โมเลกุล O2 */
  SCENES['EX-SF-12'] = {
    ground: '#1D9BF0', c1: '#59B8F5', c2: '#1583D0', c3: '#0F68AA', band: '#0A3B66', accent: '#FFFFFF', ink: '#FFFFFF', v: 2,
    draw: function (k) {
      var body = 'M596 470V222C596 168 650 160 652 128H728C730 160 784 168 784 222V450Q784 470 764 470H616Q596 470 596 450Z';
      function mol(x, y, r, rot) {
        return '<g transform="rotate(' + rot + ' ' + x + ' ' + y + ')"><circle cx="' + (x - r * 0.62) + '" cy="' + y + '" r="' + r + '" fill="#fff"/><circle cx="' + (x + r * 0.62) + '" cy="' + y + '" r="' + r + '" fill="#fff"/>' +
          '<path d="M' + (x - r * 0.62) + ' ' + (y - r * 0.28) + 'H' + (x + r * 0.62) + 'M' + (x - r * 0.62) + ' ' + (y + r * 0.28) + 'H' + (x + r * 0.62) + '" stroke="#0A3B66" stroke-width="' + (r * 0.16) + '" stroke-linecap="round"/>' +
          '<circle cx="' + (x - r * 1.05) + '" cy="' + (y - r * 0.5) + '" r="' + (r * 0.2) + '" fill="#BAE6FD"/><circle cx="' + (x + r * 0.2) + '" cy="' + (y - r * 0.5) + '" r="' + (r * 0.2) + '" fill="#BAE6FD"/></g>';
      }
      return '<defs><clipPath id="' + k + 'c"><path d="' + body + '"/></clipPath></defs>' +
        shadow(690, 482, 185, 15, 0.35) +
        '<rect x="588" y="456" width="204" height="22" rx="8" fill="#475569"/>' +
        '<path d="' + body + '" fill="#F1F5F9"/>' +
        '<g clip-path="url(#' + k + 'c)">' +
        '<rect x="736" y="120" width="60" height="360" fill="#94A3B8" opacity=".5"/>' +
        '<rect x="590" y="290" width="200" height="120" fill="#0B4F8A"/><rect x="736" y="290" width="60" height="120" fill="#06325C" opacity=".6"/>' +
        '<rect x="590" y="290" width="200" height="8" fill="#38BDF8"/><rect x="590" y="402" width="200" height="8" fill="#38BDF8"/>' +
        '<rect x="612" y="140" width="22" height="320" rx="11" fill="#fff" opacity=".9"/>' +
        '</g>' +
        '<circle cx="690" cy="350" r="40" fill="#fff"/><circle cx="676" cy="350" r="15" fill="none" stroke="#0B4F8A" stroke-width="7"/><circle cx="704" cy="350" r="15" fill="none" stroke="#0B4F8A" stroke-width="7"/>' +
        '<rect x="640" y="104" width="100" height="36" rx="9" fill="#94A3B8"/><rect x="640" y="104" width="30" height="36" rx="9" fill="#CBD5E1"/>' +
        '<rect x="662" y="64" width="56" height="48" rx="8" fill="#FBBF24"/><rect x="662" y="64" width="18" height="48" rx="8" fill="#FDE68A" opacity=".8"/>' +
        '<rect x="716" y="76" width="56" height="24" rx="6" fill="#F59E0B"/><rect x="766" y="70" width="16" height="36" rx="4" fill="#B45309"/>' +
        '<rect x="684" y="42" width="12" height="28" fill="#B45309"/><ellipse cx="690" cy="42" rx="76" ry="13" fill="#F59E0B"/><ellipse cx="672" cy="39" rx="42" ry="6" fill="#FDE68A" opacity=".8"/>' +
        bubble(520, 150, 30, '#fff', '#fff', 0.25) + bubble(570, 90, 18, '#fff', '#fff', 0.25) + bubble(500, 60, 12, '#fff', '#fff', 0.25) +
        bubble(850, 200, 26, '#fff', '#fff', 0.25) + bubble(880, 120, 16, '#fff', '#fff', 0.25) + bubble(830, 60, 11, '#fff', '#fff', 0.25) + bubble(878, 300, 14, '#fff', '#fff', 0.25) +
        mol(500, 310, 36, -25) + mol(540, 420, 28, 20) + mol(868, 400, 26, -30) + sparkle(470, 240, 22, '#fff', 0.9) + sparkle(900, 40, 20, '#fff', 0.8);
    }
  };

  /* EX-SF-03 PN331 — แผ่นเหล็ก ครึ่งหนึ่งเป็นสนิม อีกครึ่งเคลือบผลึกซิงก์ฟอสเฟต */
  SCENES['EX-SF-03'] = {
    ground: '#3F5468', c1: '#5E778E', c2: '#34495C', c3: '#283A49', band: '#1B2733', accent: '#FB923C', ink: '#FDBA74', v: 3,
    draw: function (k) {
      var cr = [[770, 200, 42, 34], [850, 168, 34, 28], [868, 262, 46, 36], [790, 300, 40, 30], [738, 382, 46, 32], [846, 388, 38, 28], [812, 236, 24, 20], [884, 336, 26, 20], [730, 170, 26, 22], [704, 300, 28, 20], [790, 130, 24, 18]];
      var crystals = '';
      cr.forEach(function (c) { crystals += prism(c[0], c[1], c[2], c[3], '#F8FAFC', '#CBD5E1', '#8DA0B5'); });
      return '<defs><clipPath id="' + k + 'p"><rect x="470" y="110" width="420" height="340" rx="22"/></clipPath>' +
        '<clipPath id="' + k + 'z"><path d="M692 100L706 150L678 190L710 232L682 272L714 312L686 362L716 402L694 470H900V100Z"/></clipPath></defs>' +
        shadow(690, 474, 250, 14, 0.4) +
        '<g transform="rotate(-4 680 280)">' +
        '<rect x="482" y="124" width="420" height="340" rx="22" fill="#0F172A" opacity=".35"/>' +
        '<rect x="470" y="110" width="420" height="340" rx="22" fill="#94A3B8"/>' +
        '<g clip-path="url(#' + k + 'p)">' +
        '<rect x="470" y="110" width="240" height="340" fill="#C2410C"/>' +
        scatter(26, 480, 120, 700, 440, 22, 7, '#9A3412', 0.6) + scatter(30, 480, 120, 700, 440, 11, 11, '#EA580C', 0.7) + scatter(40, 480, 120, 700, 440, 4, 5, '#431407', 0.55) +
        '<path d="M470 110H540L470 190Z" fill="#fff" opacity=".1"/>' +
        '<g clip-path="url(#' + k + 'z)"><rect x="680" y="100" width="230" height="370" fill="#A8B8CB"/>' + crystals +
        prism(880, 440, 30, 16, '#F8FAFC', '#CBD5E1', '#8DA0B5') + prism(760, 440, 22, 12, '#F8FAFC', '#CBD5E1', '#8DA0B5') + '</g>' +
        '</g>' +
        '<rect x="470" y="110" width="420" height="340" rx="22" fill="none" stroke="#1E293B" stroke-width="12"/>' +
        '<path d="M486 126H700" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/>' +
        '<g fill="#475569" stroke="#1E293B" stroke-width="3"><circle cx="500" cy="140" r="11"/><circle cx="860" cy="140" r="11"/><circle cx="500" cy="420" r="11"/><circle cx="860" cy="420" r="11"/></g>' +
        '<g stroke="#1E293B" stroke-width="3"><path d="M494 140H506M860 134V146M494 420H506M854 420H866"/></g>' +
        '</g>' +
        prism(380, 440, 58, 28, '#F8FAFC', '#CBD5E1', '#8DA0B5') + prism(320, 464, 36, 16, '#F8FAFC', '#CBD5E1', '#8DA0B5') + prism(425, 352, 34, 40, '#F8FAFC', '#CBD5E1', '#8DA0B5') +
        '<path d="M470 400l-26 20 20 6z" fill="#C2410C"/><path d="M440 330l-20 20 18 8z" fill="#9A3412"/>' +
        sparkle(520, 70, 28, '#fff', 0.8) + sparkle(900, 470, 20, '#fff', 0.8) + sparkle(360, 300, 18, '#fff', 0.7);
    }
  };

  /* EX-SF-05 PK33 — กระสอบเปิดปากกับพลั่วตักเม็ดสีขาวเทลงกอง */
  SCENES['EX-SF-05'] = {
    ground: '#0F766E', c1: '#1A9A8E', c2: '#0C5F58', c3: '#094A45', band: '#063A36', accent: '#99F6E4', ink: '#99F6E4', v: 0,
    draw: function (k) {
      var sack = 'M446 472C434 402 430 322 446 244L480 204H632L666 244C682 322 678 402 666 472Z';
      return '<defs><clipPath id="' + k + 's"><path d="' + sack + '"/></clipPath></defs>' +
        shadow(690, 480, 260, 13, 0.35) +
        '<path d="' + sack + '" fill="#D6B48A"/>' +
        '<g clip-path="url(#' + k + 's)"><rect x="620" y="200" width="60" height="280" fill="#A47A4A" opacity=".55"/><rect x="440" y="200" width="30" height="280" fill="#F3DDB9" opacity=".6"/>' +
        '<path d="M440 300C500 290 600 310 680 296V310C600 324 500 304 440 314Z" fill="#B8925F" opacity=".5"/></g>' +
        '<path d="M446 244C480 262 632 262 666 244L632 204H480Z" fill="#B8925F"/>' +
        '<ellipse cx="556" cy="212" rx="84" ry="22" fill="#6B4423"/><ellipse cx="556" cy="214" rx="70" ry="14" fill="#F8FAFC"/>' +
        scatter(26, 500, 206, 612, 222, 4, 21, '#CBD5E1', 0.9) +
        '<rect x="478" y="296" width="156" height="112" rx="12" fill="#fff"/><rect x="478" y="296" width="156" height="28" rx="12" fill="#0F766E"/><rect x="478" y="312" width="156" height="12" fill="#0F766E"/>' +
        '<path d="M556 338l32 18v36l-32 18l-32-18v-36z" fill="#99F6E4" stroke="#0F766E" stroke-width="7" stroke-linejoin="round"/><circle cx="556" cy="374" r="12" fill="#0F766E"/>' +
        '<path d="M452 450H660" stroke="#8B6538" stroke-width="5" stroke-dasharray="14 10"/>' +
        '<path d="M572 478C610 424 660 388 730 380C800 374 860 424 922 478Z" fill="#E2E8F0"/>' +
        '<path d="M730 380C800 374 860 424 922 478H800C790 430 770 396 730 380Z" fill="#B6C3D1"/>' +
        scatter(70, 590, 392, 900, 474, 6, 3, '#fff', 0.95) + scatter(40, 600, 420, 900, 474, 5, 9, '#94A3B8', 0.6) +
        '<g transform="rotate(38 820 200)"><rect x="868" y="124" width="22" height="92" rx="11" fill="#475569"/><rect x="872" y="128" width="7" height="84" rx="3.5" fill="#94A3B8"/>' +
        '<path d="M744 196H900V214Q900 280 822 280Q744 280 744 214Z" fill="#94A3B8"/><path d="M744 196H800V280Q744 280 744 214Z" fill="#CBD5E1" opacity=".7"/>' +
        '<ellipse cx="822" cy="196" rx="78" ry="14" fill="#F8FAFC"/><path d="M780 192H860" stroke="#CBD5E1" stroke-width="4"/></g>' +
        scatter(14, 722, 268, 770, 380, 7, 13, '#fff', 0.95) + '<path d="M740 270C748 310 744 350 736 384" stroke="#fff" stroke-width="3" opacity=".5" fill="none"/>' +
        scatter(16, 560, 60, 760, 170, 6, 17, '#99F6E4', 0.6) + sparkle(820, 80, 26, '#fff', 0.9) + sparkle(900, 330, 18, '#99F6E4', 0.9) + sparkle(470, 160, 20, '#99F6E4', 0.9);
    }
  };

  /* EX-SF-06 PD10 — ชิ้นงานเกียร์บนตะขอจุ่มลงอ่างล้างคราบน้ำมัน */
  SCENES['EX-SF-06'] = {
    ground: '#0284C7', c1: '#3AA9E3', c2: '#0369A1', c3: '#075985', band: '#053A5C', accent: '#FEF3C7', ink: '#FEF3C7', v: 2,
    draw: function (k) {
      var teeth = '';
      for (var i = 0; i < 12; i++) teeth += '<rect x="-17" y="-122" width="34" height="46" rx="5" transform="rotate(' + (i * 30) + ')"/>';
      return '<defs><clipPath id="' + k + 't"><rect x="450" y="330" width="460" height="150"/></clipPath></defs>' +
        '<rect x="448" y="36" width="440" height="26" rx="10" fill="#475569"/><rect x="448" y="36" width="440" height="9" rx="4" fill="#94A3B8"/>' +
        '<rect x="660" y="62" width="60" height="34" rx="8" fill="#1E293B"/><circle cx="676" cy="102" r="12" fill="#CBD5E1"/><circle cx="704" cy="102" r="12" fill="#CBD5E1"/>' +
        '<path d="M690 96V200" stroke="#E2E8F0" stroke-width="12" stroke-linecap="round"/><path d="M690 96V200" stroke="#94A3B8" stroke-width="3" stroke-dasharray="10 8"/>' +
        '<path d="M690 196V236Q690 262 716 262" fill="none" stroke="#F1F5F9" stroke-width="14" stroke-linecap="round"/>' +
        '<g transform="translate(690 330)">' +
        '<circle r="108" fill="#475569"/><g fill="#475569">' + teeth + '</g>' +
        '<circle r="98" fill="#64748B"/><path d="M-98 0A98 98 0 0 1 0 -98" fill="none" stroke="#CBD5E1" stroke-width="9" stroke-linecap="round" opacity=".8"/>' +
        '<g fill="#1E293B" opacity=".8"><circle cx="0" cy="-62" r="16"/><circle cx="54" cy="-31" r="16"/><circle cx="54" cy="31" r="16"/><circle cx="0" cy="62" r="16"/><circle cx="-54" cy="31" r="16"/><circle cx="-54" cy="-31" r="16"/></g>' +
        '<circle r="30" fill="#94A3B8"/><circle r="14" fill="#1E293B"/></g>' +
        '<g clip-path="url(#' + k + 't)"><rect x="450" y="344" width="460" height="140" fill="#BAE6FD" opacity=".5"/></g>' +
        '<path d="M452 344C500 326 540 360 590 344S680 326 730 344S820 362 870 344S900 340 908 344V332H452Z" fill="#FEF3C7"/>' +
        '<path d="M440 330H470V470Q470 484 484 484H876Q890 484 890 470V330H910V474Q910 504 880 504H470Q440 504 440 474Z" fill="#E2E8F0"/>' +
        '<rect x="440" y="320" width="34" height="22" rx="8" fill="#CBD5E1"/><rect x="886" y="320" width="34" height="22" rx="8" fill="#CBD5E1"/>' +
        drop(612, 238, 14, '#FDE68A', 0.95) + drop(778, 256, 12, '#FDE68A', 0.95) + drop(766, 190, 10, '#FDE68A', 0.9) + drop(618, 290, 9, '#FDE68A', 0.9) +
        bubble(520, 400, 22, '#fff', '#fff', 0.3) + bubble(560, 450, 14, '#fff', '#fff', 0.3) + bubble(846, 410, 18, '#fff', '#fff', 0.3) + bubble(870, 456, 12, '#fff', '#fff', 0.3) + bubble(810, 318, 16, '#fff', '#fff', 0.3) +
        bubble(500, 300, 18, '#FEF3C7', '#fff', 0.2) + bubble(470, 240, 12, '#FEF3C7', '#fff', 0.2) + bubble(540, 190, 9, '#FEF3C7', '#fff', 0.2) + sparkle(880, 190, 24, '#FEF3C7', 0.9) + sparkle(470, 120, 20, '#FEF3C7', 0.8);
    }
  };

  /* EX-SF-07 AC55 — ขวดรูปชมพู่ของเหลวสีเหลืองใส ฟองลอย เส้นความเร็ว */
  SCENES['EX-SF-07'] = {
    ground: '#FACC15', c1: '#FDE047', c2: '#EAB308', c3: '#CA8A04', band: '#18181B', accent: '#FACC15', stripe: '#FACC15', ring: '#18181B', ink: '#FDE047', v: 1,
    draw: function (k) {
      var fl = 'M638 108H732V236L850 438Q870 472 830 472H540Q500 472 520 438L638 236Z';
      return '<defs><clipPath id="' + k + 'f"><path d="' + fl + '"/></clipPath></defs>' +
        '<path d="M452 200H560M430 262H540M470 322H570" stroke="#18181B" stroke-width="16" stroke-linecap="round"/><path d="M500 232H590M446 292H500" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".9"/>' +
        '<path d="M880 150L910 176L880 202M850 150L880 176L850 202" fill="none" stroke="#18181B" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>' +
        shadow(686, 482, 190, 14, 0.3) +
        '<path d="' + fl + '" fill="#fff" fill-opacity=".85"/>' +
        '<g clip-path="url(#' + k + 'f)"><path d="M480 330C560 310 620 350 690 330S800 310 880 336V480H480Z" fill="#F59E0B"/>' +
        '<path d="M480 330C560 310 620 350 690 330S800 310 880 336V352C800 326 760 366 690 346S560 326 480 348Z" fill="#FDE68A"/>' +
        '<path d="M760 100L870 330V480H700Z" fill="#B45309" opacity=".25"/><path d="M652 120L650 240L548 420" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".9"/></g>' +
        '<path d="' + fl + '" fill="none" stroke="#18181B" stroke-width="12" stroke-linejoin="round"/>' +
        '<rect x="622" y="76" width="126" height="40" rx="10" fill="#18181B"/><rect x="634" y="84" width="30" height="10" rx="5" fill="#52525B"/>' +
        '<path d="M646 190H724M672 224H700" stroke="#18181B" stroke-width="7" stroke-linecap="round" opacity=".7"/>' +
        bubble(640, 410, 22, '#18181B', '#fff', 0.5) + bubble(720, 380, 16, '#18181B', '#fff', 0.5) + bubble(780, 430, 12, '#18181B', '#fff', 0.5) + bubble(690, 290, 14, '#18181B', '#fff', 0.5) + bubble(690, 190, 10, '#18181B', '#fff', 0.5) + bubble(735, 150, 8, '#18181B', '#fff', 0.5) +
        sparkle(560, 120, 30, '#fff', 0.95) + sparkle(900, 330, 22, '#fff', 0.95) + sparkle(470, 440, 18, '#18181B', 0.8);
    }
  };

  /* EX-SF-08 RTL2000 — ตัวถังรถแขวนจุ่มถังเคลือบอิเล็กโตรโฟเรติก ขั้ว + / − */
  SCENES['EX-SF-08'] = {
    ground: '#0B1B2B', c1: '#133352', c2: '#0E2640', c3: '#0A1B2E', band: '#06101A', accent: '#22D3EE', ink: '#67E8F9', v: 3,
    draw: function (k) {
      var car = 'M470 338V296Q470 280 488 275L572 256L612 208Q624 194 646 194H770Q792 194 804 208L842 256L892 268Q910 272 910 292V338Z';
      var parts = '';
      for (var i = 0; i < 9; i++) parts += '<circle cx="' + (600 + (i % 3) * 110 + (i * 17 % 40)) + '" cy="' + (396 + Math.floor(i / 3) * 30) + '" r="7" fill="#67E8F9"/>';
      return '<defs><clipPath id="' + k + 'c"><path d="' + car + '"/></clipPath>' +
        '<linearGradient id="' + k + 'l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22D3EE" stop-opacity=".75"/><stop offset="1" stop-color="#0E7490" stop-opacity=".9"/></linearGradient></defs>' +
        '<circle cx="690" cy="260" r="210" fill="none" stroke="#22D3EE" stroke-opacity=".18" stroke-width="5"/><circle cx="690" cy="260" r="270" fill="none" stroke="#22D3EE" stroke-opacity=".1" stroke-width="5"/>' +
        '<rect x="440" y="30" width="480" height="24" rx="9" fill="#475569"/><rect x="440" y="30" width="480" height="8" rx="4" fill="#94A3B8"/>' +
        '<rect x="600" y="54" width="82" height="22" rx="7" fill="#1E293B"/><rect x="740" y="54" width="82" height="22" rx="7" fill="#1E293B"/>' +
        '<circle cx="620" cy="84" r="10" fill="#CBD5E1"/><circle cx="662" cy="84" r="10" fill="#CBD5E1"/><circle cx="760" cy="84" r="10" fill="#CBD5E1"/><circle cx="802" cy="84" r="10" fill="#CBD5E1"/>' +
        '<path d="M641 94V196M781 94V196" stroke="#E2E8F0" stroke-width="10" stroke-linecap="round"/>' +
        '<path d="' + car + '" fill="#CBD5E1"/>' +
        '<g clip-path="url(#' + k + 'c)"><rect x="460" y="300" width="460" height="48" fill="#94A3B8"/><rect x="800" y="180" width="120" height="170" fill="#64748B" opacity=".55"/>' +
        '<path d="M470 290H910" stroke="#fff" stroke-width="5" opacity=".7"/></g>' +
        '<path d="M630 262L650 214Q654 206 664 206H714V262ZM728 206H770Q778 206 784 214L812 262H728Z" fill="#1E3A5F"/><path d="M640 258L656 220H690" fill="none" stroke="#7DD3FC" stroke-width="5" opacity=".7"/>' +
        '<rect x="604" y="284" width="46" height="7" rx="3.5" fill="#64748B"/><rect x="752" y="284" width="46" height="7" rx="3.5" fill="#64748B"/>' +
        '<path d="M470 338H910V368H470Z" fill="#94A3B8"/>' +
        '<circle cx="570" cy="352" r="42" fill="#0F172A"/><circle cx="570" cy="352" r="20" fill="#94A3B8"/><circle cx="810" cy="352" r="42" fill="#0F172A"/><circle cx="810" cy="352" r="20" fill="#94A3B8"/>' +
        '<rect x="450" y="332" width="470" height="150" fill="url(#' + k + 'l)"/>' +
        '<path d="M450 340C500 324 540 354 590 340S680 324 730 340S820 356 870 340S910 338 920 340" fill="none" stroke="#CFFAFE" stroke-width="7"/>' +
        '<path d="M432 322H458V484H432Z" fill="#E2E8F0"/><path d="M912 322H938V484H912Z" fill="#E2E8F0"/>' +
        '<circle cx="445" cy="382" r="26" fill="#EF4444"/><path d="M445 366V398M429 382H461" stroke="#fff" stroke-width="8" stroke-linecap="round"/>' +
        '<circle cx="925" cy="382" r="26" fill="#3B82F6"/><path d="M909 382H941" stroke="#fff" stroke-width="8" stroke-linecap="round"/>' +
        parts + '<path d="M500 420H560M870 420H830M510 450H570M860 450H820" stroke="#67E8F9" stroke-width="6" stroke-linecap="round" opacity=".8"/>' +
        '<path d="M566 420L554 414V426ZM834 420L846 414V426Z" fill="#67E8F9"/>' +
        sparkle(500, 150, 24, '#67E8F9', 0.9) + sparkle(890, 120, 20, '#67E8F9', 0.8) + sparkle(480, 220, 14, '#fff', 0.8);
    }
  };

  function puffs(list, fill) {
    var o = '';
    list.forEach(function (p) { o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="' + fill + '" opacity="' + p[3] + '"/>'; });
    return o;
  }

  /* EX-SF-09 RTL2001 — ล้อแม็กแขวนลอยพ้นถังเคลือบ ครึ่งเคลือบแล้ว ครึ่งยังเป็นโลหะเปลือย */
  SCENES['EX-SF-09'] = {
    ground: '#581C4B', c1: '#7D2A69', c2: '#461240', c3: '#350D31', band: '#260924', accent: '#5EEAD4', ink: '#99F6E4', v: 0,
    draw: function (k) {
      function rim(lip, dish, spoke, spokeHl, hub, cap) {
        var o = '<circle cx="680" cy="236" r="166" fill="' + lip + '"/><circle cx="680" cy="236" r="140" fill="' + dish + '"/>';
        for (var i = 0; i < 5; i++) {
          o += '<g transform="rotate(' + (i * 72) + ' 680 236)"><path d="M657 196L643 104Q680 92 717 104L703 196Z" fill="' + spoke + '"/><path d="M652 190L641 110Q650 104 660 102L666 190Z" fill="' + spokeHl + '"/></g>';
        }
        o += '<circle cx="680" cy="236" r="52" fill="' + hub + '"/><circle cx="680" cy="236" r="26" fill="' + cap + '"/>';
        for (var j = 0; j < 5; j++) { var a = j * 72 * Math.PI / 180 - Math.PI / 2; o += '<circle cx="' + (680 + Math.cos(a) * 38).toFixed(1) + '" cy="' + (236 + Math.sin(a) * 38).toFixed(1) + '" r="6" fill="#0F172A" opacity=".7"/>'; }
        return o + '<circle cx="680" cy="236" r="153" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="5"/>';
      }
      return '<defs><clipPath id="' + k + 'h"><path d="M700 60C660 130 730 180 670 240S600 330 566 440H960V60Z"/></clipPath>' +
        '<clipPath id="' + k + 'w"><rect x="450" y="396" width="480" height="90"/></clipPath></defs>' +
        '<rect x="440" y="18" width="480" height="18" rx="8" fill="#475569"/>' +
        '<path d="M680 36V56" stroke="#E2E8F0" stroke-width="12" stroke-linecap="round"/><circle cx="680" cy="64" r="16" fill="none" stroke="#E2E8F0" stroke-width="9"/>' +
        shadow(684, 404, 170, 10, 0.25) +
        rim('#E2E8F0', '#64748B', '#CBD5E1', '#fff', '#E2E8F0', '#94A3B8') +
        '<g clip-path="url(#' + k + 'h)">' + rim('#2DD4BF', '#0F766E', '#14B8A6', '#99F6E4', '#5EEAD4', '#0D9488') + '</g>' +
        '<path d="M700 60C660 130 730 180 670 240S600 330 566 440" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="3 12" stroke-linecap="round" opacity=".6"/>' +
        drop(790, 366, 14, '#2DD4BF') + drop(740, 380, 10, '#5EEAD4') + drop(836, 350, 11, '#2DD4BF') +
        '<path d="M440 408C490 394 540 424 590 408S690 392 740 408S840 424 890 408S920 404 930 408V480H440Z" fill="#14B8A6"/>' +
        '<path d="M440 408C490 394 540 424 590 408S690 392 740 408S840 424 890 408S920 404 930 408" fill="none" stroke="#99F6E4" stroke-width="7"/>' +
        '<ellipse cx="788" cy="428" rx="34" ry="7" fill="none" stroke="#CCFBF1" stroke-width="4" opacity=".9"/><ellipse cx="788" cy="428" rx="62" ry="12" fill="none" stroke="#CCFBF1" stroke-width="3" opacity=".6"/>' +
        '<rect x="430" y="392" width="22" height="94" rx="8" fill="#CBD5E1"/><rect x="918" y="392" width="22" height="94" rx="8" fill="#CBD5E1"/>' +
        bubble(520, 440, 14, '#fff', '#fff', 0.25) + bubble(580, 462, 9, '#fff', '#fff', 0.25) + bubble(870, 450, 12, '#fff', '#fff', 0.25) +
        sparkle(470, 300, 26, '#99F6E4', 0.9) + sparkle(900, 120, 22, '#99F6E4', 0.9) + sparkle(520, 90, 16, '#fff', 0.8) + sparkle(900, 300, 14, '#fff', 0.8);
    }
  };

  /* EX-SF-10 RTL2002 — แกลลอนโลหะเทตัวทำละลายลงบีกเกอร์ มีระลอกคลื่น */
  SCENES['EX-SF-10'] = {
    ground: '#F26B4E', c1: '#F98B72', c2: '#D9522F', c3: '#B53F22', band: '#3B1209', accent: '#FFE4D6', ink: '#FFD9C7', v: 1,
    draw: function (k) {
      return '<defs><clipPath id="' + k + 'b"><path d="M488 298V448Q488 474 514 474H614Q640 474 640 448V298Z"/></clipPath></defs>' +
        shadow(700, 482, 240, 14, 0.3) +
        '<path d="M592 218C592 262 574 300 568 380" fill="none" stroke="#FFE9D9" stroke-width="22" stroke-linecap="round"/><path d="M588 226C588 262 568 300 563 370" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".9"/>' +
        '<g transform="translate(782 190) rotate(-115)">' +
        '<path d="M-90 -140V-176Q-90 -198 -68 -198H-8Q14 -198 14 -176V-140" fill="none" stroke="#0F172A" stroke-width="24" stroke-linecap="round"/>' +
        '<rect x="-112" y="-142" width="224" height="284" rx="28" fill="#334155"/><rect x="-96" y="-126" width="192" height="252" rx="18" fill="#475569"/>' +
        '<rect x="-108" y="-130" width="22" height="240" rx="11" fill="#94A3B8" opacity=".7"/><rect x="72" y="-132" width="38" height="270" rx="18" fill="#0F172A" opacity=".35"/>' +
        '<path d="M-96 -70H96M-96 -50H96M-96 90H96M-96 110H96" stroke="#334155" stroke-width="6"/>' +
        '<rect x="-60" y="-30" width="120" height="96" rx="10" fill="#FFE4D6"/><path d="M-30 0H30M-30 22H12M-30 44H30" stroke="#F26B4E" stroke-width="9" stroke-linecap="round"/>' +
        '<rect x="46" y="-186" width="48" height="52" rx="8" fill="#CBD5E1"/><rect x="38" y="-150" width="64" height="16" rx="6" fill="#FACC15"/><rect x="52" y="-196" width="36" height="14" rx="5" fill="#94A3B8"/></g>' +
        '<g transform="translate(564 474) scale(1.18) translate(-564 -474)">' +
        '<g clip-path="url(#' + k + 'b)"><rect x="480" y="388" width="170" height="90" fill="#FFE4D6" opacity=".9"/><rect x="620" y="298" width="24" height="180" fill="#000" opacity=".1"/></g>' +
        '<ellipse cx="564" cy="388" rx="76" ry="14" fill="#FFF3EA"/><ellipse cx="564" cy="388" rx="26" ry="6" fill="none" stroke="#F26B4E" stroke-opacity=".5" stroke-width="4"/><ellipse cx="564" cy="388" rx="52" ry="10" fill="none" stroke="#F26B4E" stroke-opacity=".35" stroke-width="3"/>' +
        '<path d="M488 296V448Q488 474 514 474H614Q640 474 640 448V296" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-width="9" stroke-linejoin="round"/>' +
        '<path d="M478 292H496M632 292H650" stroke="#fff" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M628 340H640M628 370H640M628 400H640M628 430H640" stroke="#fff" stroke-width="5" opacity=".9"/><path d="M504 310V440" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"/>' +
        '<ellipse cx="564" cy="388" rx="102" ry="22" fill="none" stroke="#fff" stroke-width="4" opacity=".4"/></g>' +
        drop(520, 250, 12, '#FFE9D9', 0.9) + drop(456, 340, 10, '#FFE9D9', 0.8) + sparkle(470, 150, 26, '#fff', 0.9) + sparkle(900, 400, 22, '#FFE4D6', 0.9) + sparkle(440, 440, 14, '#fff', 0.8);
    }
  };

  /* EX-SF-11 ADHESION PROMOTER 520 — ม้วนเทปโฟมกดติดบนขอบประตูรถ */
  SCENES['EX-SF-11'] = {
    ground: '#BE185D', c1: '#D93C7D', c2: '#9D1250', c3: '#7C0E3F', band: '#4A0A26', accent: '#FBCFE8', ink: '#FBCFE8', v: 3,
    draw: function (k) {
      return '<defs><clipPath id="' + k + 's"><rect x="440" y="424" width="320" height="40"/></clipPath></defs>' +
        '<rect x="430" y="398" width="510" height="84" rx="20" fill="#1F2937"/><rect x="430" y="398" width="510" height="12" rx="6" fill="#9CA3AF"/><rect x="430" y="416" width="510" height="6" fill="#374151"/>' +
        '<circle cx="790" cy="214" r="132" fill="#6B7280"/><circle cx="780" cy="204" r="132" fill="#E5E7EB"/>' +
        '<circle cx="780" cy="204" r="112" fill="none" stroke="#CBD5E1" stroke-width="5"/><circle cx="780" cy="204" r="94" fill="none" stroke="#CBD5E1" stroke-width="5"/><circle cx="780" cy="204" r="76" fill="none" stroke="#CBD5E1" stroke-width="5"/>' +
        scatter(40, 660, 90, 900, 320, 3, 4, '#9CA3AF', 0.35) +
        '<circle cx="780" cy="204" r="58" fill="#B07A4A"/><circle cx="780" cy="204" r="40" fill="#7C0E3F"/><path d="M742 186A40 40 0 0 1 780 164" stroke="#fff" stroke-width="5" fill="none" opacity=".25"/>' +
        '<path d="M672 130A112 112 0 0 1 760 94" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"/>' +
        '<path d="M760 332C760 392 724 434 652 442H452" fill="none" stroke="#9CA3AF" stroke-width="44"/>' +
        '<path d="M760 330C760 390 724 430 652 438H452" fill="none" stroke="#E5E7EB" stroke-width="38"/>' +
        '<path d="M752 330C752 384 720 424 650 428H452" fill="none" stroke="#fff" stroke-width="7" opacity=".75"/>' +
        scatter(46, 452, 424, 660, 450, 2.6, 8, '#9CA3AF', 0.55) +
        '<g transform="rotate(24 592 432)"><rect x="578" y="250" width="28" height="170" rx="14" fill="#FBCFE8"/><rect x="582" y="256" width="8" height="158" rx="4" fill="#fff" opacity=".7"/></g>' +
        '<circle cx="592" cy="432" r="34" fill="#111827"/><circle cx="592" cy="432" r="34" fill="none" stroke="#374151" stroke-width="6"/><circle cx="592" cy="432" r="12" fill="#9CA3AF"/>' +
        '<path d="M520 370L492 398M520 370L548 398" stroke="#FBCFE8" stroke-width="8" stroke-linecap="round" fill="none" opacity="0"/>' +
        '<path d="M486 330L450 330M486 352L460 352" stroke="#FBCFE8" stroke-width="9" stroke-linecap="round" opacity=".8"/>' +
        sparkle(500, 130, 28, '#FBCFE8', 0.9) + sparkle(910, 400, 18, '#FBCFE8', 0.9) + sparkle(900, 60, 20, '#fff', 0.8);
    }
  };

  /* EX-SF-13 CO2 — ก้อนน้ำแข็งแห้ง หมอกไหลลง โมเลกุล O=C=O */
  SCENES['EX-SF-13'] = {
    ground: '#374151', c1: '#566376', c2: '#2C3541', c3: '#1F2733', band: '#0F141C', accent: '#E0F2FE', ink: '#E0F2FE', v: 2,
    draw: function (k) {
      var T = '#F8FAFC', L = '#DBEAFE', R = '#8FB8EC';
      function atom(x, y, r, f, s) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '" stroke="' + s + '" stroke-width="6"/><circle cx="' + (x - r * 0.35) + '" cy="' + (y - r * 0.35) + '" r="' + (r * 0.2) + '" fill="#fff" opacity=".8"/>'; }
      return shadow(700, 482, 250, 14, 0.35) +
        prism(690, 298, 134, 124, T, L, R) +
        scatter(34, 590, 190, 790, 410, 3, 5, '#fff', 0.9) +
        prism(530, 432, 76, 40, T, L, R) + prism(850, 420, 92, 54, T, L, R) +
        scatter(16, 790, 350, 920, 470, 3, 8, '#fff', 0.9) + scatter(8, 480, 370, 590, 470, 3, 2, '#fff', 0.9) +
        '<path d="M452 330H70" stroke="none"/>' +
        '<path d="M120 336H178M262 336H316" stroke="#E0F2FE" stroke-width="7" stroke-linecap="round"/><path d="M120 358H178M262 358H316" stroke="#E0F2FE" stroke-width="7" stroke-linecap="round"/>' +
        atom(88, 347, 36, '#7DD3FC', '#E0F2FE') + atom(222, 347, 46, '#111827', '#E0F2FE') + atom(356, 347, 36, '#7DD3FC', '#E0F2FE') +
        puffs([[560, 470, 44, 0.8], [620, 482, 54, 0.85], [700, 476, 60, 0.85], [790, 482, 52, 0.85], [870, 474, 50, 0.8], [920, 440, 40, 0.7], [520, 440, 34, 0.6], [470, 478, 40, 0.6], [900, 396, 36, 0.45], [610, 400, 30, 0.35]], '#E5EDF7') +
        puffs([[480, 410, 28, 0.35], [440, 446, 34, 0.45], [420, 478, 30, 0.45]], '#E5EDF7') +
        puffs([[10, 1120, 120, 0.3], [130, 1130, 90, 0.35], [40, 1010, 78, 0.2], [110, 1050, 60, 0.22], [20, 920, 48, 0.12], [940, 1120, 120, 0.3], [820, 1130, 90, 0.35], [912, 1010, 78, 0.2], [842, 1050, 60, 0.22], [930, 920, 48, 0.12]], '#E5EDF7') +
        snow(520, 140, 34, '#E0F2FE', 0.9) + snow(900, 90, 24, '#E0F2FE', 0.8) + snow(470, 260, 22, '#E0F2FE', 0.8) + sparkle(600, 80, 20, '#fff', 0.9);
    }
  };

  /* EX-SF-14 NITROGEN — ถังเก็บความเย็นจัด ไอเย็นล้นปาก ผลึกน้ำแข็ง */
  SCENES['EX-SF-14'] = {
    ground: '#0E7490', c1: '#2AA5C2', c2: '#0B5C73', c3: '#084A5C', band: '#06303D', accent: '#A5F3FC', ink: '#CFFAFE', v: 0,
    draw: function (k) {
      return '<defs><clipPath id="' + k + 'd"><rect x="590" y="196" width="210" height="276" rx="46"/></clipPath></defs>' +
        shadow(695, 482, 190, 14, 0.35) +
        '<path d="M590 300H556Q536 300 536 320V362Q536 382 556 382H590M800 300H834Q854 300 854 320V362Q854 382 834 382H800" fill="none" stroke="#334155" stroke-width="18"/>' +
        '<rect x="636" y="130" width="118" height="90" rx="12" fill="#94A3B8"/><rect x="636" y="130" width="34" height="90" rx="12" fill="#CBD5E1"/>' +
        '<rect x="590" y="196" width="210" height="276" rx="46" fill="#CBD5E1"/>' +
        '<g clip-path="url(#' + k + 'd)"><rect x="728" y="190" width="80" height="290" fill="#8EA2BA" opacity=".65"/><rect x="604" y="200" width="26" height="270" rx="13" fill="#fff" opacity=".9"/>' +
        '<rect x="590" y="296" width="210" height="100" fill="#0891B2"/><rect x="728" y="296" width="80" height="100" fill="#0E6E88" opacity=".7"/><rect x="590" y="296" width="210" height="8" fill="#67E8F9"/><rect x="590" y="388" width="210" height="8" fill="#67E8F9"/></g>' +
        '<text x="695" y="368" text-anchor="middle" font-family="Segoe UI,Tahoma,sans-serif" font-size="84" font-weight="800" fill="#fff">N\u2082</text>' +
        '<rect x="620" y="112" width="150" height="30" rx="13" fill="#E2E8F0"/><ellipse cx="695" cy="118" rx="64" ry="12" fill="#0B4A5C"/><ellipse cx="695" cy="120" rx="50" ry="7" fill="#A5F3FC" opacity=".8"/>' +
        '<rect x="576" y="458" width="238" height="22" rx="9" fill="#475569"/>' +
        '<path d="M836 120H916L898 168H854Z" fill="#94A3B8"/><path d="M836 120H870L858 168H854Z" fill="#CBD5E1"/><rect x="826" y="106" width="100" height="18" rx="9" fill="#475569"/>' +
        puffs([[650, 104, 34, 0.95], [715, 92, 40, 0.95], [770, 108, 30, 0.9], [610, 142, 34, 0.9], [580, 190, 34, 0.85], [560, 250, 30, 0.7], [790, 150, 36, 0.9], [816, 210, 34, 0.8], [830, 276, 30, 0.6], [690, 50, 26, 0.7], [740, 34, 20, 0.6]], '#F0FDFF') +
        puffs([[560, 470, 40, 0.7], [500, 480, 34, 0.6], [850, 476, 46, 0.7], [910, 460, 34, 0.55]], '#E0F7FA') +
        snow(500, 150, 36, '#CFFAFE', 0.95) + snow(470, 300, 28, '#CFFAFE', 0.9) + snow(880, 330, 30, '#CFFAFE', 0.9) + snow(900, 230, 20, '#CFFAFE', 0.8) + snow(520, 400, 20, '#CFFAFE', 0.8) +
        sparkle(450, 220, 18, '#fff', 0.9) + sparkle(870, 60, 18, '#fff', 0.9);
    }
  };

  /* EX-SF-15 LPG — ถังแก๊สครัวเรือน พร้อมหัวปรับ สายยาง และเตาไฟสีฟ้า */
  SCENES['EX-SF-15'] = {
    ground: '#EA580C', c1: '#F58A47', c2: '#C2410C', c3: '#9A3412', band: '#431407', accent: '#FEF3C7', ink: '#FED7AA', v: 1,
    draw: function (k) {
      var tank = 'M450 306Q450 218 550 218Q650 218 650 306V418Q650 470 598 470H502Q450 470 450 418Z';
      var fl = '';
      [[736, 64, 24], [762, 86, 28], [790, 100, 30], [818, 86, 28], [846, 64, 24], [872, 52, 20]].forEach(function (f, i) {
        fl += flame(f[0], 388, f[1], f[2], '#38BDF8', '#E0F2FE');
      });
      return '<defs><clipPath id="' + k + 't"><path d="' + tank + '"/></clipPath>' +
        '<radialGradient id="' + k + 'g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FEF3C7" stop-opacity=".7"/><stop offset="1" stop-color="#FEF3C7" stop-opacity="0"/></radialGradient></defs>' +
        '<ellipse cx="800" cy="360" rx="170" ry="130" fill="url(#' + k + 'g)"/>' +
        shadow(690, 482, 250, 14, 0.35) +
        '<path d="M590 112C720 36 930 80 912 300V412" fill="none" stroke="#111827" stroke-width="22" stroke-linecap="round"/><path d="M596 104C720 32 922 74 902 300V400" fill="none" stroke="#4B5563" stroke-width="5" stroke-linecap="round"/>' +
        '<rect x="712" y="384" width="176" height="86" rx="12" fill="#4B5563"/><rect x="712" y="384" width="26" height="86" rx="12" fill="#9CA3AF" opacity=".6"/><rect x="858" y="384" width="30" height="86" fill="#1F2937" opacity=".45"/>' +
        '<ellipse cx="800" cy="474" rx="118" ry="14" fill="#1F2937"/><ellipse cx="800" cy="388" rx="92" ry="16" fill="#6B7280"/><ellipse cx="800" cy="388" rx="62" ry="9" fill="#111827"/>' +
        fl +
        '<rect x="890" y="404" width="30" height="30" rx="8" fill="#9CA3AF"/>' +
        '<path d="M490 244V196Q490 166 520 166H580Q610 166 610 196V244" fill="none" stroke="#1E3A8A" stroke-width="18" stroke-linecap="round"/>' +
        '<path d="' + tank + '" fill="#1D4ED8"/>' +
        '<g clip-path="url(#' + k + 't)"><rect x="604" y="200" width="60" height="280" fill="#1E3A8A" opacity=".6"/><rect x="468" y="224" width="24" height="240" rx="12" fill="#93C5FD" opacity=".85"/>' +
        '<path d="M440 330C520 350 580 350 660 330" fill="none" stroke="#1E3A8A" stroke-width="7"/><path d="M440 436C520 456 580 456 660 436" fill="none" stroke="#1E3A8A" stroke-width="7"/></g>' +
        '<rect x="500" y="354" width="100" height="74" rx="12" fill="#FEF3C7"/>' + flame(550, 414, 48, 22, '#EA580C', '#FACC15') +
        '<rect x="466" y="458" width="168" height="22" rx="9" fill="#1E3A8A"/>' +
        '<rect x="520" y="116" width="62" height="62" rx="10" fill="#FBBF24"/><rect x="520" y="116" width="20" height="62" rx="10" fill="#FDE68A" opacity=".8"/>' +
        '<rect x="502" y="92" width="98" height="36" rx="12" fill="#F59E0B"/><circle cx="551" cy="78" r="20" fill="#B45309"/><rect x="545" y="60" width="12" height="36" rx="5" fill="#FDE68A"/>' +
        '<rect x="582" y="98" width="30" height="22" rx="6" fill="#B45309"/>' +
        sparkle(470, 140, 26, '#FEF3C7', 0.9) + sparkle(900, 470, 16, '#FEF3C7', 0.9) + sparkle(430, 300, 16, '#FEF3C7', 0.8);
    }
  };

  /* EX-SF-16 THINNER 3A — ถังโลหะเปิดฝา พู่กัน และรอยทาสีที่ผสมทินเนอร์ */
  SCENES['EX-SF-16'] = {
    ground: '#DC2626', c1: '#EE5A5A', c2: '#B91C1C', c3: '#8F1414', band: '#450A0A', accent: '#FECACA', ink: '#FECACA', v: 2,
    draw: function (k) {
      return '<path d="M436 112C560 80 740 136 930 70" fill="none" stroke="#FEF3C7" stroke-width="48" stroke-linecap="round"/><path d="M448 96C560 66 740 122 920 56M452 126C570 96 740 150 920 88" fill="none" stroke="#FCA5A5" stroke-width="3" opacity=".6"/>' +
        '<path d="M470 188C600 166 780 218 934 152" fill="none" stroke="#FCA5A5" stroke-width="42" stroke-linecap="round"/><path d="M450 256C560 244 640 276 706 258" fill="none" stroke="#fff" stroke-width="38" stroke-linecap="round"/>' +
        shadow(660, 482, 200, 14, 0.35) +
        '<path d="M545 270C516 150 806 150 775 270" fill="none" stroke="#475569" stroke-width="10"/>' +
        '<rect x="540" y="256" width="240" height="214" rx="16" fill="#CBD5E1"/><rect x="722" y="256" width="58" height="214" rx="16" fill="#94A3B8"/><rect x="552" y="264" width="22" height="198" rx="11" fill="#fff" opacity=".85"/>' +
        '<rect x="540" y="300" width="240" height="12" fill="#94A3B8"/><rect x="540" y="424" width="240" height="12" fill="#94A3B8"/>' +
        '<rect x="540" y="326" width="240" height="84" fill="#FEF3C7"/><rect x="722" y="326" width="58" height="84" fill="#E8D79F"/><circle cx="620" cy="368" r="26" fill="#DC2626"/><circle cx="620" cy="368" r="11" fill="#FEF3C7"/><path d="M664 350H748M664 372H730M664 392H748" stroke="#DC2626" stroke-width="9" stroke-linecap="round"/>' +
        '<ellipse cx="660" cy="258" rx="122" ry="30" fill="#E5E7EB" stroke="#94A3B8" stroke-width="6"/><ellipse cx="660" cy="262" rx="104" ry="22" fill="#FEF3C7"/><path d="M590 262C620 252 650 272 680 262S730 254 740 262" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M580 272C578 320 586 336 592 346" fill="none" stroke="#FEF3C7" stroke-width="16" stroke-linecap="round"/>' +
        '<g transform="translate(724 186) rotate(-45)"><rect x="8" y="-15" width="200" height="30" rx="15" fill="#F59E0B"/><rect x="14" y="-12" width="190" height="9" rx="4" fill="#FDE68A" opacity=".8"/><rect x="-44" y="-24" width="56" height="48" rx="8" fill="#CBD5E1"/><rect x="-44" y="-24" width="56" height="12" rx="6" fill="#fff" opacity=".7"/><path d="M-44 -24H-100Q-122 0 -100 24H-44Z" fill="#FEF3C7"/><path d="M-100 -24Q-122 0 -100 24" fill="none" stroke="#E8D79F" stroke-width="5"/><path d="M-70 -16V16M-86 -16V16" stroke="#E8D79F" stroke-width="3"/></g>' +
        drop(480, 330, 14, '#FEF3C7', 0.95) + drop(440, 400, 10, '#FCA5A5', 0.95) + drop(880, 360, 12, '#FEF3C7', 0.9) + sparkle(900, 230, 22, '#fff', 0.9) + sparkle(470, 440, 16, '#FEF3C7', 0.8);
    }
  };

  /* EX-SF-17 GEAR OIL — เฟืองขบกันมีน้ำมันสีทองไหลผ่านฟัน */
  SCENES['EX-SF-17'] = {
    ground: '#422006', c1: '#6E3C10', c2: '#331A05', c3: '#261303', band: '#1A0D02', accent: '#FBBF24', ink: '#FCD34D', v: 3,
    draw: function (k) {
      var th = -Math.atan2(132, 200), pA = 2 * Math.PI / 16;
      return '<defs><clipPath id="' + k + 'a"><path d="' + gearPath(650, 300, 165, 140, 16, th + pA / 2) + '"/></clipPath></defs>' +
        '<circle cx="690" cy="260" r="240" fill="#F59E0B" opacity=".13"/>' +
        '<path d="' + gearPath(656, 306, 165, 140, 16, th + pA / 2) + '" fill="#000" opacity=".35"/>' +
        '<path d="' + gearPath(650, 300, 165, 140, 16, th + pA / 2) + '" fill="#D97706" stroke="#92400E" stroke-width="6" stroke-linejoin="round"/>' +
        '<circle cx="650" cy="300" r="128" fill="#F59E0B"/><circle cx="650" cy="300" r="128" fill="none" stroke="#B45309" stroke-width="6"/>' +
        '<g clip-path="url(#' + k + 'a)"><path d="M520 300A130 130 0 0 1 650 170" fill="none" stroke="#FDE68A" stroke-width="12" stroke-linecap="round" opacity=".85"/><rect x="700" y="150" width="140" height="330" fill="#92400E" opacity=".35"/></g>' +
        '<g fill="#422006"><circle cx="650" cy="212" r="22"/><circle cx="734" cy="273" r="22"/><circle cx="702" cy="372" r="22"/><circle cx="598" cy="372" r="22"/><circle cx="566" cy="273" r="22"/></g>' +
        '<circle cx="650" cy="300" r="42" fill="#B45309"/><circle cx="650" cy="300" r="16" fill="#422006"/><path d="M620 280A36 36 0 0 1 650 262" fill="none" stroke="#FDE68A" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="' + gearPath(856, 174, 100, 80, 10, Math.PI + th) + '" fill="#000" opacity=".35"/>' +
        '<path d="' + gearPath(850, 168, 100, 80, 10, Math.PI + th) + '" fill="#F59E0B" stroke="#92400E" stroke-width="6" stroke-linejoin="round"/>' +
        '<circle cx="850" cy="168" r="70" fill="#FBBF24"/><circle cx="850" cy="168" r="70" fill="none" stroke="#B45309" stroke-width="5"/><circle cx="850" cy="168" r="26" fill="#B45309"/><circle cx="850" cy="168" r="10" fill="#422006"/>' +
        '<g fill="#422006"><circle cx="850" cy="118" r="12"/><circle cx="898" cy="152" r="12"/><circle cx="880" cy="208" r="12"/><circle cx="820" cy="208" r="12"/><circle cx="802" cy="152" r="12"/></g>' +
        '<path d="M756 20H804C810 90 800 150 808 212L758 212C766 150 754 90 756 20Z" fill="#FBBF24"/><path d="M764 24C766 90 760 150 766 206" fill="none" stroke="#FDE68A" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M520 300A130 130 0 0 1 650 170" fill="none" stroke="#FBBF24" stroke-width="16" stroke-linecap="round" opacity=".9"/>' +
        '<path d="M744 220C770 232 790 236 812 222" fill="none" stroke="#FBBF24" stroke-width="18" stroke-linecap="round"/>' +
        '<ellipse cx="690" cy="478" rx="250" ry="14" fill="#F59E0B"/><ellipse cx="640" cy="474" rx="150" ry="6" fill="#FDE68A" opacity=".8"/>' +
        drop(560, 430, 12, '#FBBF24') + drop(720, 440, 14, '#FBBF24') + drop(900, 270, 14, '#FBBF24', 0.95) + drop(470, 330, 30, '#FBBF24') + drop(440, 400, 14, '#FDE68A', 0.9) +
        sparkle(500, 150, 26, '#FDE68A', 0.9) + sparkle(920, 400, 18, '#FDE68A', 0.9);
    }
  };

  /* EX-SF-18 DIESEL — หัวจ่ายน้ำมัน สายยาง หยดน้ำมัน และรถบรรทุกเป็นฉากหลัง */
  SCENES['EX-SF-18'] = {
    ground: '#15803D', c1: '#27A957', c2: '#11662F', c3: '#0C4F24', band: '#07351A', accent: '#BBF7D0', ink: '#BBF7D0', v: 0,
    draw: function (k) {
      return '<g fill="#0A3F1D"><path d="M432 480V372L470 328H540V480Z"/><rect x="566" y="318" width="364" height="140" rx="62"/><rect x="432" y="446" width="498" height="30"/></g>' +
        '<path d="M452 372L478 340H528V372Z" fill="#22A24F" opacity=".75"/><path d="M600 340H890" stroke="#22A24F" stroke-width="10" stroke-linecap="round" opacity=".7"/><path d="M600 366H860" stroke="#22A24F" stroke-width="6" stroke-linecap="round" opacity=".5"/>' +
        '<g fill="#052E16"><circle cx="500" cy="454" r="30"/><circle cx="700" cy="454" r="30"/><circle cx="800" cy="454" r="30"/><circle cx="890" cy="454" r="30"/></g><g fill="#22A24F"><circle cx="500" cy="454" r="11"/><circle cx="700" cy="454" r="11"/><circle cx="800" cy="454" r="11"/><circle cx="890" cy="454" r="11"/></g>' +
        '<path d="M777 214C870 216 912 170 892 96S870 20 884 -10" fill="none" stroke="#111827" stroke-width="22" stroke-linecap="round"/><path d="M778 206C866 208 904 164 884 96S864 20 878 -10" fill="none" stroke="#4B5563" stroke-width="5" stroke-linecap="round"/>' +
        '<g transform="translate(655 238) rotate(-14) scale(1.12)">' +
        '<rect x="-196" y="-9" width="156" height="18" rx="7" fill="#9CA3AF"/><rect x="-196" y="-9" width="156" height="6" rx="3" fill="#E5E7EB"/><path d="M-196 -9L-210 -2V2L-196 9Z" fill="#6B7280"/><rect x="-100" y="-16" width="14" height="32" rx="5" fill="#6B7280"/>' +
        '<rect x="-46" y="-48" width="160" height="78" rx="20" fill="#111827"/><rect x="-46" y="-48" width="160" height="14" rx="7" fill="#374151"/><rect x="-6" y="-48" width="22" height="78" fill="#FACC15"/><rect x="40" y="-48" width="12" height="78" fill="#FACC15"/>' +
        '<rect x="16" y="22" width="68" height="112" rx="20" fill="#FACC15"/><rect x="22" y="28" width="12" height="100" rx="6" fill="#FEF08A" opacity=".8"/>' +
        '<path d="M-34 28V92Q-34 126 2 126H18" fill="none" stroke="#111827" stroke-width="13" stroke-linecap="round"/><path d="M-10 30L-2 74H14L16 30Z" fill="#374151"/>' +
        '<rect x="108" y="-30" width="30" height="42" rx="9" fill="#9CA3AF"/></g>' +
        drop(488, 296, 14, '#FDE047') + drop(480, 352, 10, '#FDE047', 0.9) + drop(496, 400, 8, '#FDE047', 0.8) +
        sparkle(900, 280, 18, '#BBF7D0', 0.9) + sparkle(470, 130, 24, '#BBF7D0', 0.9) + sparkle(560, 70, 14, '#fff', 0.8) + shadow(700, 482, 230, 10, 0.3);
    }
  };

  /* EX-SF-19 ARGON — หัวเชื่อม TIG ก๊าซปกคลุม (ทรงกรวย) และอาร์ก พร้อมสัญลักษณ์ Ar */
  SCENES['EX-SF-19'] = {
    ground: '#7E22CE', c1: '#9C4EE4', c2: '#6419A6', c3: '#4C1380', band: '#2E0B52', accent: '#E9D5FF', ink: '#F3E8FF', v: 2,
    draw: function (k) {
      var atoms = '';
      [[470, 280, 22], [520, 350, 16], [460, 410, 26], [560, 250, 12], [500, 460, 12]].forEach(function (a) { atoms += bubble(a[0], a[1], a[2], '#F3E8FF', '#fff', 0.18); });
      return '<defs><linearGradient id="' + k + 'c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#E9D5FF" stop-opacity=".12"/></linearGradient>' +
        '<radialGradient id="' + k + 'a" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#C4F1FF" stop-opacity=".9"/><stop offset="1" stop-color="#67E8F9" stop-opacity="0"/></radialGradient></defs>' +
        '<rect x="440" y="456" width="490" height="26" rx="8" fill="#94A3B8"/><rect x="440" y="456" width="490" height="8" rx="4" fill="#E2E8F0"/>' +
        '<path d="M634 384L520 458H820L696 380Z" fill="url(#' + k + 'c)"/><path d="M634 384L520 458H570L650 396Z" fill="#fff" opacity=".18"/>' +
        '<ellipse cx="668" cy="458" rx="96" ry="12" fill="#FDE68A" opacity=".9"/><ellipse cx="668" cy="458" rx="48" ry="6" fill="#fff"/>' +
        '<g transform="translate(662 410) rotate(18)">' +
        '<path d="M0 -300C0 -380 70 -410 150 -470" fill="none" stroke="#111827" stroke-width="26" stroke-linecap="round"/><path d="M0 -300C0 -380 66 -408 144 -466" fill="none" stroke="#4B5563" stroke-width="5" stroke-linecap="round"/>' +
        '<rect x="-34" y="-340" width="68" height="150" rx="16" fill="#374151"/><rect x="-34" y="-340" width="18" height="150" rx="9" fill="#9CA3AF" opacity=".7"/><path d="M-34 -300H34M-34 -270H34M-34 -240H34" stroke="#1F2937" stroke-width="5"/>' +
        '<rect x="-54" y="-208" width="108" height="86" rx="18" fill="#1F2937"/><rect x="-54" y="-208" width="26" height="86" rx="13" fill="#6B7280" opacity=".7"/>' +
        '<path d="M-46 -124H46L28 -26H-28Z" fill="#F4C99A"/><path d="M-46 -124H-22L-14 -26H-28Z" fill="#FBE3C8"/><path d="M-40 -94H40" stroke="#C77D3A" stroke-width="8"/>' +
        '<rect x="-4" y="-40" width="8" height="74" rx="3" fill="#E5E7EB"/></g>' +
        '<circle cx="656" cy="438" r="62" fill="url(#' + k + 'a)"/><path d="M656 372V500M600 438H712M616 398L696 478M696 398L616 478" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>' +
        '<circle cx="656" cy="438" r="16" fill="#fff"/>' +
        atoms + '<circle cx="852" cy="150" r="76" fill="#000" opacity=".22" transform="translate(6 8)"/><circle cx="852" cy="150" r="76" fill="#fff"/><circle cx="852" cy="150" r="64" fill="none" stroke="#7E22CE" stroke-width="6"/>' +
        '<text x="852" y="178" text-anchor="middle" font-family="Segoe UI,Tahoma,sans-serif" font-size="84" font-weight="800" fill="#7E22CE">Ar</text>' +
        sparkle(900, 330, 22, '#E9D5FF', 0.9) + sparkle(470, 130, 24, '#E9D5FF', 0.9) + sparkle(900, 440, 14, '#fff', 0.9);
    }
  };

  /* EX-SF-20 ANTI-SPATTER — ประกายเชื่อมกระเด็นออกจากแผ่นเหล็กที่เคลือบฟิล์มน้ำยา พร้อมขวดสเปรย์ */
  SCENES['EX-SF-20'] = {
    ground: '#18181B', c1: '#2C2C34', c2: '#222228', c3: '#121215', band: '#09090B', accent: '#F97316', ink: '#FDBA74', v: 1,
    draw: function (k) {
      var sp = function (x1, y1, x2, y2, c) { return '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="' + c + '" stroke-width="11" stroke-linecap="round"/>'; };
      return '<defs><linearGradient id="' + k + 'f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7DD3FC" stop-opacity=".9"/><stop offset="1" stop-color="#0284C7" stop-opacity=".7"/></linearGradient>' +
        '<radialGradient id="' + k + 'g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#F97316" stop-opacity=".5"/><stop offset="1" stop-color="#F97316" stop-opacity="0"/></radialGradient></defs>' +
        '<circle cx="800" cy="330" r="260" fill="url(#' + k + 'g)"/>' +
        '<g transform="rotate(-7 790 400)"><rect x="652" y="352" width="290" height="124" rx="14" fill="#000" opacity=".4" transform="translate(8 10)"/>' +
        '<rect x="652" y="352" width="290" height="124" rx="14" fill="#94A3B8"/><rect x="652" y="352" width="290" height="14" rx="7" fill="#E2E8F0"/>' +
        '<rect x="652" y="352" width="290" height="124" rx="14" fill="url(#' + k + 'f)"/><path d="M690 360L740 360L690 470H652Z" fill="#fff" opacity=".35"/><path d="M780 360L800 360L750 470H730Z" fill="#fff" opacity=".2"/>' +
        '<rect x="652" y="352" width="290" height="124" rx="14" fill="none" stroke="#BAE6FD" stroke-width="6"/></g>' +
        sp(912, 50, 826, 338, '#F97316') + sp(870, 30, 780, 330, '#FDE047') + sp(936, 170, 880, 328, '#F97316') + sp(840, 120, 800, 224, '#FDE047') +
        '<path d="M826 336Q800 270 720 246" fill="none" stroke="#F97316" stroke-width="9" stroke-linecap="round" stroke-dasharray="26 14"/><path d="M780 332Q740 290 664 296" fill="none" stroke="#FDE047" stroke-width="9" stroke-linecap="round" stroke-dasharray="26 14"/><path d="M880 330Q890 280 936 272" fill="none" stroke="#F97316" stroke-width="9" stroke-linecap="round" stroke-dasharray="20 14"/>' +
        '<circle cx="716" cy="244" r="13" fill="#FDE047"/><circle cx="658" cy="298" r="11" fill="#F97316"/><circle cx="930" cy="272" r="11" fill="#FDE047"/><circle cx="906" cy="86" r="12" fill="#FDE047"/>' +
        sparkle(826, 338, 34, '#fff', 1) + sparkle(780, 332, 26, '#fff', 1) + sparkle(880, 330, 24, '#fff', 1) +
        '<rect x="452" y="304" width="132" height="168" rx="26" fill="#38BDF8" fill-opacity=".8"/><rect x="452" y="304" width="132" height="168" rx="26" fill="none" stroke="#fff" stroke-width="6"/>' +
        '<path d="M462 372C490 360 520 384 548 372S574 366 580 372V450Q580 466 564 466H472Q462 466 462 450Z" fill="#0284C7" opacity=".55"/><rect x="466" y="320" width="14" height="130" rx="7" fill="#fff" opacity=".7"/>' +
        '<rect x="484" y="352" width="86" height="88" rx="12" fill="#fff"/>' + drop(527, 366, 16, '#0284C7') + '<path d="M500 420H554" stroke="#7DD3FC" stroke-width="8" stroke-linecap="round"/>' +
        '<rect x="492" y="262" width="60" height="46" rx="8" fill="#1E293B"/><rect x="470" y="206" width="120" height="62" rx="16" fill="#1E293B"/><rect x="470" y="206" width="120" height="14" rx="7" fill="#475569"/><rect x="584" y="224" width="46" height="22" rx="7" fill="#0F172A"/>' +
        '<path d="M520 268C526 300 546 316 566 312" fill="none" stroke="#64748B" stroke-width="12" stroke-linecap="round"/>' +
        scatter(24, 636, 226, 700, 296, 3.4, 12, '#7DD3FC', 0.95) + scatter(10, 700, 258, 760, 318, 3, 6, '#BAE6FD', 0.8) +
        sparkle(470, 130, 22, '#FDBA74', 0.9) + sparkle(560, 70, 14, '#FDE047', 0.9) + shadow(520, 478, 90, 8, 0.4);
    }
  };

  /* EX-SF-21 DEGREASER — เฟืองครึ่งขวาเปื้อนคราบน้ำมัน ครึ่งซ้ายล้างแล้วเงา มีแนวโฟมคั่น พร้อมแกลลอนน้ำยา */
  SCENES['EX-SF-21'] = {
    ground: '#0F4C5C', c1: '#176B7F', c2: '#0C3F4D', c3: '#082D38', band: '#051E26', accent: '#A3E635', ink: '#D9F99D', v: 2,
    draw: function (k) {
      var gear = gearPath(782, 258, 176, 138, 12, 0.13);
      var can = 'M462 236H606Q628 236 628 258V446Q628 470 604 470H464Q440 470 440 446V258Q440 236 462 236Z';
      return '<defs><linearGradient id="' + k + 'm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F8FAFC"/><stop offset="1" stop-color="#94A3B8"/></linearGradient>' +
        '<clipPath id="' + k + 'd"><path d="M800 40H980V480H740Q830 380 780 270Q740 170 800 40Z"/></clipPath>' +
        '<clipPath id="' + k + 'c"><path d="' + can + '"/></clipPath></defs>' +
        shadow(782, 462, 150, 12, 0.35) + shadow(534, 478, 120, 10, 0.4) +
        '<path d="' + gear + '" fill="url(#' + k + 'm)"/><circle cx="782" cy="258" r="104" fill="none" stroke="#fff" stroke-width="8" opacity=".8"/>' +
        '<g clip-path="url(#' + k + 'd)"><path d="' + gear + '" fill="#3F2A14"/><circle cx="782" cy="258" r="104" fill="none" stroke="#6B4A22" stroke-width="8"/>' +
        '<path d="M880 150Q930 200 900 270" fill="none" stroke="#A16207" stroke-width="14" stroke-linecap="round" opacity=".7"/><circle cx="860" cy="340" r="16" fill="#1C1208"/><circle cx="900" cy="310" r="9" fill="#1C1208"/><circle cx="850" cy="130" r="11" fill="#1C1208"/></g>' +
        '<circle cx="782" cy="258" r="52" fill="#0C3F4D"/><circle cx="782" cy="258" r="52" fill="none" stroke="#CBD5E1" stroke-width="7"/>' +
        drop(872, 412, 17, '#3F2A14') + drop(916, 372, 13, '#3F2A14') +
        bubble(800, 78, 22, '#7DD3FC', '#fff', 0.92) + bubble(780, 116, 28, '#7DD3FC', '#fff', 0.92) + bubble(764, 164, 24, '#7DD3FC', '#fff', 0.92) + bubble(790, 188, 17, '#7DD3FC', '#fff', 0.92) +
        bubble(806, 326, 26, '#7DD3FC', '#fff', 0.92) + bubble(796, 370, 30, '#7DD3FC', '#fff', 0.92) + bubble(770, 408, 23, '#7DD3FC', '#fff', 0.92) + bubble(808, 414, 17, '#7DD3FC', '#fff', 0.92) +
        sparkle(668, 170, 34, '#fff', 1) + sparkle(700, 350, 24, '#fff', 0.95) + sparkle(650, 90, 18, '#D9F99D', 0.9) +
        '<path d="M500 240V208Q500 188 520 188H588Q608 188 608 208V240" fill="none" stroke="#D9F99D" stroke-width="24" stroke-linejoin="round"/>' +
        '<rect x="450" y="192" width="44" height="48" rx="8" fill="#F97316"/><path d="M464 200V232M480 200V232" stroke="#9A3412" stroke-width="5" opacity=".7"/>' +
        '<path d="' + can + '" fill="#ECFCCB"/><g clip-path="url(#' + k + 'c)"><path d="M430 300C480 284 520 316 560 300S620 288 640 300V480H430Z" fill="#84CC16"/><rect x="594" y="230" width="40" height="246" fill="#3F6212" opacity=".25"/><rect x="450" y="250" width="14" height="206" rx="7" fill="#fff" opacity=".75"/></g>' +
        '<rect x="474" y="326" width="122" height="116" rx="12" fill="#fff"/><path d="' + gearPath(535, 374, 32, 24, 8, 0) + '" fill="#0F4C5C"/><circle cx="535" cy="374" r="10" fill="#fff"/>' + sparkle(572, 348, 13, '#84CC16', 1) +
        '<rect x="496" y="420" width="78" height="9" rx="4.5" fill="#84CC16"/>' +
        bubble(660, 440, 13, '#7DD3FC', '#fff', 0.3) + bubble(690, 462, 8, '#7DD3FC', '#fff', 0.3) + bubble(460, 140, 12, '#7DD3FC', '#fff', 0.3);
    }
  };

  /* @SCENES_INSERT@ */

  /* ฉากกลางสำหรับรหัสที่ยังไม่มีภาพวาด: ขวดแก้วบนพื้นเหล็กสีเทา */
  var GENERIC = {
    ground: '#475569', c1: '#64748B', c2: '#3B4757', c3: '#2B3441', band: '#1E2631', accent: '#CBD5E1', ink: '#F1F5F9', v: 3,
    draw: function (k) {
      return shadow(680, 484, 150, 14, 0.4) +
        '<path d="M640 120H720V230L800 410Q820 470 770 474H590Q540 470 560 410L640 230Z" fill="#E2E8F0" fill-opacity=".9"/>' +
        '<path d="M580 360C620 340 660 372 680 360S740 340 790 364L800 410Q820 470 770 474H590Q540 470 560 410Z" fill="#94A3B8"/>' +
        '<rect x="630" y="100" width="100" height="30" rx="8" fill="#334155"/>' +
        '<path d="M650 140V240L586 396" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".7"/>' +
        bubble(660, 410, 14, '#fff', '#fff', 0.3) + bubble(710, 380, 10, '#fff', '#fff', 0.3) + sparkle(520, 200, 26, '#fff', 0.8) + sparkle(880, 260, 20, '#fff', 0.7);
    }
  };

  function sceneFor(code) {
    if (SCENES[code]) return SCENES[code];
    var base = String(code).replace(/-TH$/, '');
    if (SCENES[base]) return SCENES[base];
    return GENERIC;
  }

  /* ------------------------------------------------------------------
     สร้างใบ Tag
     ------------------------------------------------------------------ */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ชื่อยาว: ขึ้นบรรทัดใหม่ก่อนวงเล็บ เพื่อไม่ตัดคำไทยกลางคำ */
  function nameHtml(name) {
    var i = name.indexOf(' (');
    if (name.length > 36 && i > 0) return esc(name.slice(0, i)) + '<br>' + esc(name.slice(i + 1));
    return esc(name);
  }

  function colorTag(code, name, idx) {
    var sc = sceneFor(code), k = 't' + idx + 'x';
    var svg = '<svg class="ptag-art" viewBox="0 0 950 1380" aria-hidden="true" focusable="false">' +
      '<defs><clipPath id="' + k + 'tag"><rect width="950" height="1380" rx="40"/></clipPath></defs>' +
      '<g clip-path="url(#' + k + 'tag)">' +
      '<rect width="950" height="1380" fill="' + sc.ground + '"/>' +
      deco(sc) + sc.draw(k) +
      '<rect y="1120" width="950" height="260" fill="' + sc.band + '"/>' +
      '<rect y="1120" width="950" height="14" fill="' + (sc.stripe || sc.accent) + '"/>' +
      '<rect x="163" y="492" width="640" height="640" rx="44" fill="#000" opacity=".28"/>' +
      '<rect x="155" y="480" width="640" height="640" rx="44" fill="#fff" stroke="' + (sc.ring || sc.accent) + '" stroke-width="10"/>' +
      '<rect x="46" y="48" width="380" height="191" rx="28" fill="#000" opacity=".25"/>' +
      '<rect x="40" y="40" width="380" height="191" rx="28" fill="#fff"/>' +
      '</g></svg>';
    return '<div class="ptag ptag-color" data-code="' + esc(code) + '" data-band="' + sc.band + '">' + svg +
      '<img class="ptag-logo" src="' + LOGO_COLOR + '" alt="" data-code="โลโก้" loading="eager" decoding="sync">' +
      '<img class="ptag-qr" src="qr/' + encodeURIComponent(code) + '.png" alt="QR ' + esc(code) + '" data-code="' + esc(code) + '" loading="eager" decoding="sync">' +
      '<div class="ptag-text"><div class="ptag-code" style="color:' + sc.ink + '">' + esc(code) + '</div>' +
      '<div class="ptag-name">' + nameHtml(name) + '</div><div class="ptag-scan">' + SCAN_TEXT + '</div></div></div>';
  }

  function bwTag(code, name) {
    return '<div class="ptag ptag-bw" data-code="' + esc(code) + '">' +
      '<img class="ptag-logo" src="' + LOGO_GRAY + '" alt="" data-code="โลโก้" loading="eager" decoding="sync">' +
      '<img class="ptag-qr" src="qr/' + encodeURIComponent(code) + '.png" alt="QR ' + esc(code) + '" data-code="' + esc(code) + '" loading="eager" decoding="sync">' +
      '<div class="ptag-text"><div class="ptag-code">' + esc(code) + '</div><div class="ptag-name">' + nameHtml(name) + '</div>' +
      '<div class="ptag-sep"></div><div class="ptag-scan">' + SCAN_TEXT + '</div></div></div>';
  }

  function buildSheet(mode, list) {
    var sheet = document.createElement('div');
    sheet.id = 'printSheet';
    sheet.setAttribute('aria-hidden', 'true');
    var html = '';
    for (var i = 0; i < list.length; i += 4) {
      html += '<section class="ps-page">';
      for (var j = i; j < Math.min(i + 4, list.length); j++) {
        html += mode === 'color' ? colorTag(list[j][0], list[j][1], j) : bwTag(list[j][0], list[j][1]);
      }
      html += '</section>';
    }
    sheet.innerHTML = html;
    return sheet;
  }

  /* ------------------------------------------------------------------
     ขั้นตอนพิมพ์
     ------------------------------------------------------------------ */
  var busy = false;
  var sheetEl = null, pageStyleEl = null;
  var saved = null;
  var btnBw, btnColor, alertEl;

  function showAlert(msg) { alertEl.textContent = msg; }

  function restoreUi() {
    var root = document.documentElement;
    root.classList.remove('sds-printing');
    if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.removeChild(sheetEl);
    if (pageStyleEl && pageStyleEl.parentNode) pageStyleEl.parentNode.removeChild(pageStyleEl);
    sheetEl = null; pageStyleEl = null;
    enableButtons();
    if (saved) window.scrollTo(saved.x, saved.y);
    saved = null;
  }

  function enableButtons() {
    [btnBw, btnColor].forEach(function (b) {
      b.disabled = false;
      b.querySelector('.print-btn__label').textContent = b.getAttribute('data-label');
    });
    busy = false;
  }

  /* สั่งพิมพ์แล้วเก็บแผ่นพิมพ์ออก
     - คอม: window.print() ค้างจนปิดหน้าพิมพ์ และ afterprint มาก่อนคืนค่า → เก็บทันที
     - มือถือ: print() คืนค่าทันที หน้าพิมพ์ยังวาดซ้ำได้ → คงแผ่นไว้ แล้วเก็บตอนผู้ใช้กลับมาแตะหน้าเว็บ
     - เบราว์เซอร์ในแอปที่สั่งพิมพ์ไม่ได้: ไม่มี beforeprint → บอกวิธีแก้ ไม่ปล่อยให้ปุ่มค้าง */
  function printAndCleanUp() {
    var opened = false, finished = false, cleaned = false;
    function onBefore() { opened = true; }
    function onAfter() { finished = true; }
    function cleanUp() {
      if (cleaned) return;
      cleaned = true;
      window.removeEventListener('beforeprint', onBefore);
      window.removeEventListener('afterprint', onAfter);
      window.removeEventListener('pointerdown', cleanUp, true);
      window.removeEventListener('keydown', cleanUp, true);
      restoreUi();
    }
    window.addEventListener('beforeprint', onBefore);
    window.addEventListener('afterprint', onAfter);
    try {
      window.print();
    } catch (e) {
      cleanUp();
      throw e;
    }
    if (finished) { cleanUp(); return; }
    saved = null;
    enableButtons();
    window.addEventListener('pointerdown', cleanUp, true);
    window.addEventListener('keydown', cleanUp, true);
    setTimeout(function () {
      if (!opened && !finished && !cleaned) showAlert('ถ้าหน้าพิมพ์ไม่ขึ้น ให้เปิดลิงก์นี้ใน Chrome, Edge หรือ Safari แล้วกดพิมพ์อีกครั้ง');
    }, 1500);
  }

  function withTimeout(p, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('timeout')); }, ms);
      p.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }

  /* คืนรายการรหัสที่โหลดภาพไม่สำเร็จ (ว่างเมื่อโหลดครบ) */
  function loadAll(sheet) {
    var imgs = Array.prototype.slice.call(sheet.querySelectorAll('img'));
    return Promise.all(imgs.map(function (img) {
      return withTimeout(img.decode(), DECODE_TIMEOUT_MS).then(function () { return null; }, function () { return img.getAttribute('data-code'); });
    })).then(function (res) {
      var out = [];
      res.forEach(function (c) { if (c && out.indexOf(c) < 0) out.push(c); });
      return out;
    });
  }

  function start(mode, btn) {
    if (busy) return;
    if (sheetEl) restoreUi();
    busy = true;
    showAlert('');
    saved = { x: window.scrollX, y: window.scrollY };
    [btnBw, btnColor].forEach(function (b) { b.disabled = true; });
    btn.querySelector('.print-btn__label').textContent = 'กำลังเตรียม…';

    var list;
    try {
      if (typeof items === 'undefined' || !items.length) throw new Error('ไม่พบรายการ items');
      list = items;
      sheetEl = buildSheet(mode, list);
      pageStyleEl = document.createElement('style');
      pageStyleEl.id = 'sdsPageStyle';
      pageStyleEl.textContent = '@page{size:A4 portrait;margin:8mm}';
      document.head.appendChild(pageStyleEl);
      document.body.appendChild(sheetEl);
      document.documentElement.classList.add('sds-printing');
    } catch (e) {
      console.error('เตรียมแผ่นพิมพ์ไม่สำเร็จ', e);
      restoreUi();
      showAlert('เตรียมแผ่นพิมพ์ไม่สำเร็จ: ' + e.message);
      return;
    }

    loadAll(sheetEl).then(function (failed) {
      if (failed.length) {
        console.error('โหลดภาพไม่สำเร็จ', failed);
        restoreUi();
        showAlert('ไม่สามารถพิมพ์ได้ เพราะโหลดภาพไม่สำเร็จ: ' + failed.join(', ') + ' — โปรดตรวจสอบการเชื่อมต่อแล้วลองใหม่');
        return;
      }
      try {
        printAndCleanUp();
      } catch (e) {
        console.error('window.print ล้มเหลว', e);
        showAlert('สั่งพิมพ์ไม่สำเร็จ: ' + e.message);
      }
    }).catch(function (e) {
      console.error('เตรียมแผ่นพิมพ์ไม่สำเร็จ', e);
      restoreUi();
      showAlert('เตรียมแผ่นพิมพ์ไม่สำเร็จ: ' + e.message);
    });
  }

  function init() {
    btnBw = document.getElementById('btnPrintBw');
    btnColor = document.getElementById('btnPrintColor');
    if (!btnBw || !btnColor) { console.error('ไม่พบปุ่มพิมพ์ btnPrintBw / btnPrintColor'); return; }
    [btnBw, btnColor].forEach(function (b) { b.setAttribute('data-label', b.querySelector('.print-btn__label').textContent); });
    alertEl = document.createElement('div');
    alertEl.id = 'printAlert';
    alertEl.className = 'print-alert';
    alertEl.setAttribute('role', 'alert');
    btnBw.parentNode.parentNode.insertBefore(alertEl, btnBw.parentNode.nextSibling);
    btnBw.addEventListener('click', function () { start('bw', btnBw); });
    btnColor.addEventListener('click', function () { start('color', btnColor); });
  }

  init();
})();
