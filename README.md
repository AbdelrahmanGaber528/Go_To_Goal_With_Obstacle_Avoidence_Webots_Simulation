# شرح كود الـ E-puck FSM
## Finite State Machine Robot Controller — Webots

### نظرة عامة (Overview)
الكود ده بيتحكم في روبوت E-puck داخل بيئة Webots. الروبوت بيستخدم نظام FSM (Finite State Machine) — يعني في أي لحظة هو في حالة واحدة بس من 3 حالات، وبيتنقل بينهم بناءً على اللي الـ sensors بتقراه.

| الحالة | المعنى |
| :--- | :--- |
| **GO_TO_GOAL** | الروبوت شايف الطريق سالكة، بيتحرك نحو الهدف |
| **AVOID_OBSTACLE** | الروبوت حس بعائق قدامه، بيتجنبه |
| **STOP** | الروبوت وصل الهدف، بيوقف |

---

### 1. الـ Configuration — إعدادات الروبوت
في أول الكود في ثوابت بتتحكم في سلوك الروبوت كله:

```python
MAX_SPEED        = 6.28
```
*أقصى سرعة للعجل بالـ radians/second. القيمة 6.28 = 2π = دورة كاملة في الثانية.*

```python
GOAL_X = 0.875492
GOAL_Y = -1.52608
```
*إحداثيات الهدف في الـ world. الروبوت هيمشي لحد النقطة دي.*

```python
GOAL_THRESHOLD = 0.1
```
*لو المسافة للهدف بقت أقل من 10cm → الروبوت يعتبر نفسه وصل.*

```python
OBSTACLE_TRIGGER = 80.0
```
*لو أي sensor من الـ sensors الأمامية قرأت قيمة أعلى من 80 → في عائق. كلما قللت الرقم ده، كلما الروبوت يحس بالعائق من مسافة أبعد.*

```python
AVOID_COOLDOWN = 25
```
*بعد ما العائق يختفي من الـ sensors، الروبوت يفضل في حالة AVOID لـ 25 steps إضافية قبل ما يرجع للـ GO_TO_GOAL. ده بيمنع الـ flickering.*

---

### 2. الـ `__init__` و setup — التهيئة
لما الكلاس يتعمل، بيتعمل:
*   ربط الكود بالروبوت عبر `Robot()`
*   حساب الـ timestep — كل كام millisecond تتحدث الـ loop
*   تحديد الحالة الابتدائية = `GO_TO_GOAL`
*   تشغيل الموتورات والـ sensors

```python
self.timestep = int(self.robot.getBasicTimeStep())
```
*الـ timestep عادةً 32ms في Webots. يعني الـ loop بتتكرر ~31 مرة في الثانية.*

#### `init_motors`
بيجيب العجلتين ويضبطهم على وضع السرعة (مش وضع الموضع):
```python
self.left_motor.setPosition(float("inf"))
```
*`float('inf')` معناها: الموتور يدور من غير حد — ده وضع السرعة. لو عملنا `setPosition(0)` مثلاً كان هيقف في موضع معين.*

#### `init_sensors`
بيشغل 3 أنواع sensors:
*   **GPS**: بيديه إحداثيات الروبوت في الـ world (x, y, z)
*   **Compass**: بيديه اتجاه الروبوت (زي البوصلة)
*   **Proximity sensors (ps0 → ps7)**: بيقيسوا المسافة من العوائق. كل واحد في اتجاه مختلف.

| Sensor | الموقع | الاستخدام |
| :--- | :--- | :--- |
| `ps0` | أمام يمين | الـ sensor الأمامي الأيمن — أهم sensor للكشف |
| `ps1` | قطري يمين | يمين قطري — ثاني أهم |
| `ps2` | جانب يمين | جانب أيمن |
| `ps3` | خلف يمين | خلف الروبوت (مش بنستخدمه في الكود ده) |
| `ps4` | خلف يسار | خلف الروبوت (مش بنستخدمه) |
| `ps5` | جانب يسار | جانب أيسر |
| `ps6` | قطري يسار | يسار قطري — ثاني أهم |
| `ps7` | أمام يسار | الـ sensor الأمامي الأيسر — أهم sensor للكشف |

---

### 3. الـ `run()` — القلب الرئيسي
ده الـ main loop. بيتكرر كل timestep (32ms) ويعمل 4 خطوات بالترتيب:

```python
while self.robot.step(self.timestep) != -1:
```
*الشرط ده معناه: فضل شغال طالما المحاكاة شغالة. لو المحاكاة وقفت (الـ step يرجع -1)، الكود يخرج.*

| الخطوة | الدالة | بتعمل إيه |
| :--- | :--- | :--- |
| 1 | `read_sensors()` | تقرأ GPS + Compass + 8 proximity sensors |
| 2 | `compute_navigation()` | تحسب المسافة والاتجاه للهدف |
| 3 | `update_state()` | تقرر الحالة الجديدة (GOAL / AVOID / STOP) |
| 4 | `execute_state()` | تنفذ السلوك المناسب للحالة الحالية |

---

### 4. الـ `compute_navigation()` — حسابات الملاحة
الدالة دي بتحسب إجابتين مهمتين: الروبوت بعيد قد ايه عن الهدف؟ ومحتاج يلف في أنهو اتجاه؟

#### حساب المسافة (dist)
```python
dx = GOAL_X - pos[0]
dy = GOAL_Y - pos[1]
dist = sqrt(dx² + dy²)
```
*ده تطبيق لنظرية فيثاغورس. نحسب الفرق في X والفرق في Y، ونطلع الوتر = المسافة الحقيقية.*

#### حساب الخطأ في الاتجاه (angle_error)
```python
robot_angle  = atan2(com[0], com[1])  # اتجاه الروبوت الحالي من الكومباص
target_angle = atan2(dy, dx)           # الاتجاه المطلوب للهدف
angle_error  = target_angle - robot_angle
```
*الـ `angle_error` بتقول: الروبوت محتاج يلف بقد ايه؟*
*   قيمة موجبة (+) = يلف يسار
*   قيمة سالبة (−) = يلف يمين
*   صفر = شايل الاتجاه الصح

الـ `while` loops بعدين بتعمل normalization — تضمن إن الزاوية دايماً بين -π و +π (بين -180 و +180 درجة):
```python
while angle_error >  π: angle_error -= 2π
while angle_error < -π: angle_error += 2π
```

---

### 5. الـ `update_state()` — قرار الحالة
ده قلب الـ FSM. بيتحقق من 3 أولويات بالترتيب — أول شرط يتحقق يحدد الحالة وبيخرج فوراً:

#### الأولوية 1 — وصل الهدف
```python
if dist < GOAL_THRESHOLD:
    self.state = STOP
```
*أعلى أولوية. لو وصل على بعد 10cm من الهدف → STOP فوراً بغض النظر عن أي حاجة تانية.*

#### الأولوية 2 — كشف عائق
```python
if front_obstacle > OBSTACLE_TRIGGER:
    self.state = AVOID_OBSTACLE
    self.avoid_cooldown_counter = AVOID_COOLDOWN
```
*لو أي sensor أمامي قرأ أكتر من 80 → يدخل AVOID ويـ reset الـ counter على 25.*

#### الأولوية 3 — الـ Cooldown
```python
if self.avoid_cooldown_counter > 0:
    self.avoid_cooldown_counter -= 1
    self.state = AVOID_OBSTACLE
```
*حتى لو العائق اختفى من الـ sensors، الروبوت يفضل في AVOID لحد ما الـ counter يوصل لصفر. ده بيمنع الـ flickering (التذبذب السريع بين الحالتين).*

#### Default — المشي للهدف
```python
self.state = GO_TO_GOAL
```
*لو مفيش عائق والـ cooldown خلص → يرجع يمشي للهدف.*

---

### 6. الـ `avoid_obstacle()` — تجنب العائق
الدالة دي بتستخدم خوارزمية Braitenberg Vehicle — فكرتها بسيطة جداً: كل sensor بيأثر على العجلة المقابلة على الجانب التاني:

| الموقف | اللي بيحصل | النتيجة |
| :--- | :--- | :--- |
| **عائق على اليمين** | ps0, ps1, ps2 ترتفع → `right_influence` كبيرة | `left_speed` تقل، `right_speed` تزيد → يلف يسار (ابتعد) |
| **عائق على اليسار** | ps7, ps6, ps5 ترتفع → `left_influence` كبيرة | `right_speed` تقل، `left_speed` تزيد → يلف يمين (ابتعد) |
| **لا عوائق** | كل الـ sensors منخفضة | `base_speed` لكلا العجلتين → يمشي للأمام |

الـ formula:
```python
right_influence = (ps[0]*2.5 + ps[1]*1.5 + ps[2]*1.1) * 0.003
left_influence  = (ps[7]*2.5 + ps[6]*1.8 + ps[5]*1.0) * 0.003

left_speed  = base_speed - right_influence + left_influence
right_speed = base_speed + right_influence - left_influence
```
*الـ SCALE = 0.003 بيحول القراءة الخام (0-1000) لقيمة سرعة معقولة. الـ weights (2.5, 1.5, 1.1) بتحدد مدى تأثير كل sensor — ps0 و ps7 الأماميين أهم فبيتلوا وزن أعلى.*

---

### 7. الـ `go_to_goal()` — المشي للهدف
بتحسب سرعات العجلتين بناءً على المسافة والاتجاه:
```python
steering = kp * angle_error   # kp = 3.2
```
*الـ `steering` هو قوة اللفة. كلما كان الخطأ في الاتجاه أكبر، كلما لف الروبوت بسرعة أكبر. الـ `kp` هو كسب التناسب (Proportional Gain).*

```python
left_speed  = base_speed - steering
right_speed = base_speed + steering
```
*لو steering موجب (لازم يلف يسار): اليسار تبطأ، اليمين تسرع → يلف يسار. والعكس بالعكس.*

#### التبطيء قرب الهدف
```python
if dist < 0.6:
    base_speed *= (dist / 0.6)
```
*لو بقى على بعد أقل من 60cm من الهدف، البيس سبيد بتتقلل تدريجياً. ده بيخلي الروبوت يقف بدقة ومش يعدي الهدف.*

---

### 8. الـ `set_speed()` — Helper
دالة مساعدة بسيطة بتضمن إن السرعة دايماً في النطاق المسموح:
```python
def set_speed(self, left, right):
    self.left_motor.setVelocity( max(min(left,  MAX_SPEED), -MAX_SPEED) )
    self.right_motor.setVelocity(max(min(right, MAX_SPEED), -MAX_SPEED) )
```
*بدل ما نكرر الـ clamp في كل دالة، عملنا helper واحد. الـ `max(min(...))` بيضمن إن القيمة مش تعلى من MAX_SPEED (+6.28) ومش تنزل تحت -MAX_SPEED (-6.28).*

---

### ملخص التدفق الكامل
لما الروبوت يشتغل، الـ loop بتكرر كده:
1. يقرأ الـ sensors كل 32ms
2. يحسب بعده عن الهدف واتجاهه
3. يقرر حالته (GOAL أو AVOID أو STOP)
4. لو GOAL: يحسب steering ويمشي للأمام مع لف تدريجي
5. لو AVOID: يحسب تأثير كل sensor ويلف بعيد عن العائق مع الاستمرار للأمام
6. لو STOP: يوقف العجلات ويخرج من الـ loop

---

## Robotics & Webots Knowledge Check (30 MCQs)

1. **What type of drive system does the e-puck robot use?**
   *Answer: Differential Drive*

2. **Which sensor is primarily used to determine the robot's global (x, y) coordinates?**
   *Answer: GPS*

3. **In Webots, what does the `timestep` parameter represent?**
   *Answer: The duration of one simulation step in milliseconds.*

4. **What is the maximum rotational speed of an e-puck wheel motor in rad/s?**
   *Answer: 6.28*

5. **Which mathematical function is used to calculate the angle between two points?**
   *Answer: atan2()*

6. **What is the purpose of normalizing the angle error in the range [-π, π]?**
   *Answer: To ensure the robot turns the shortest way to the target.*

7. **In the provided code, what triggers the `STOP` state?**
   *Answer: Distance to goal < 0.1 meters.*

8. **What behavior does a P-controller (Proportional) exhibit in steering?**
   *Answer: The turning intensity is proportional to the angle error.*

9. **Which IR sensors are located on the very front of the e-puck?**
   *Answer: ps0 and ps7*

10. **What is a "Finite State Machine" (FSM) in robotics?**
    *Answer: A model where the robot moves between discrete logical states.*

11. **Why is `math.sqrt(dx**2 + dy**2)` used in the code?**
    *Answer: To calculate the Euclidean distance to the goal.*

12. **The "Braitenberg Vehicle" logic used for avoidance is primarily:**
    *Answer: Reactive*

13. **What does the Compass sensor return in Webots?**
    *Answer: A North-pointing vector (x, y, z).*

14. **If the `angle_error` is positive in a standard coordinate system, the robot should turn:**
    *Answer: Left*

15. **What is the effect of the `AVOID_COOLDOWN` constant?**
    *Answer: It prevents the robot from jittering between states when an obstacle is barely detected.*

16. **In differential drive, if `left_speed = 5` and `right_speed = -5`, what happens?**
    *Answer: The robot rotates in place.*

17. **What is the unit of distance usually used in Webots?**
    *Answer: Meters*

18. **Which of these is NOT a state in the project's FSM?**
    *Answer: RECHARGE_BATTERY*

19. **What does "Localization" mean in robotics?**
    *Answer: Knowing the robot's own position relative to the environment.*

20. **Proximity sensors on the e-puck work based on:**
    *Answer: Infrared light reflection*

21. **In the `go_to_goal` function, why is `base_speed` multiplied by `(dist / 0.6)`?**
    *Answer: To perform a "smooth stop" by decelerating near the target.*

22. **What happens to IR sensor values as an object gets closer?**
    *Answer: The values increase.*

23. **Which file extension is used for Webots world files?**
    *Answer: .wbt*

24. **What is `kp` in the context of the navigation controller?**
    *Answer: Proportional Gain*

25. **The `atan2(y, x)` function is preferred over `atan(y/x)` because:**
    *Answer: It handles all four quadrants and prevents division by zero.*

26. **Which direction does the positive Z-axis usually point in Webots (ENU)?**
    *Answer: Up*

27. **What is "Odometry"?**
    *Answer: Using wheel encoders to estimate change in position over time.*

28. **In the code, `ps_values[0]` and `ps_values[7]` represent:**
    *Answer: Front sensors*

29. **What is the main disadvantage of purely reactive obstacle avoidance?**
    *Answer: The robot can get stuck in local minima (e.g., U-shaped obstacles).*

30. **To make the robot turn faster for the same angle error, you should:**
    *Answer: Increase `kp`.*
