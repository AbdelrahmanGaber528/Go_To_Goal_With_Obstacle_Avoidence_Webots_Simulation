from controller import Robot
import math



MAX_SPEED = 6.28

GOAL_X = 0.875492
GOAL_Y = -1.52608
GOAL_THRESHOLD = 0.1

OBSTACLE_SENSITIVITY = 95.0



STATE_GO_TO_GOAL = "GO_TO_GOAL"
STATE_AVOID_OBSTACLE = "AVOID_OBSTACLE"
STATE_STOP = "STOP"




class EpuckFSM:

    def __init__(self):

        self.robot = Robot()
        self.timestep = int(self.robot.getBasicTimeStep())

        self.init_motors()
        self.init_sensors()

        self.state = STATE_GO_TO_GOAL




    def init_motors(self):

        self.left_motor = self.robot.getDevice('left wheel motor')
        self.right_motor = self.robot.getDevice('right wheel motor')

        self.left_motor.setPosition(float('inf'))
        self.right_motor.setPosition(float('inf'))

        self.stop()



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

        print("--- E-puck Started ---")
        print(f"Target: ({GOAL_X}, {GOAL_Y})")

        while self.robot.step(self.timestep) != -1:

            pos, com, ps_values = self.read_sensors()

            dist, angle_error = self.compute(pos, com)
            max_ps_front = self.get_front_obstacle(ps_values)

            self.update_state(dist, max_ps_front)
            self.execute_state(dist, angle_error, ps_values)

            if self.state == STATE_STOP:
                break




    def read_sensors(self):

        pos = self.gps.getValues()
        com = self.compass.getValues()
        ps_values = [p.getValue() for p in self.ps]

        if math.isnan(pos[0]) or math.isnan(com[0]):
            return None, None, None

        return pos, com, ps_values



    def compute(self, pos, com):

        dx = GOAL_X - pos[0]
        dy = GOAL_Y - pos[1]

        dist = math.sqrt(dx**2 + dy**2)

        robot_heading = math.atan2(com[0], com[1])
        target_angle = math.atan2(dy, dx)

        angle_error = target_angle - robot_heading


        while angle_error > math.pi:
            angle_error -= 2 * math.pi
        while angle_error < -math.pi:
            angle_error += 2 * math.pi

        return dist, angle_error




    def get_front_obstacle(self, ps_values):
        return max(ps_values[0], ps_values[7], ps_values[1], ps_values[6])




    def update_state(self, dist, max_ps_front):

        if dist < GOAL_THRESHOLD:
            self.state = STATE_STOP

        elif max_ps_front > OBSTACLE_SENSITIVITY and dist > 0.25:
            self.state = STATE_AVOID_OBSTACLE

        else:
            self.state = STATE_GO_TO_GOAL



    def execute_state(self, dist, angle_error, ps_values):

        if self.state == STATE_STOP:
            self.stop()
            print(f"GOAL REACHED: Stopping at dist {dist:.3f}m")

        elif self.state == STATE_AVOID_OBSTACLE:
            self.avoid_obstacle(ps_values)

        elif self.state == STATE_GO_TO_GOAL:
            self.go_to_goal(dist, angle_error)



    def stop(self):

        self.left_motor.setVelocity(0.0)
        self.right_motor.setVelocity(0.0)




    def avoid_obstacle(self, ps_values):

        right_side = ps_values[0] * 1.6 + ps_values[1] * 1 + ps_values[2] * 0.5
        left_side  = ps_values[7] * 1.6 + ps_values[6] * 1 + ps_values[5] * 0.5

        if left_side > right_side:
            ls, rs = 0.8 * MAX_SPEED, -0.8 * MAX_SPEED
        else:
            ls, rs = -0.8 * MAX_SPEED, 0.8 * MAX_SPEED

        self.left_motor.setVelocity(ls)
        self.right_motor.setVelocity(rs)




    def go_to_goal(self, dist, angle_error):

        kp = 2.3
        steering = kp * angle_error

        base_speed = MAX_SPEED * 0.7

        if dist < 0.6:
            base_speed *= (dist / 0.6)

        base_speed *= max(0, math.cos(angle_error))

        if dist > 0.15:
            base_speed = max(base_speed, 0.1 * MAX_SPEED)

        ls = base_speed - steering
        rs = base_speed + steering

        ls = max(min(ls, MAX_SPEED), -MAX_SPEED)
        rs = max(min(rs, MAX_SPEED), -MAX_SPEED)

        self.left_motor.setVelocity(ls)
        self.right_motor.setVelocity(rs)







if __name__ == "__main__":
    EpuckFSM().run()