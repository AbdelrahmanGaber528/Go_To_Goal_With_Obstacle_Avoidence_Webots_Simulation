# Go-To-Goal and Obstacle Avoidance Robotics Project

This repository contains a complete Webots simulation project featuring a Gctronic e-puck robot programmed to navigate a complex environment. The robot's primary objective is to reach a target destination (represented by an orange) while autonomously avoiding static obstacles (wooden boxes) using a Finite State Machine (FSM) and reactive control logic.

---

## 1. Project Overview
The mission of this project is to demonstrate fundamental mobile robotics concepts: **Localization**, **Path Following**, and **Obstacle Avoidance**. 

*   **Platform**: Gctronic e-puck robot.
*   **Environment**: A 3x3 meter arena with scattered wooden boxes.
*   **Target**: GPS Coordinates `(0.875, -1.526)`.
*   **Control Strategy**: Finite State Machine with PID-based steering and Weighted-Sensor Obstacle Avoidance.

---

## 2. Hardware Components & Robot Specifications

### The E-puck Robot
The e-puck is a small, differential-drive mobile robot. Its physical characteristics are crucial for the controller logic:
*   **Diameter**: ~7.4 cm.
*   **Wheel Base**: ~5.3 cm.
*   **Max Wheel Velocity**: 6.28 rad/s (approx. 13 cm/s).

### Sensors & Actuators
1.  **Motors**: Two independent DC motors for the left and right wheels. By varying their speeds, the robot can move forward, backward, or rotate in place.
2.  **GPS**: Returns the $(x, y, z)$ coordinates of the robot in the world. Essential for calculating the distance to the goal.
3.  **Compass**: Returns a vector indicating the robot's orientation relative to the world's North. Used to calculate the current heading.
4.  **Proximity Sensors (ps0-ps7)**: 8 Infrared (IR) sensors placed around the robot's body. They measure reflected light to detect nearby objects.
    *   `ps0` & `ps7`: Front-facing.
    *   `ps1` & `ps6`: Front-diagonal.
    *   `ps2` & `ps5`: Side-facing.
    *   `ps3` & `ps4`: Rear-facing.

---

## 3. The Mathematics of Navigation

### A. Localization and Distance
To determine how far the robot is from the goal, we use the **Euclidean Distance** formula:
$$d = \sqrt{(X_{goal} - X_{curr})^2 + (Y_{goal} - Y_{curr})^2}$$
Where $(X_{curr}, Y_{curr})$ is provided by the GPS.

### B. Heading and Bearing
1.  **Target Bearing ($\theta_{target}$)**: The angle from the robot to the goal.
    $$\theta_{target} = \operatorname{atan2}(Y_{goal} - Y_{curr}, X_{goal} - X_{curr})$$
2.  **Robot Heading ($\theta_{robot}$)**: The current direction the robot is facing, derived from the compass.
    $$\theta_{robot} = \operatorname{atan2}(Compass_x, Compass_y)$$
3.  **Angle Error ($\alpha$)**: The difference between the target bearing and current heading.
    $$\alpha = \theta_{target} - \theta_{robot}$$
    *Note: The error is normalized to the range $[-\pi, \pi]$ to ensure the robot always turns the shortest way.*

---

## 4. Control Logic: The Finite State Machine (FSM)

The robot operates in one of three states, prioritized to ensure safety and goal completion.

### State 1: GO_TO_GOAL
The default state. The robot calculates the steering command using a Proportional (P) controller:
*   **Steering Output**: $S = k_p \times \alpha$
*   **Wheel Speeds**: 
    *   $V_{left} = V_{base} - S$
    *   $V_{right} = V_{base} + S$
*   **Speed Damping**: As the robot approaches the goal ($d < 0.6m$), the $V_{base}$ is linearly reduced to prevent overshoot.

### State 2: AVOID_OBSTACLE
Triggered when any front IR sensor (`ps0, ps1, ps6, ps7`) detects a value higher than the `OBSTACLE_TRIGGER` (80.0).
*   **Logic**: Uses a weighted sum of sensor readings to adjust wheel speeds (similar to Braitenberg vehicles).
*   **Influence**: Sensors on the right (`ps0, ps1, ps2`) push the robot to turn left, and vice versa.
*   **Cooldown**: To prevent "chattering" or rapid state switching, a cooldown counter (`AVOID_COOLDOWN`) keeps the robot in the avoidance state for a short period even after the obstacle is no longer directly in front.

### State 3: STOP
Triggered when $d < \text{GOAL\_THRESHOLD}$ (0.1m). All motors are set to zero.

---

## 5. Implementation Details (Code Breakdown)

### `EpuckFSM` Class
*   `init_sensors()`: Enables GPS (at `timestep`), Compass, and all 8 Proximity Sensors.
*   `compute_navigation()`: Performs the trigonometric calculations for distance and angle error.
*   `update_state()`: The "brain" that checks distances and sensor thresholds to switch between Seek, Avoid, and Stop.
*   `avoid_obstacle()`: Applies specific weights to IR sensor values to calculate a "repulsive" steering force.
*   `go_to_goal()`: Implements the P-controller for smooth navigation toward coordinates.

---

## 6. How to Run
1.  Open **Webots R2025a**.
2.  Load the world file: `worlds/Go_To_Goal_With_Obstacle_Avoidence.wbt`.
3.  Ensure the controller `Go_To_Goal_With_Obstacle.py` is associated with the e-puck robot.
4.  Press the **Play** button.

---

## 7. Robotics & Webots Knowledge Check (30 MCQs)

1.  **What type of drive system does the e-puck robot use?**
    a) Holonomic Drive
    b) Ackermann Steering
    c) Differential Drive
    d) Mecanum Drive
    *Answer: c*

2.  **Which sensor is primarily used to determine the robot's global (x, y) coordinates?**
    a) Accelerometer
    b) GPS
    c) Lidar
    d) Gyroscope
    *Answer: b*

3.  **In Webots, what does the `timestep` parameter represent?**
    a) The total duration of the simulation.
    b) The real-world time elapsed.
    c) The duration of one simulation step in milliseconds.
    d) The speed of the robot.
    *Answer: c*

4.  **What is the maximum rotational speed of an e-puck wheel motor in rad/s?**
    a) 1.0
    b) 3.14
    c) 6.28
    d) 10.0
    *Answer: c*

5.  **Which mathematical function is used to calculate the angle between two points?**
    a) sin()
    b) cos()
    c) atan2()
    d) sqrt()
    *Answer: c*

6.  **What is the purpose of normalizing the angle error in the range $[-\pi, \pi]$?**
    a) To increase the robot's speed.
    b) To ensure the robot turns the shortest way to the target.
    c) To calibrate the compass.
    d) To avoid obstacles.
    *Answer: b*

7.  **In the provided code, what triggers the `STOP` state?**
    a) Detecting an obstacle.
    b) Battery depletion.
    c) Distance to goal < 0.1 meters.
    d) A timeout.
    *Answer: c*

8.  **What behavior does a P-controller (Proportional) exhibit in steering?**
    a) It turns at a constant speed regardless of error.
    b) The turning intensity is proportional to the angle error.
    c) It only turns when the error is zero.
    d) It predicts future errors.
    *Answer: b*

9.  **Which IR sensors are located on the very front of the e-puck?**
    a) ps3 and ps4
    b) ps2 and ps5
    c) ps0 and ps7
    d) ps1 and ps6
    *Answer: c*

10. **What is a "Finite State Machine" (FSM) in robotics?**
    a) A hardware component.
    b) A model where the robot moves between discrete logical states.
    c) A machine that never stops.
    d) A type of motor.
    *Answer: b*

11. **Why is `math.sqrt(dx**2 + dy**2)` used in the code?**
    a) To calculate speed.
    b) To calculate the Euclidean distance to the goal.
    c) To calculate the heading.
    d) To normalize sensor values.
    *Answer: b*

12. **The "Braitenberg Vehicle" logic used for avoidance is primarily:**
    a) Deliberative
    b) Reactive
    c) Stochastic
    d) Manual
    *Answer: b*

13. **What does the Compass sensor return in Webots?**
    a) A single angle in degrees.
    b) A North-pointing vector (x, y, z).
    c) The name of the nearest pole.
    d) A map of the environment.
    *Answer: b*

14. **If the `angle_error` is positive in a standard coordinate system, the robot should turn:**
    a) Right
    b) Left
    c) Backward
    d) It should stop
    *Answer: b*

15. **What is the effect of the `AVOID_COOLDOWN` constant?**
    a) It cools down the physical motors.
    b) It prevents the robot from jittering between states when an obstacle is barely detected.
    c) It slows down the simulation.
    d) It resets the GPS.
    *Answer: b*

16. **In differential drive, if `left_speed = 5` and `right_speed = -5`, what happens?**
    a) The robot moves forward fast.
    b) The robot moves backward.
    c) The robot rotates in place.
    d) The robot stops.
    *Answer: c*

17. **What is the unit of distance usually used in Webots?**
    a) Centimeters
    b) Inches
    c) Meters
    d) Pixels
    *Answer: c*

18. **Which of these is NOT a state in the project's FSM?**
    a) GO_TO_GOAL
    b) AVOID_OBSTACLE
    c) RECHARGE_BATTERY
    d) STOP
    *Answer: c*

19. **What does "Localization" mean in robotics?**
    a) Finding the goal.
    b) Knowing the robot's own position relative to the environment.
    c) Translating code into different languages.
    d) Setting the motor power.
    *Answer: b*

20. **Proximity sensors on the e-puck work based on:**
    a) Ultrasonic waves
    b) Infrared light reflection
    c) Laser LIDAR
    d) Physical bumpers
    *Answer: b*

21. **In the `go_to_goal` function, why is `base_speed` multiplied by `(dist / 0.6)`?**
    a) To speed up when near the goal.
    b) To perform a "smooth stop" by decelerating near the target.
    c) To save power.
    d) To avoid hitting the goal too hard.
    *Answer: b*

22. **What happens to IR sensor values as an object gets closer?**
    a) The values decrease toward 0.
    b) The values increase.
    c) The values stay the same.
    d) The sensor turns off.
    *Answer: b*

23. **Which file extension is used for Webots world files?**
    a) .py
    b) .wbt
    c) .exe
    d) .world
    *Answer: b*

24. **What is `kp` in the context of the navigation controller?**
    a) Kinetic Potential
    b) Key Point
    c) Proportional Gain
    d) Kilopascal
    *Answer: c*

25. **The `atan2(y, x)` function is preferred over `atan(y/x)` because:**
    a) It is faster.
    b) It handles all four quadrants and prevents division by zero.
    c) It uses degrees instead of radians.
    d) It is a Python-only feature.
    *Answer: b*

26. **Which direction does the positive Z-axis usually point in Webots (ENU)?**
    a) Forward
    b) Right
    c) Up
    d) Down
    *Answer: c*

27. **What is "Odometry"?**
    a) Measuring the robot's smell.
    b) Using wheel encoders to estimate change in position over time.
    c) A type of distance sensor.
    d) The study of robot paths.
    *Answer: b*

28. **In the code, `ps_values[0]` and `ps_values[7]` represent:**
    a) Rear sensors
    b) Side sensors
    c) Front sensors
    d) Internal sensors
    *Answer: c*

29. **What is the main disadvantage of purely reactive obstacle avoidance?**
    a) It is too slow.
    b) The robot can get stuck in local minima (e.g., U-shaped obstacles).
    c) It requires a map.
    d) It uses too much memory.
    *Answer: b*

30. **To make the robot turn faster for the same angle error, you should:**
    a) Increase `kp`.
    b) Decrease `kp`.
    c) Change the GPS.
    d) Increase the `GOAL_THRESHOLD`.
    *Answer: a*
