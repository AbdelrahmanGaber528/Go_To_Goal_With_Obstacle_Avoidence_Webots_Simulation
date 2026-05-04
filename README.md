# Learning Guide: E-puck Go-To-Goal & Obstacle Avoidance

This guide explains the architecture, logic, and mathematics behind the **Finite State Machine (FSM)** controller designed for the Gctronic e-puck robot in Webots.

---

## 1. Project Overview
The goal of this project is to guide a mobile robot to a specific target coordinate (`(0.875492, -1.52608)`) while ensuring it never collides with obstacles (wooden boxes and walls).

### Key Technologies:
*   **Simulator**: Webots R2025a
*   **Robot**: e-puck (Differential Drive)
*   **Coordinate System**: ENU (East-North-Up)
*   **Language**: Python 3

---

## 2. Robot Configuration
The robot is equipped with three primary types of hardware:

| Hardware | Function |
| :--- | :--- |
| **GPS** | Provides current $(X, Y)$ coordinates for localization. |
| **Compass** | Provides a vector pointing to North to calculate heading. |
| **Distance Sensors** | 8 Infrared sensors (`ps0` to `ps7`) that detect proximity. |
| **Motors** | Two independent motors (Left/Right) for differential steering. |

---

## 3. Finite State Machine (FSM) Architecture
The controller operates in a loop, switching between three states based on sensor input.

### State Transitions:
1.  **Seek Goal**: Default state. Active when the path is clear.
2.  **Avoid Obstacle**: Triggered when the **Front Region** exceeds a value of **140.0**.
3.  **Stop**: Triggered when the robot's distance to the goal is less than **12cm**.

---

## 4. The Mathematics of Navigation

### Localization
Using the GPS data $(X_{curr}, Y_{curr})$ and the Target $(X_{goal}, Y_{goal})$, we calculate the distance:
$$Distance = \sqrt{(X_{goal} - X_{curr})^2 + (Y_{goal} - Y_{curr})^2}$$

### Heading & Steering
1.  **Target Angle**: The world angle to the goal using `math.atan2(dy, dx)`.
2.  **Robot Angle**: Derived from the Compass using `math.atan2(com[0], com[1])`.
3.  **Angle Error**: The difference between where we are pointing and where we want to go.

---

## 5. Obstacle Avoidance Strategy

### Region Analysis
The controller groups the 8 IR sensors into three logic regions:
*   **Front**: `max(ps0, ps1, ps6, ps7)` - Triggers the state change.
*   **Left Region**: `ps6 * 1.0 + ps5 * 0.5` - Determines if an obstacle is on the left.
*   **Right Region**: `ps1 * 1.0 + ps2 * 0.5` - Determines if an obstacle is on the right.

### The "Sharp Pivot" Maneuver
When an obstacle is detected, the robot performs a **high-intensity pivot**. 
*   **Obstacle on Left**: Set `left_motor` to `0.75 * MAX_SPEED` and `right_motor` to `-0.5 * MAX_SPEED`.
*   **Obstacle on Right**: Set `left_motor` to `-0.5 * MAX_SPEED` and `right_motor` to `0.75 * MAX_SPEED`.

This negative wheel speed creates a "snap" rotation that clears the corner of the box immediately, preventing the robot from scraping or "flopping" into the obstacle.

---

## 6. Stability Features
*   **Speed Damping**: The robot's base speed decreases as it approaches the goal ($Speed \propto Distance$).
*   **Alignment Scaling**: The robot slows down if it is not facing the goal (`base_speed *= cos(error)`), prioritizing rotation over forward motion.
*   **Lockout**: Obstacle avoidance is disabled when very close to the goal (within 18cm) to prevent the robot from "avoiding" its own target.

---

## 7. How to Tune
To change the robot's behavior, modify the constants at the top of `Go_To_Goal_With_Obstacle.py`:
*   `MAX_SPEED`: Change the overall speed (Max 6.28).
*   `OBSTACLE_SENSITIVITY`: Increase to get closer to boxes, decrease to avoid from further away.
*   `GOAL_THRESHOLD`: Adjust how close the robot gets before stopping.
