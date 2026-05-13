from controller import Robot
import math


MAX_SPEED  = 6.28
GOAL_X = 0.875492
GOAL_Y = -1.52608
GOAL_THRESHOLD = 0.1

OBSTACLE_TRIGGER  = 80.0


AVOID_COOLDOWN = 25



GO_TO_GOAL = "GO_TO_GOAL"
AVOID_OBSTACLE = "AVOID_OBSTACLE"
STOP = "STOP"





class EpuckFSM:

    def __init__(self):

        self.robot     = Robot()
        self.timestep  = int(self.robot.getBasicTimeStep())
        self.state     = GO_TO_GOAL
        self.avoid_cooldown_counter = 0

        self.init_motors()
        self.init_sensors()


    def init_motors(self):

        self.left_motor  = self.robot.getDevice('left wheel motor')
        self.right_motor = self.robot.getDevice('right wheel motor')
        self.left_motor.setPosition(float('inf'))
        self.right_motor.setPosition(float('inf'))
        self.set_speed(0, 0)


    def init_sensors(self):

        self.gps = self.robot.getDevice('gps')
        self.gps.enable(self.timestep)

        self.compass = self.robot.getDevice('compass')
        self.compass.enable(self.timestep)

        self.ps = []
        for i in range(8):
            sensor = self.robot.getDevice(f'ps{i}')
            sensor.enable(self.timestep)
            self.ps.append(sensor)



    def run(self):

        print("E-puck FSM Started")
        print(f"Goal: ({GOAL_X}, {GOAL_Y})")

        while self.robot.step(self.timestep) != -1:


            pos, com, ps_values = self.read_sensors()
            if pos is None:
                continue


            dist, angle_error = self.compute_navigation(pos, com)
            front_obstacle    = self.get_obstacle(ps_values)


            self.update_state(dist, front_obstacle)


            self.execute_state(dist, angle_error, ps_values)

            if self.state == STOP:
                break



    def read_sensors(self):

        pos        = self.gps.getValues()
        com        = self.compass.getValues()
        ps_values  = [p.getValue() for p in self.ps]

        return pos, com, ps_values



    def compute_navigation(self, pos, com):

        dx = GOAL_X - pos[0]
        dy = GOAL_Y - pos[1]

        dist         = math.sqrt(dx**2 + dy**2)
        robot_angle  = math.atan2(com[0], com[1]) 
        target_angle = math.atan2(dy, dx)

        # angle difference, normalized to [-π, π]
        angle_error = target_angle - robot_angle
        while angle_error >  math.pi: angle_error -= 2 * math.pi
        while angle_error < -math.pi: angle_error += 2 * math.pi


        return dist, angle_error



    def get_obstacle(self, ps_values):
        return max(ps_values[0], ps_values[7], ps_values[1], ps_values[6], ps_values[2])



    def update_state(self, dist, front_obstacle):

        # Priority 1 — reached goal
        if dist < GOAL_THRESHOLD:
            self.state = STOP
            return

        # Priority 2 — obstacle detected → start (or reset) avoidance countdown
        if front_obstacle > OBSTACLE_TRIGGER:

            self.state = AVOID_OBSTACLE
            self.avoid_cooldown_counter = AVOID_COOLDOWN
            return

        # Priority 3 — no obstacle, but keep avoiding until cooldown expires
        # this prevents flickering between states
        if self.avoid_cooldown_counter > 0:
            self.avoid_cooldown_counter -= 1
            self.state = AVOID_OBSTACLE
            return


        self.state = GO_TO_GOAL



    def execute_state(self, dist, angle_error, ps_values):

        if self.state == STOP:

            self.set_speed(0, 0)
            print(f"GOAL REACHED (dist = {dist:.3f} m)")

        elif self.state == AVOID_OBSTACLE:

            self.avoid_obstacle(ps_values)

        elif self.state == GO_TO_GOAL:

            self.go_to_goal(dist, angle_error)




    def avoid_obstacle(self, ps_values):

        SCALE = 0.003


        right_influence = (ps_values[0] * 2.5 +
                           ps_values[1] * 1.5 +
                           ps_values[2] * 1.1) * SCALE


        left_influence  = (ps_values[7] * 2.5 +
                           ps_values[6] * 1.8 +
                           ps_values[5]) * SCALE

        base_speed = MAX_SPEED * 0.6


        left_speed  = base_speed - right_influence + left_influence
        right_speed = base_speed + right_influence - left_influence

        self.set_speed(left_speed, right_speed)




    def go_to_goal(self, dist, angle_error):

        kp      =  3.2
        steering = kp * angle_error

        base_speed = MAX_SPEED * 0.6

        # Slow down when close to goal
        if dist < 0.6:
            base_speed *= (dist / 0.6)


        left_speed  = base_speed - steering
        right_speed = base_speed + steering

        self.set_speed(left_speed, right_speed)



    def set_speed(self, left, right):

        self.left_motor.setVelocity( max(min(left,  MAX_SPEED), -MAX_SPEED) )
        self.right_motor.setVelocity(max(min(right, MAX_SPEED), -MAX_SPEED) )


if __name__ == "__main__":
    EpuckFSM().run()