import { mountMyths } from './learning-lab-myths.js';
import { mountCurve } from './learning-lab-curve.js';
import { mountPlanner } from './learning-lab-planner.js';
import { mountInterleave } from './learning-lab-interleave.js';
import { mountCalibration } from './learning-lab-calibration.js';
import { mountTimer } from './learning-lab-timer.js';
import { mountFacts, mountJumpNav, mountCourse } from './learning-lab-course.js';

function boot() {
  mountFacts();
  mountJumpNav();
  mountMyths();
  mountCurve();
  mountPlanner();
  mountInterleave();
  mountCalibration();
  mountTimer();
  mountCourse();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
}
