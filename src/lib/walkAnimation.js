const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Procedurele humanoid-pose. Alle waarden zijn lokale rotaties (radialen) of meters.
 * Los van Three.js, zodat tempo en houding testbaar en later vervangbaar blijven.
 */
export function walkCycle(phase, speed, steer = 0, idleTime = 0) {
  const pace = Math.abs(speed);
  // Ook bij draaien op de plaats moeten de voeten kleine stapjes zetten.
  const turnActivity = Math.abs(steer) * (pace < 0.25 ? 0.72 : 0);
  const activity = Math.max(clamp(pace / 0.7, 0, 1), turnActivity);
  const run = clamp((pace - 2.4) / 3, 0, 1);
  const direction = speed < -0.05 ? -1 : 1;
  const wave = Math.sin(phase), opposite = -wave;
  const stride = (0.62 + run * 0.28) * activity * direction;
  const knee = (w) => -(0.06 + Math.max(0, -w) * (0.75 + run * 0.35)) * activity;
  const elbow = (w) => -(0.12 + Math.max(0, w) * (0.22 + run * 0.28)) * activity;
  const double = 0.5 - 0.5 * Math.cos(phase * 2);
  const breathing = Math.sin(idleTime * 1.8) * 0.006 * (1 - activity);

  return {
    rootY: breathing + double * (0.022 + run * 0.035) * activity,
    hipsY: wave * 0.035 * activity,
    hipsZ: wave * 0.025 * activity,
    torsoX: -(0.025 + run * 0.13) * activity,
    torsoY: -wave * 0.025 * activity,
    torsoZ: -wave * 0.035 * activity - steer * 0.035,
    headX: run * 0.035 * activity,
    headY: wave * 0.018 * activity,
    headZ: wave * 0.02 * activity + steer * 0.02,
    leftHip: wave * stride,
    rightHip: opposite * stride,
    leftKnee: knee(wave),
    rightKnee: knee(opposite),
    leftAnkle: -(wave * stride + knee(wave)) * 0.42,
    rightAnkle: -(opposite * stride + knee(opposite)) * 0.42,
    leftShoulder: opposite * stride * (0.68 + run * 0.15),
    rightShoulder: wave * stride * (0.68 + run * 0.15),
    leftElbow: elbow(opposite),
    rightElbow: elbow(wave),
  };
}

/** Loopsnelheid van de animatiefase; afstandsgestuurd voorkomt glijdende voeten. */
export function advanceWalkPhase(phase, speed, dt, steer = 0) {
  const turnPace = Math.abs(speed) < 0.25 ? Math.abs(steer) * 1.05 : 0;
  return phase + (Math.abs(speed) + turnPace) * dt * 2.55;
}
