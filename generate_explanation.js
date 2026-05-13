const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  HeadingLevel, AlignmentType, BorderStyle, WidthType, ShadingType,
  LevelFormat
} = require('docx');
const fs = require('fs');

const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border };

function h1(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)] });
}
function h2(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });
}
function h3(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(text)] });
}
function p(runs) {
  if (typeof runs === 'string') runs = [new TextRun(runs)];
  return new Paragraph({ children: runs, spacing: { after: 120 } });
}
function code(text) {
  return new Paragraph({
    children: [new TextRun({ text, font: "Courier New", size: 20, color: "2E4057" })],
    spacing: { after: 60 },
    indent: { left: 720 },
    shading: { fill: "F2F2F2", type: ShadingType.CLEAR }
  });
}
function bullet(text) {
  return new Paragraph({
    numbering: { reference: "bullets", level: 0 },
    children: [new TextRun(text)],
    spacing: { after: 80 }
  });
}
function tableRow(cells, isHeader = false) {
  return new TableRow({
    children: cells.map((text, i) => new TableCell({
      borders,
      width: { size: i === 0 ? 3120 : 6240, type: WidthType.DXA },
      shading: isHeader ? { fill: "2E4057", type: ShadingType.CLEAR } : { fill: i % 2 === 0 ? "F7F7F7" : "FFFFFF", type: ShadingType.CLEAR },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({
        children: [new TextRun({
          text,
          bold: isHeader,
          color: isHeader ? "FFFFFF" : "000000",
          size: 20
        })]
      })]
    }))
  });
}

const doc = new Document({
  numbering: {
    config: [
      {
        reference: "bullets",
        levels: [{
          level: 0, format: LevelFormat.BULLET, text: "•",
          alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } }
        }]
      }
    ]
  },
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      {
        id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 36, bold: true, font: "Arial", color: "2E4057" },
        paragraph: { spacing: { before: 360, after: 180 }, outlineLevel: 0 }
      },
      {
        id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: "Arial", color: "1B6CA8" },
        paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1 }
      },
      {
        id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, font: "Arial", color: "2E75B6" },
        paragraph: { spacing: { before: 180, after: 80 }, outlineLevel: 2 }
      }
    ]
  },
  sections: [{
    properties: {
      page: {
        size: { width: 11906, height: 16838 },
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
      }
    },
    children: [

      // ─── TITLE ───
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
        children: [new TextRun({ text: "شرح كود الـ E-puck FSM", bold: true, size: 48, font: "Arial", color: "2E4057" })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 480 },
        children: [new TextRun({ text: "Finite State Machine Robot Controller — Webots", size: 24, font: "Arial", color: "888888" })]
      }),

      // ─── OVERVIEW ───
      h1("نظرة عامة"),
      p("الكود ده بيتحكم في روبوت E-puck داخل بيئة Webots. الروبوت بيستخدم نظام FSM (Finite State Machine) — يعني في أي لحظة هو في حالة واحدة بس من 3 حالات، وبيتنقل بينهم بناءً على اللي الـ sensors بتقراه."),

      new Paragraph({ spacing: { after: 120 } }),

      new Table({
        width: { size: 9026, type: WidthType.DXA },
        columnWidths: [3000, 6026],
        rows: [
          tableRow(["الحالة", "المعنى"], true),
          tableRow(["GO_TO_GOAL", "الروبوت شايف الطريق سالكة، بيتحرك نحو الهدف"]),
          tableRow(["AVOID_OBSTACLE", "الروبوت حس بعائق قدامه، بيتجنبه"]),
          tableRow(["STOP", "الروبوت وصل الهدف، بيوقف"]),
        ]
      }),

      new Paragraph({ spacing: { after: 240 } }),

      // ─── SECTION 1: CONFIG ───
      h1("1. الـ Configuration — إعدادات الروبوت"),
      p("في أول الكود في ثوابت بتتحكم في سلوك الروبوت كله:"),
      code("MAX_SPEED        = 6.28"),
      p([new TextRun({ text: "أقصى سرعة للعجل بالـ radians/second. القيمة 6.28 = 2π = دورة كاملة في الثانية.", color: "555555" })]),

      code("GOAL_X = 0.875492"),
      code("GOAL_Y = -1.52608"),
      p([new TextRun({ text: "إحداثيات الهدف في الـ world. الروبوت هيمشي لحد النقطة دي.", color: "555555" })]),

      code("GOAL_THRESHOLD = 0.1"),
      p([new TextRun({ text: "لو المسافة للهدف بقت أقل من 10cm → الروبوت يعتبر نفسه وصل.", color: "555555" })]),

      code("OBSTACLE_TRIGGER = 80.0"),
      p([new TextRun({ text: "لو أي sensor من الـ sensors الأمامية قرأت قيمة أعلى من 80 → في عائق. كلما قللت الرقم ده، كلما الروبوت يحس بالعائق من مسافة أبعد.", color: "555555" })]),

      code("AVOID_COOLDOWN = 25"),
      p([new TextRun({ text: "بعد ما العائق يختفي من الـ sensors، الروبوت يفضل في حالة AVOID لـ 25 steps إضافية قبل ما يرجع للـ GO_TO_GOAL. ده بيمنع الـ flickering.", color: "555555" })]),

      // ─── SECTION 2: INIT ───
      h1("2. الـ __init__ و setup — التهيئة"),
      p("لما الكلاس يتعمل، بيتعمل:"),
      bullet("ربط الكود بالروبوت عبر Robot()"),
      bullet("حساب الـ timestep — كل كام millisecond تتحدث الـ loop"),
      bullet("تحديد الحالة الابتدائية = GO_TO_GOAL"),
      bullet("تشغيل الموتورات والـ sensors"),

      new Paragraph({ spacing: { after: 120 } }),
      code("self.timestep = int(self.robot.getBasicTimeStep())"),
      p([new TextRun({ text: "الـ timestep عادةً 32ms في Webots. يعني الـ loop بتتكرر ~31 مرة في الثانية.", color: "555555" })]),

      h2("init_motors"),
      p("بيجيب العجلتين ويضبطهم على وضع السرعة (مش وضع الموضع):"),
      code('self.left_motor.setPosition(float("inf"))'),
      p([new TextRun({ text: "float('inf') معناها: الموتور يدور من غير حد — ده وضع السرعة. لو عملنا setPosition(0) مثلاً كان هيقف في موضع معين.", color: "555555" })]),

      h2("init_sensors"),
      p("بيشغل 3 أنواع sensors:"),
      bullet("GPS: بيديه إحداثيات الروبوت في الـ world (x, y, z)"),
      bullet("Compass: بيديه اتجاه الروبوت (زي البوصلة)"),
      bullet("Proximity sensors (ps0 → ps7): بيقيسوا المسافة من العوائق. كل واحد في اتجاه مختلف."),

      new Paragraph({ spacing: { after: 120 } }),
      new Table({
        width: { size: 9026, type: WidthType.DXA },
        columnWidths: [2000, 2000, 5026],
        rows: [
          new TableRow({ children: [
            new TableCell({ borders, width: { size: 2000, type: WidthType.DXA }, shading: { fill: "2E4057", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: "Sensor", bold: true, color: "FFFFFF", size: 20 })] })] }),
            new TableCell({ borders, width: { size: 2000, type: WidthType.DXA }, shading: { fill: "2E4057", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: "الموقع", bold: true, color: "FFFFFF", size: 20 })] })] }),
            new TableCell({ borders, width: { size: 5026, type: WidthType.DXA }, shading: { fill: "2E4057", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: "الاستخدام", bold: true, color: "FFFFFF", size: 20 })] })] }),
          ]}),
          ...[
            ["ps0", "أمام يمين", "الـ sensor الأمامي الأيمن — أهم sensor للكشف"],
            ["ps1", "قطري يمين", "يمين قطري — ثاني أهم"],
            ["ps2", "جانب يمين", "جانب أيمن"],
            ["ps3", "خلف يمين", "خلف الروبوت (مش بنستخدمه في الكود ده)"],
            ["ps4", "خلف يسار", "خلف الروبوت (مش بنستخدمه)"],
            ["ps5", "جانب يسار", "جانب أيسر"],
            ["ps6", "قطري يسار", "يسار قطري — ثاني أهم"],
            ["ps7", "أمام يسار", "الـ sensor الأمامي الأيسر — أهم sensor للكشف"],
          ].map(([s, m, u], i) => new TableRow({ children: [
            new TableCell({ borders, width: { size: 2000, type: WidthType.DXA }, shading: { fill: i%2===0?"F7F7F7":"FFFFFF", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: s, font: "Courier New", size: 20 })] })] }),
            new TableCell({ borders, width: { size: 2000, type: WidthType.DXA }, shading: { fill: i%2===0?"F7F7F7":"FFFFFF", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: m, size: 20 })] })] }),
            new TableCell({ borders, width: { size: 5026, type: WidthType.DXA }, shading: { fill: i%2===0?"F7F7F7":"FFFFFF", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: u, size: 20 })] })] }),
          ]}))
        ]
      }),

      // ─── SECTION 3: RUN LOOP ───
      new Paragraph({ spacing: { after: 240 } }),
      h1("3. الـ run() — القلب الرئيسي"),
      p("ده الـ main loop. بيتكرر كل timestep (32ms) ويعمل 4 خطوات بالترتيب:"),
      code("while self.robot.step(self.timestep) != -1:"),
      p([new TextRun({ text: "الشرط ده معناه: فضل شغال طالما المحاكاة شغالة. لو المحاكاة وقفت (الـ step يرجع -1)، الكود يخرج.", color: "555555" })]),

      new Paragraph({ spacing: { after: 120 } }),
      new Table({
        width: { size: 9026, type: WidthType.DXA },
        columnWidths: [1200, 2500, 5326],
        rows: [
          new TableRow({ children: [
            new TableCell({ borders, width: { size: 1200, type: WidthType.DXA }, shading: { fill: "2E4057", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: "الخطوة", bold: true, color: "FFFFFF", size: 20 })] })] }),
            new TableCell({ borders, width: { size: 2500, type: WidthType.DXA }, shading: { fill: "2E4057", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: "الدالة", bold: true, color: "FFFFFF", size: 20 })] })] }),
            new TableCell({ borders, width: { size: 5326, type: WidthType.DXA }, shading: { fill: "2E4057", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: "بتعمل إيه", bold: true, color: "FFFFFF", size: 20 })] })] }),
          ]}),
          ...[
            ["1", "read_sensors()", "تقرأ GPS + Compass + 8 proximity sensors"],
            ["2", "compute_navigation()", "تحسب المسافة والاتجاه للهدف"],
            ["3", "update_state()", "تقرر الحالة الجديدة (GOAL / AVOID / STOP)"],
            ["4", "execute_state()", "تنفذ السلوك المناسب للحالة الحالية"],
          ].map(([n, fn, desc], i) => new TableRow({ children: [
            new TableCell({ borders, width: { size: 1200, type: WidthType.DXA }, shading: { fill: i%2===0?"EBF3FB":"FFFFFF", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: n, bold: true, size: 22 })] })] }),
            new TableCell({ borders, width: { size: 2500, type: WidthType.DXA }, shading: { fill: i%2===0?"EBF3FB":"FFFFFF", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: fn, font: "Courier New", size: 20, color: "2E4057" })] })] }),
            new TableCell({ borders, width: { size: 5326, type: WidthType.DXA }, shading: { fill: i%2===0?"EBF3FB":"FFFFFF", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: desc, size: 20 })] })] }),
          ]}))
        ]
      }),

      // ─── SECTION 4: NAVIGATION ───
      new Paragraph({ spacing: { after: 240 } }),
      h1("4. الـ compute_navigation() — حسابات الملاحة"),
      p("الدالة دي بتحسب إجابتين مهمتين: الروبوت بعيد قد ايه عن الهدف؟ ومحتاج يلف في أنهو اتجاه؟"),

      h2("حساب المسافة (dist)"),
      code("dx = GOAL_X - pos[0]"),
      code("dy = GOAL_Y - pos[1]"),
      code("dist = sqrt(dx² + dy²)"),
      p([new TextRun({ text: "ده تطبيق لنظرية فيثاغورس. نحسب الفرق في X والفرق في Y، ونطلع الوتر = المسافة الحقيقية.", color: "555555" })]),

      h2("حساب الخطأ في الاتجاه (angle_error)"),
      code("robot_angle  = atan2(com[0], com[1])  # اتجاه الروبوت الحالي من الكومباص"),
      code("target_angle = atan2(dy, dx)           # الاتجاه المطلوب للهدف"),
      code("angle_error  = target_angle - robot_angle"),
      p([new TextRun({ text: "الـ angle_error بتقول: الروبوت محتاج يلف بقد ايه؟", color: "555555" })]),
      bullet("قيمة موجبة (+) = يلف يسار"),
      bullet("قيمة سالبة (−) = يلف يمين"),
      bullet("صفر = شايل الاتجاه الصح"),

      new Paragraph({ spacing: { after: 120 } }),
      p("الـ while loops بعدين بتعمل normalization — تضمن إن الزاوية دايماً بين -π و +π (بين -180 و +180 درجة):"),
      code("while angle_error >  π: angle_error -= 2π"),
      code("while angle_error < -π: angle_error += 2π"),

      // ─── SECTION 5: UPDATE STATE ───
      h1("5. الـ update_state() — قرار الحالة"),
      p("ده قلب الـ FSM. بيتحقق من 3 أولويات بالترتيب — أول شرط يتحقق يحدد الحالة وبيخرج فوراً:"),

      h2("الأولوية 1 — وصل الهدف"),
      code("if dist < GOAL_THRESHOLD:"),
      code("    self.state = STOP"),
      p([new TextRun({ text: "أعلى أولوية. لو وصل على بعد 10cm من الهدف → STOP فوراً بغض النظر عن أي حاجة تانية.", color: "555555" })]),

      h2("الأولوية 2 — كشف عائق"),
      code("if front_obstacle > OBSTACLE_TRIGGER:"),
      code("    self.state = AVOID_OBSTACLE"),
      code("    self.avoid_cooldown_counter = AVOID_COOLDOWN"),
      p([new TextRun({ text: "لو أي sensor أمامي قرأ أكتر من 80 → يدخل AVOID ويـ reset الـ counter على 25.", color: "555555" })]),

      h2("الأولوية 3 — الـ Cooldown"),
      code("if self.avoid_cooldown_counter > 0:"),
      code("    self.avoid_cooldown_counter -= 1"),
      code("    self.state = AVOID_OBSTACLE"),
      p([new TextRun({ text: "حتى لو العائق اختفى من الـ sensors، الروبوت يفضل في AVOID لحد ما الـ counter يوصل لصفر. ده بيمنع الـ flickering (التذبذب السريع بين الحالتين).", color: "555555" })]),

      h2("Default — المشي للهدف"),
      code("self.state = GO_TO_GOAL"),
      p([new TextRun({ text: "لو مفيش عائق والـ cooldown خلص → يرجع يمشي للهدف.", color: "555555" })]),

      // ─── SECTION 6: AVOID ───
      h1("6. الـ avoid_obstacle() — تجنب العائق"),
      p("الدالة دي بتستخدم خوارزمية Braitenberg Vehicle — فكرتها بسيطة جداً: كل sensor بيأثر على العجلة المقابلة على الجانب التاني:"),

      new Paragraph({ spacing: { after: 120 } }),
      new Table({
        width: { size: 9026, type: WidthType.DXA },
        columnWidths: [2500, 3000, 3526],
        rows: [
          tableRow(["الموقف", "اللي بيحصل", "النتيجة"], true),
          ...[
            ["عائق على اليمين", "ps0, ps1, ps2 ترتفع → right_influence كبيرة", "left_speed تقل، right_speed تزيد → يلف يسار (ابتعد)"],
            ["عائق على اليسار", "ps7, ps6, ps5 ترتفع → left_influence كبيرة", "right_speed تقل، left_speed تزيد → يلف يمين (ابتعد)"],
            ["لا عوائق", "كل الـ sensors منخفضة", "base_speed لكلا العجلتين → يمشي للأمام"],
          ].map(([s, w, r], i) => new TableRow({ children: [
            new TableCell({ borders, width: { size: 2500, type: WidthType.DXA }, shading: { fill: i%2===0?"FFF8E1":"FFFFFF", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: s, size: 20 })] })] }),
            new TableCell({ borders, width: { size: 3000, type: WidthType.DXA }, shading: { fill: i%2===0?"FFF8E1":"FFFFFF", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: w, size: 20 })] })] }),
            new TableCell({ borders, width: { size: 3526, type: WidthType.DXA }, shading: { fill: i%2===0?"FFF8E1":"FFFFFF", type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: r, size: 20 })] })] }),
          ]}))
        ]
      }),

      new Paragraph({ spacing: { after: 180 } }),
      p("الـ formula:"),
      code("right_influence = (ps[0]*2.5 + ps[1]*1.5 + ps[2]*1.1) * 0.003"),
      code("left_influence  = (ps[7]*2.5 + ps[6]*1.8 + ps[5]*1.0) * 0.003"),
      code(""),
      code("left_speed  = base_speed - right_influence + left_influence"),
      code("right_speed = base_speed + right_influence - left_influence"),
      p([new TextRun({ text: "الـ SCALE = 0.003 بيحول القراءة الخام (0-1000) لقيمة سرعة معقولة. الـ weights (2.5, 1.5, 1.1) بتحدد مدى تأثير كل sensor — ps0 و ps7 الأماميين أهم فبيتلوا وزن أعلى.", color: "555555" })]),

      // ─── SECTION 7: GO TO GOAL ───
      h1("7. الـ go_to_goal() — المشي للهدف"),
      p("بتحسب سرعات العجلتين بناءً على المسافة والاتجاه:"),
      code("steering = kp * angle_error   # kp = 2.3"),
      p([new TextRun({ text: "الـ steering هو قوة اللفة. كلما كان الخطأ في الاتجاه أكبر، كلما لف الروبوت بسرعة أكبر. الـ kp هو كسب التناسب (Proportional Gain).", color: "555555" })]),

      new Paragraph({ spacing: { after: 120 } }),
      code("left_speed  = base_speed - steering"),
      code("right_speed = base_speed + steering"),
      p([new TextRun({ text: "لو steering موجب (لازم يلف يسار): اليسار تبطأ، اليمين تسرع → يلف يسار. والعكس بالعكس.", color: "555555" })]),

      h2("التبطيء قرب الهدف"),
      code("if dist < 0.6:"),
      code("    base_speed *= (dist / 0.6)"),
      p([new TextRun({ text: "لو بقى على بعد أقل من 60cm من الهدف، البيس سبيد بتتقلل تدريجياً. مثلاً لو dist = 0.3m → base_speed = 50%. ده بيخلي الروبوت يقف بدقة ومش يعدي الهدف.", color: "555555" })]),

      // ─── SECTION 8: SET SPEED ───
      h1("8. الـ set_speed() — Helper"),
      p("دالة مساعدة بسيطة بتضمن إن السرعة دايماً في النطاق المسموح:"),
      code("def set_speed(self, left, right):"),
      code("    self.left_motor.setVelocity( max(min(left,  MAX_SPEED), -MAX_SPEED) )"),
      code("    self.right_motor.setVelocity(max(min(right, MAX_SPEED), -MAX_SPEED) )"),
      p([new TextRun({ text: "بدل ما نكرر الـ clamp في كل دالة، عملنا helper واحد. الـ max(min(...)) بيضمن إن القيمة مش تعلى من MAX_SPEED (+6.28) ومش تنزل تحت -MAX_SPEED (-6.28).", color: "555555" })]),

      // ─── SUMMARY ───
      h1("ملخص التدفق الكامل"),
      p("لما الروبوت يشتغل، الـ loop بتكرر كده:"),
      bullet("يقرأ الـ sensors كل 32ms"),
      bullet("يحسب بعده عن الهدف واتجاهه"),
      bullet("يقرر حالته (GOAL أو AVOID أو STOP)"),
      bullet("لو GOAL: يحسب steering ويمشي للأمام مع لف تدريجي"),
      bullet("لو AVOID: يحسب تأثير كل sensor ويلف بعيد عن العائق مع الاستمرار للأمام"),
      bullet("لو STOP: يوقف العجلات ويخرج من الـ loop"),

      new Paragraph({ spacing: { after: 240 } }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: "─── نهاية الشرح ───", color: "888888", size: 20 })]
      }),
    ]
  }]
});

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync("شرح_كود_الروبوت.docx", buffer);
  console.log("Done");
});
