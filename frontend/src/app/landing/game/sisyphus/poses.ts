import { FIGURE_SCALE, LEG, Limb, Pose, THICKNESS, blendPoses, skeleton } from './figure';
import { Ending, Move } from './run';
import { Point, clamp, curve, mix, smooth } from './maths';

const PUSH_STRIDE = 58;
const SLIP_TIMES = [0, 0.12, 0.27, 0.44, 0.65];
const TRIP_TIMES = [0, 0.09, 0.23, 0.36, 0.54, 0.74];
const HEEL_LIFT = 13;

const PUSH_CYCLE: readonly Limb[] = [
  [48, -24],
  [26, -30],
  [0, -38],
  [-24, -46],
  [-42, -54],
  [-14, -86],
  [36, -66],
];

const LANDING: Pose = {
  torso: 44,
  head: 4,
  arms: [
    [30, 110],
    [-60, 10],
  ],
  legs: [
    [68, -34],
    [22, -84],
  ],
  rise: 0,
};

const TUCK: Pose = {
  torso: 46,
  head: 26,
  arms: [
    [48, 92],
    [40, 86],
  ],
  legs: [
    [122, -14],
    [112, -24],
  ],
  rise: 100,
};

const SLIDE: Pose = {
  torso: -52,
  head: 26,
  arms: [
    [64, 104],
    [-46, -22],
  ],
  legs: [
    [84, 88],
    [104, -34],
  ],
  rise: 0,
};

const SLAMMED: Pose = {
  torso: 12,
  head: 14,
  arms: [
    [124, 150],
    [70, 128],
  ],
  legs: [
    [30, -20],
    [-24, -60],
  ],
  rise: 0,
};

const RECOILING: Pose = {
  torso: -26,
  head: -16,
  arms: [
    [104, 138],
    [74, 112],
  ],
  legs: [
    [62, 6],
    [-10, -34],
  ],
  rise: 0,
};

const TOPPLING: Pose = {
  torso: -58,
  head: 22,
  arms: [
    [116, 146],
    [78, 112],
  ],
  legs: [
    [88, 62],
    [48, 4],
  ],
  rise: 6,
};

const SUPINE: Pose = {
  torso: -88,
  head: 14,
  arms: [
    [-92, -89],
    [128, 58],
  ],
  legs: [
    [89, 90],
    [114, 62],
  ],
  rise: 0,
};

const PITCHING: Pose = {
  torso: 50,
  head: -22,
  arms: [
    [104, 116],
    [72, 88],
  ],
  legs: [
    [34, -30],
    [-38, -78],
  ],
  rise: 0,
};

const PRONE: Pose = {
  torso: 87,
  head: -14,
  arms: [
    [91, 89],
    [-122, -56],
  ],
  legs: [
    [-90, -90],
    [-116, -62],
  ],
  rise: 0,
};

const FLOATING: Pose = {
  torso: 86,
  head: 6,
  arms: [
    [74, 54],
    [94, 74],
  ],
  legs: [
    [-88, -80],
    [-94, -84],
  ],
  rise: 0,
};

const CARRIED: Pose = {
  torso: 0,
  head: 8,
  arms: [
    [128, 146],
    [-128, -146],
  ],
  legs: [
    [14, -14],
    [-8, -32],
  ],
  rise: 0,
};

function cycle(frames: readonly Limb[], phase: number): Limb {
  const at = (((phase % 1) + 1) % 1) * frames.length;
  const i = Math.floor(at);
  const t = at - i;
  const [a, b, c, d] = [-1, 0, 1, 2].map((n) => frames[(i + n + frames.length) % frames.length]);
  return [curve(a[0], b[0], c[0], d[0], t), curve(a[1], b[1], c[1], d[1], t)];
}

interface Gait {
  front: number;
  back: number;
  hip: number;
  bounce: number;
  lifts: readonly number[];
  duty?: number;
  path?: readonly number[];
}

function runShare(speed: number): number {
  return clamp((speed - 150) / 550);
}

export function strideFor(move: Move, speed: number): number {
  const shortened = move === 'wade' ? 0.86 : move === 'trip' ? 0.9 : 1;
  return (110 + speed * 0.3) * shortened;
}

function along(points: readonly number[], t: number): number {
  const at = Math.min(0.9999, Math.max(0, t)) * (points.length - 1);
  const i = Math.floor(at);
  const point = (n: number): number => points[Math.min(points.length - 1, Math.max(0, n))];
  return curve(point(i - 1), point(i), point(i + 1), point(i + 2), at - i);
}

function legTo(x: number, down: number): Limb {
  const reach = Math.min(LEG * 2 - 1, Math.hypot(x, down));
  const aim = (Math.atan2(x, down) * 180) / Math.PI;
  const bend = (Math.acos(reach / (LEG * 2)) * 180) / Math.PI;
  return [aim + bend, aim - bend];
}

function footAt(phase: number, duty: number, { front, back, lifts, path }: Gait): Point {
  const at = ((phase % 1) + 1) % 1;
  if (at < duty) {
    const planted = at / duty;
    return { x: mix(front, -back, planted), y: HEEL_LIFT * smooth((planted - 0.5) / 0.5) };
  }
  const swing = (at - duty) / (1 - duty);
  const kicked = [-back, -back * 1.12, -back * 0.55, front * 0.7, front * 1.2, front];
  return { x: along(path ?? kicked, swing), y: along([HEEL_LIFT, ...lifts, 0], swing) };
}

function stepping(
  phase: number,
  stride: number,
  gait: Gait,
  body: Omit<Pose, 'legs' | 'rise'>,
): Pose {
  const duty = gait.duty ?? ((gait.front + gait.back) * FIGURE_SCALE) / stride;
  const hip = gait.hip - gait.bounce * Math.cos((phase - duty / 2) * Math.PI * 4);
  const [left, right] = [phase, phase + 0.5].map((at) => {
    const foot = footAt(at, duty, gait);
    return legTo(foot.x, hip - foot.y);
  });
  const pose: Pose = { ...body, legs: [left, right], rise: 0 };
  return { ...pose, rise: hip - skeleton(pose).lowest };
}

function keyed(times: readonly number[], values: readonly number[], t: number): number {
  const last = times.length - 1;
  if (t <= times[0]) return values[0];
  if (t >= times[last]) return values[last];
  const i = times.findIndex((time) => time > t) - 1;
  const tangent = (n: number): number =>
    n === 0 || n === last ? 0 : (values[n + 1] - values[n - 1]) / (times[n + 1] - times[n - 1]);
  const span = times[i + 1] - times[i];
  const s = (t - times[i]) / span;
  const s2 = s * s;
  const s3 = s2 * s;
  return (
    values[i] * (2 * s3 - 3 * s2 + 1) +
    tangent(i) * span * (s3 - 2 * s2 + s) +
    values[i + 1] * (3 * s2 - 2 * s3) +
    tangent(i + 1) * span * (s3 - s2)
  );
}

function runPose(phase: number, speed: number, sinceLanding: number): Pose {
  const share = runShare(speed);
  const kick = mix(48, 78, share);
  const arm = (at: number): Limb => {
    const forward = (1 + Math.cos(at * Math.PI * 2)) / 2;
    const upper = mix(-mix(48, 72, share), mix(26, 42, share), forward);
    return [upper, upper + mix(66, 104, forward)];
  };
  const torso = mix(13, 23, share) + Math.sin(phase * Math.PI * 4) * 1.5;
  const pose = stepping(
    phase,
    strideFor('run', speed),
    {
      front: 50,
      back: 70,
      hip: 105,
      bounce: mix(4, 7, share),
      lifts: [kick * 0.55, kick, kick * 0.5, kick * 0.22],
    },
    {
      torso,
      head: -torso * 0.3,
      arms: [arm(phase + 0.5), arm(phase)],
      twist: Math.cos(phase * Math.PI * 2) * 5,
    },
  );
  return sinceLanding < 0.16 ? blendPoses(LANDING, pose, smooth(sinceLanding / 0.16)) : pose;
}

export function handSlide(time: number): number {
  return 24 * smooth((time - 0.4) / 0.35) + 5 * Math.sin(smooth((time - 0.12) / 0.2) * Math.PI);
}

function pushPose(distance: number, time: number): Pose {
  const phase = -distance / PUSH_STRIDE;
  const strain = smooth(time / 0.4);
  const shake = Math.sin(time * 48) * 1.6 * strain;
  const losing = smooth((time - 0.4) / 0.35);
  return {
    torso: 48 + strain * 5 + losing * 9 + shake,
    head: 6 + strain * 12 - shake,
    arms: [
      [80, 96],
      [92, 104],
    ],
    legs: [cycle(PUSH_CYCLE, phase), cycle(PUSH_CYCLE, phase + 0.5)],
    rise: 0,
  };
}

function slipPose(time: number): Pose {
  const key = (...values: number[]): number => keyed(SLIP_TIMES, values, time);
  return {
    torso: key(62, 74, 82, 50, 12),
    head: key(10, 0, -24, -18, -6),
    arms: [
      [key(62, 84, 44, 26, -24), key(80, 100, 14, 12, 30)],
      [key(74, 112, 66, 8, -44), key(92, 126, 30, 16, 12)],
    ],
    legs: [
      [key(46, 62, 76, 52, 26), key(-24, -16, -30, -24, -18)],
      [key(-30, -22, -14, -16, -18), key(-54, -76, -86, -58, -36)],
    ],
    rise: 0,
  };
}

function jumpPose(time: number): Pose {
  const falling = smooth((time - 0.26) / 0.3);
  return {
    torso: mix(20, 12, falling),
    head: -4,
    arms: [
      [mix(116, 74, falling), mix(152, 112, falling)],
      [mix(-96, -112, falling), mix(-60, -132, falling)],
    ],
    legs: [
      [mix(78, 44, falling), mix(-16, 14, falling)],
      [mix(-34, 6, falling), mix(-88, -34, falling)],
    ],
    rise: 0,
  };
}

function tripPose(phase: number, speed: number, time: number): Pose {
  const key = (...values: number[]): number => keyed(TRIP_TIMES, values, time);
  const stumbling = stepping(
    phase,
    strideFor('trip', speed),
    {
      front: 56,
      back: 70,
      hip: key(105, 98, 75, 72, 90, 104),
      bounce: 2,
      lifts: [22, 38, 30, 14],
    },
    {
      torso: key(28, 56, 82, 78, 46, 20),
      head: key(-6, -18, -40, -36, -14, -6),
      arms: [
        [key(40, 96, 42, 14, 6, 30), key(100, 124, 16, 0, 54, 108)],
        [key(-60, 64, 66, -24, -58, -50), key(10, 92, 44, -14, -4, 24)],
      ],
    },
  );
  return blendPoses(stumbling, runPose(phase, speed, 1), smooth((time - 0.56) / 0.2));
}

function wadePose(phase: number, speed: number, time: number, progress: number): Pose {
  const swing = Math.cos(phase * Math.PI * 2);
  const drive = Math.cos((phase - 0.12) * Math.PI * 4);
  const plunge = Math.sin(smooth(time / 0.3) * Math.PI);
  const arm = (forward: number): Limb => {
    const upper = mix(-58, 62, forward);
    return [upper, upper + mix(34, 62, forward)];
  };
  const wading = stepping(
    phase,
    strideFor('wade', speed),
    {
      front: 58,
      back: 62,
      hip: 101 - plunge * 15,
      bounce: 5,
      lifts: [34, 68, 72, 44],
      duty: 0.44,
      path: [-62, -52, -8, 42, 62, 58],
    },
    {
      torso: 17 + drive * 6 + plunge * 12,
      head: -6 - plunge * 10,
      arms: [arm((1 - swing) / 2), arm((1 + swing) / 2)],
      twist: swing * 9,
    },
  );
  return blendPoses(wading, runPose(phase, speed, 1), smooth((progress - 0.9) / 0.1));
}

function bittenPose(phase: number, speed: number, time: number): Pose {
  const running = runPose(phase, speed, 1);
  const beat = (time / 0.24) % 1;
  const high = Math.sin(beat * Math.PI);
  const bent = 1 - Math.min(1, high * 2.2);
  const hopping: Pose = {
    torso: 14 + high * 8,
    head: -20 + Math.sin(time * 30) * 9,
    arms: [
      [44, 88],
      [36, 78],
    ],
    legs: [
      [98 + high * 8, -24],
      [mix(4, 28, bent), mix(-10, -38, bent)],
    ],
    rise: high * 44,
  };
  const yelp: Pose = {
    ...hopping,
    torso: -16,
    head: -20,
    arms: [
      [140, 168],
      [-128, -164],
    ],
    legs: [
      [84, -4],
      [-14, -40],
    ],
    rise: high * 62,
  };
  const grabbing = blendPoses(yelp, hopping, smooth((time - 0.14) / 0.1));
  return blendPoses(grabbing, running, smooth((time - 0.5) / 0.18));
}

function sequence(keys: readonly (readonly [number, Pose])[], t: number): Pose {
  const next = keys.findIndex(([at]) => at > t);
  if (next === 0) return keys[0][1];
  if (next < 0) return keys[keys.length - 1][1];
  const [[from, before], [to, after]] = [keys[next - 1], keys[next]];
  return blendPoses(before, after, smooth((t - from) / (to - from)));
}

function floating(pose: Pose): Pose {
  return { ...pose, rise: -skeleton(pose).lowest - THICKNESS / 2 };
}

function fallenPose({ ending, sinceCrash, knocked, sincePassed }: Fall): Pose {
  switch (ending) {
    case 'crushed':
      return blendPoses(PITCHING, PRONE, smooth(knocked));
    case 'drowned': {
      const afloat = blendPoses(PRONE, FLOATING, smooth(sincePassed / 0.8));
      const sway = Math.sin(sincePassed * 2.1) * 5;
      const [near, far] = afloat.arms;
      const drifting = floating({
        ...afloat,
        arms: [[near[0], near[1] + sway], far],
      });
      return blendPoses(PITCHING, drifting, smooth(knocked));
    }
    case 'felled': {
      const time = Math.max(sinceCrash, knocked * 0.4);
      const pose = sequence(
        [
          [0, SLAMMED],
          [0.05, SLAMMED],
          [0.14, RECOILING],
          [0.27, TOPPLING],
          [0.4, SUPINE],
        ],
        time,
      );
      const bounce = Math.sin(clamp((time - 0.4) / 0.14) * Math.PI) * 12;
      return { ...pose, rise: pose.rise + bounce };
    }
    case 'taken': {
      const swing = Math.sin(sinceCrash * 5.2) * 13 * Math.exp(-sinceCrash * 0.3);
      const [left, right] = CARRIED.legs;
      return {
        ...CARRIED,
        torso: swing * 0.35,
        legs: [
          [left[0] - swing, left[1] - swing * 1.5],
          [right[0] - swing * 0.8, right[1] - swing * 1.3],
        ],
      };
    }
  }
}

export function soulPose(time: number): Pose {
  const wave = Math.sin(time * 3.2);
  return {
    torso: -4 + wave * 2,
    head: 2 - wave * 4,
    arms: [
      [52 + wave * 12, 78 + wave * 20],
      [-52 - wave * 12, -78 - wave * 20],
    ],
    legs: [
      [10 + wave * 5, -14 + wave * 9],
      [-6 - wave * 4, -28 - wave * 8],
    ],
    rise: 0,
  };
}

export interface Fall {
  ending: Ending;
  sinceCrash: number;
  knocked: number;
  sincePassed: number;
}

export interface Motion {
  distance: number;
  phase: number;
  speed: number;
  time: number;
  sinceLanding: number;
  progress: number;
  fall: Fall | null;
}

export function poseFor(move: Move, motion: Motion): Pose {
  const { distance, phase, speed, time, sinceLanding, progress, fall } = motion;
  switch (move) {
    case 'push':
      return pushPose(distance, time);
    case 'slip':
      return slipPose(time);
    case 'run':
      return runPose(phase, speed, sinceLanding);
    case 'jump':
      return jumpPose(time);
    case 'flip':
      return time < 0.5 ? TUCK : jumpPose(0.5);
    case 'slide':
      return SLIDE;
    case 'trip':
      return tripPose(phase, speed, time);
    case 'wade':
      return wadePose(phase, speed, time, progress);
    case 'bitten':
      return bittenPose(phase, speed, time);
    case 'fallen':
      return fall ? fallenPose(fall) : PITCHING;
  }
}
