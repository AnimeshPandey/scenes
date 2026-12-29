/**
 * Scenes 3D Motion & Biological Kinematics Engine (motion-rig.js)
 *
 * Plain classic-script UMD/IIFE module (works under file:// Wallpaper Engine,
 * browser <script src>, and Node.js CommonJS tests with zero build step).
 *
 * Implements research-backed top-down wildlife locomotion & secondary motion:
 *   1. KoiSpineSolver       - Arc-length follow-the-leader spine + subcarangiform traveling wave + burst-and-glide + pectoral/caudal fin kinematics
 *   2. BirdMotionRig        - Intermittent flap-bounding, turn banking, landing flare, altitude-coupled shadow parallax, saccadic head turns, parabolic hops, hover blur
 *   3. CompanionRig         - Asymmetric breathing, 6-segment spring-lagged tail chain, directional ear twitch, paw-dip strike & stalk crouch
 *   4. CritterMotionRig     - Dragonfly dart/hover, butterfly clap-and-fling, frog burst-kick, turtle diagonal paddle, jellyfish jet-contraction + Verlet tentacle chain
 *   5. BotanicalWindField   - Coherent 2D traveling gust field + damped harmonic spring floating lily pads
 *   6. WaterCausticStepper  - Dual-layer counter-scrolling caustic UV transform + clock-coupled intensity
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SCENES_MOTION = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TWO_PI = Math.PI * 2;
  var MAX_DT = 0.05; // Clamp after tab-hidden or Wallpaper Engine pause

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= TWO_PI;
    while (a < -Math.PI) a += TWO_PI;
    return a;
  }

  function safeDt(dt, reducedMotion) {
    if (reducedMotion) return 0;
    if (!isFinite(dt) || dt <= 0) return 0;
    return dt > MAX_DT ? MAX_DT : dt;
  }

  /**
   * 1. FISH / KOI / TROUT / REEF LOCOMOTION
   * Subcarangiform traveling wave layered onto a distance-constrained follow-the-leader
   * spine chain, with burst-and-glide thrust modulation and pectoral/caudal fin flare.
   */
  function KoiSpineSolver(opts) {
    opts = opts || {};
    this.segments = opts.segments || 14;
    this.length = opts.length || 92;
    this.segLen = this.length / (this.segments - 1);
    this.x = opts.x || 0;
    this.y = opts.y || 0;
    this.heading = opts.heading || 0;
    this.baseSpeed = opts.baseSpeed || 46;
    this.speed = this.baseSpeed;
    this.turnRate = 0;
    this.phase = opts.phase || 0;
    this.burstClock = opts.burstOffset || 0;
    this.burstPeriod = opts.burstPeriod || 3.4;
    this.startle = 0; // 0..1 impulse from tap / predator / feeding
    this.depth = opts.depth || 0.35; // 0 = near surface, 1 = deep floor
    this.palette = opts.palette || 'pearl';

    // Follow-the-leader centerline spine + rendered wave-displaced spine
    this.chain = [];
    this.pose = [];
    for (var i = 0; i < this.segments; i++) {
      var px = this.x - Math.cos(this.heading) * (i * this.segLen);
      var py = this.y - Math.sin(this.heading) * (i * this.segLen);
      this.chain.push({ x: px, y: py });
      this.pose.push({ x: px, y: py, nx: -Math.sin(this.heading), ny: Math.cos(this.heading), width: 1 });
    }
    this.pectoralAngleL = 0.5;
    this.pectoralAngleR = 0.5;
    this.caudalAngle = 0;
  }

  // Subcarangiform lateral amplitude envelope: stiff skull -> exponential tail whip
  KoiSpineSolver.envelope = function (s) {
    return 0.04 + 0.14 * s + 0.82 * s * s;
  };

  // Biological koi dorsal half-width profile along normalized spine s in [0..1]
  KoiSpineSolver.widthProfile = function (s) {
    if (s < 0.22) return Math.sin((s / 0.22) * (Math.PI * 0.5));
    var t = (s - 0.22) / 0.78;
    return Math.max(0.08, Math.pow(1 - t, 1.35));
  };

  KoiSpineSolver.prototype.impulseStartle = function (strength) {
    this.startle = clamp(this.startle + (strength || 0.85), 0, 1);
  };

  KoiSpineSolver.prototype.step = function (dt, steerAngle, reducedMotion) {
    dt = safeDt(dt, reducedMotion);
    if (dt === 0) return this.pose;

    this.startle = Math.max(0, this.startle - dt * 0.9);
    this.burstClock = (this.burstClock + dt) % this.burstPeriod;

    // Burst-and-glide duty cycle: active tail beats for first 52%, serene glide for remaining 48%
    var duty = this.burstClock / this.burstPeriod;
    var burstActive = duty < 0.52 ? Math.sin((duty / 0.52) * Math.PI) : 0;
    var thrust = clamp(0.45 + 0.65 * burstActive + 1.35 * this.startle, 0.35, 2.2);

    var targetSpeed = this.baseSpeed * thrust;
    this.speed = lerp(this.speed, targetSpeed, clamp(dt * 3.8, 0, 1));

    var desiredTurn = clamp(steerAngle || 0, -2.4, 2.4);
    this.turnRate = lerp(this.turnRate, desiredTurn, clamp(dt * 5.0, 0, 1));
    this.heading = wrapAngle(this.heading + this.turnRate * dt);

    // Advance head
    this.x += Math.cos(this.heading) * this.speed * dt;
    this.y += Math.sin(this.heading) * this.speed * dt;

    // Follow-the-leader arc-length constraint along chain
    this.chain[0].x = this.x;
    this.chain[0].y = this.y;
    for (var i = 1; i < this.segments; i++) {
      var prev = this.chain[i - 1];
      var cur = this.chain[i];
      var dx = cur.x - prev.x;
      var dy = cur.y - prev.y;
      var d = Math.hypot(dx, dy) || 1e-6;
      cur.x = prev.x + (dx / d) * this.segLen;
      cur.y = prev.y + (dy / d) * this.segLen;
    }

    // Traveling wave phase frequency scales smoothly with thrust
    var freq = 4.6 + 5.8 * clamp(thrust - 0.35, 0, 1.8);
    this.phase = (this.phase + dt * freq) % (TWO_PI * 16);
    var waveAmp = this.length * (0.085 + 0.05 * burstActive + 0.07 * this.startle);
    var waveNumber = 5.2;

    for (var j = 0; j < this.segments; j++) {
      var s = j / (this.segments - 1);
      var p0 = this.chain[j > 0 ? j - 1 : 0];
      var p1 = this.chain[j < this.segments - 1 ? j + 1 : this.segments - 1];
      var tx = p0.x - p1.x;
      var ty = p0.y - p1.y;
      var tl = Math.hypot(tx, ty) || 1;
      tx /= tl;
      ty /= tl;
      var nx = -ty;
      var ny = tx;

      var lateral = waveAmp * KoiSpineSolver.envelope(s) * Math.sin(this.phase - waveNumber * s);
      this.pose[j].x = this.chain[j].x + nx * lateral;
      this.pose[j].y = this.chain[j].y + ny * lateral;
      this.pose[j].nx = nx;
      this.pose[j].ny = ny;
      this.pose[j].width = KoiSpineSolver.widthProfile(s);
    }

    // Pectoral fins sweep tucked during bursts, flare outward to stabilize glides & turns
    var glideFlare = (1 - burstActive) * 0.42;
    this.pectoralAngleL = lerp(this.pectoralAngleL, 0.32 + glideFlare + clamp(this.turnRate * 0.25, -0.25, 0.35), clamp(dt * 6, 0, 1));
    this.pectoralAngleR = lerp(this.pectoralAngleR, 0.32 + glideFlare - clamp(this.turnRate * 0.25, -0.35, 0.25), clamp(dt * 6, 0, 1));
    // Caudal fin lags tail peduncle by ~0.55 rad for soft water-drag whip
    this.caudalAngle = 0.48 * Math.sin(this.phase - waveNumber - 0.55);

    return this.pose;
  };

  /**
   * 2. BIRD FLIGHT, LANDING FLARE, SACCADIC HEAD TURNS & GROUND SHADOW PARALLAX
   */
  function BirdMotionRig(opts) {
    opts = opts || {};
    this.species = opts.species || 'bulbul';
    this.mode = opts.mode || 'perched'; // 'perched' | 'flying' | 'hopping' | 'hovering' | 'bathing'
    this.x = opts.x || 0;
    this.y = opts.y || 0;
    this.altitude = opts.altitude || 0; // 0 = perched on stone/rim, 1 = cruise height
    this.heading = opts.heading || 0;
    this.speed = opts.speed || 0;
    this.bankRoll = 0;

    // Wing & tail articulation
    this.wingSpread = 0; // 0 = folded, 1 = fully extended
    this.wingFlap = 0;   // -1 = upstroke, +1 = power downstroke
    this.wingBlur = 0;   // 0..1 hover/takeoff motion blur blend
    this.tailFan = 0.15; // 0 = narrow closed, 1 = wide braking/display fan
    this.tailFlick = 0;  // vertical/rotational flick (magpie-robin / wagtail)

    // Saccadic perched head state (rapid snap + crisp still fixations)
    this.headYaw = 0;
    this.headTarget = 0;
    this.headVel = 0;
    this.saccadeTimer = opts.saccadeSeed || 0.8;

    // Flight flap-bounding & hop timers
    this.flapPhase = opts.phase || 0;
    this.boundClock = 0;
    this.hopT = 1;
    this.hopFrom = { x: this.x, y: this.y };
    this.hopTo = { x: this.x, y: this.y };
    this.hopHeight = 0.18;
    this.bathClock = 0;

    this.shadow = { x: this.x, y: this.y, scale: 1, opacity: 0.34 };
  }

  BirdMotionRig.prototype.startHop = function (tx, ty, height) {
    this.mode = 'hopping';
    this.hopT = 0;
    this.hopFrom = { x: this.x, y: this.y };
    this.hopTo = { x: tx, y: ty };
    this.hopHeight = height || 0.22;
    this.heading = Math.atan2(ty - this.y, tx - this.x);
  };

  BirdMotionRig.prototype.step = function (dt, env, reducedMotion) {
    dt = safeDt(dt, reducedMotion);
    env = env || {};
    var sunX = env.sunX !== undefined ? env.sunX : 0.62;
    var sunY = env.sunY !== undefined ? env.sunY : 0.78;
    var rnd = env.rnd || Math.random;

    if (dt > 0) {
      if (this.mode === 'flying') {
        var turn = clamp(env.steer || 0, -2.5, 2.5);
        this.heading = wrapAngle(this.heading + turn * dt);
        this.speed = lerp(this.speed, env.cruiseSpeed || 135, clamp(dt * 4, 0, 1));
        this.x += Math.cos(this.heading) * this.speed * dt;
        this.y += Math.sin(this.heading) * this.speed * dt;

        // Flap-bounding: 0.58s burst of rapid asymmetric strokes, then 0.42s tucked glide
        this.boundClock = (this.boundClock + dt) % 1.0;
        var flaring = !!env.landing;
        var flapping = flaring || this.boundClock < 0.58;
        if (flapping) {
          this.flapPhase = (this.flapPhase + dt * (flaring ? 11.5 : 8.5)) % 1.0;
          // Asymmetric wingbeat: 58% strong power downstroke, 42% quick tucked recovery
          var u = this.flapPhase;
          var stroke = u < 0.58
            ? Math.sin((u / 0.58) * Math.PI)
            : -0.65 * Math.sin(((u - 0.58) / 0.42) * Math.PI);
          this.wingFlap = stroke;
          this.wingSpread = lerp(this.wingSpread, u < 0.58 ? 1.0 : 0.72, clamp(dt * 18, 0, 1));
          this.wingBlur = lerp(this.wingBlur, flaring ? 0.55 : 0.25, clamp(dt * 10, 0, 1));
        } else {
          this.wingFlap = lerp(this.wingFlap, 0.08, clamp(dt * 10, 0, 1));
          this.wingSpread = lerp(this.wingSpread, 0.88, clamp(dt * 8, 0, 1));
          this.wingBlur = lerp(this.wingBlur, 0, clamp(dt * 12, 0, 1));
        }
        this.tailFan = lerp(this.tailFan, flaring ? 0.95 : 0.45, clamp(dt * 8, 0, 1));
        this.bankRoll = lerp(this.bankRoll, clamp(-turn * 0.26, -0.52, 0.52), clamp(dt * 6, 0, 1));
        this.altitude = lerp(this.altitude, flaring ? 0.05 : (env.targetAltitude || 0.85), clamp(dt * 2.4, 0, 1));
        this.headYaw = lerp(this.headYaw, 0, clamp(dt * 10, 0, 1));
      } else if (this.mode === 'hovering') {
        // Sunbird / hummingbird high-frequency figure-8 hover
        this.flapPhase = (this.flapPhase + dt * 26.0) % TWO_PI;
        this.wingSpread = 0.95;
        this.wingFlap = Math.sin(this.flapPhase);
        this.wingBlur = 0.92;
        this.tailFan = 0.65;
        this.altitude = lerp(this.altitude, 0.35 + 0.03 * Math.sin(this.flapPhase * 0.15), clamp(dt * 8, 0, 1));
      } else if (this.mode === 'hopping') {
        this.hopT = clamp(this.hopT + dt * 3.1, 0, 1);
        var e = smoothstep(0, 1, this.hopT);
        this.x = lerp(this.hopFrom.x, this.hopTo.x, e);
        this.y = lerp(this.hopFrom.y, this.hopTo.y, e);
        // Parabolic vertical hop arc z = 4*h*u*(1-u)
        this.altitude = 4 * this.hopHeight * this.hopT * (1 - this.hopT);
        this.wingSpread = 0.28 * Math.sin(this.hopT * Math.PI);
        this.tailFan = 0.38;
        this.wingBlur = 0;
        if (this.hopT >= 1) {
          this.mode = 'perched';
          this.altitude = 0;
        }
      } else if (this.mode === 'bathing') {
        this.bathClock += dt;
        this.altitude = 0;
        this.wingSpread = 0.45 + 0.25 * Math.sin(this.bathClock * 24);
        this.bankRoll = 0.28 * Math.sin(this.bathClock * 28);
        this.tailFan = 0.65;
        this.wingBlur = 0.35;
      } else {
        // Perched: wings folded, saccadic crisp head glances + optional species tail-flick
        this.altitude = lerp(this.altitude, 0, clamp(dt * 12, 0, 1));
        this.wingSpread = lerp(this.wingSpread, 0, clamp(dt * 10, 0, 1));
        this.wingFlap = lerp(this.wingFlap, 0, clamp(dt * 10, 0, 1));
        this.wingBlur = lerp(this.wingBlur, 0, clamp(dt * 12, 0, 1));
        this.bankRoll = lerp(this.bankRoll, 0, clamp(dt * 8, 0, 1));
        this.tailFan = lerp(this.tailFan, 0.16, clamp(dt * 6, 0, 1));

        // Saccadic head snap: spring with fast omega (~36 rad/s) and slight damping
        this.saccadeTimer -= dt;
        if (this.saccadeTimer <= 0) {
          this.headTarget = (rnd() * 2 - 1) * 0.62;
          this.saccadeTimer = 0.65 + rnd() * 1.9;
        }
        var k = 420;
        var c = 32;
        var acc = k * (this.headTarget - this.headYaw) - c * this.headVel;
        this.headVel += acc * dt;
        this.headYaw = clamp(this.headYaw + this.headVel * dt, -0.78, 0.78);

        // Tail flick pulse (characteristic of robin / wagtail)
        this.tailFlick = Math.max(0, this.tailFlick - dt * 4.5);
      }
    }

    // Ground-projected shadow parallax: essential for 90-degree top-down depth perception
    var shift = this.altitude * 44;
    this.shadow.x = this.x + sunX * shift;
    this.shadow.y = this.y + sunY * shift;
    this.shadow.scale = 1 + this.altitude * 0.28;
    this.shadow.opacity = 0.34 / (1 + this.altitude * 0.45);
    return this;
  };

  /**
   * 3. RESIDENT CAT & COMPANION RIG (Cat coats, Shiba Inu, Red Panda)
   */
  function CompanionRig(opts) {
    opts = opts || {};
    this.coat = opts.coat || 'ginger';
    this.state = opts.state || 'dozing'; // 'dozing' | 'watching' | 'pawing' | 'stalking'
    this.breathClock = opts.breathOffset || 0;
    this.breathPeriod = opts.breathPeriod || 3.9;
    this.breathScale = 1.0;

    this.tailSegments = opts.tailSegments || 6;
    this.tailPhase = opts.tailOffset || 0;
    this.tailAngles = new Array(this.tailSegments).fill(0);
    this.flickPulse = 0;

    this.earTwitchL = 0;
    this.earTwitchR = 0;
    this.headYaw = 0;
    this.pawReach = 0; // 0 = tucked, 1 = fully extended over pond rim
    this.pawClock = 0;
    this.crouchScale = 1.0;
  }

  CompanionRig.prototype.triggerEarTwitch = function (side) {
    if (side === 'left') this.earTwitchL = 1.0;
    else this.earTwitchR = 1.0;
  };

  CompanionRig.prototype.triggerPawStrike = function () {
    this.state = 'pawing';
    this.pawClock = 0;
  };

  CompanionRig.prototype.step = function (dt, lookAngle, reducedMotion) {
    dt = safeDt(dt, reducedMotion);
    if (dt === 0) return this;

    // Asymmetric diaphragmatic breathing: 38% inhale, 52% exhale, 10% restful pause
    this.breathClock = (this.breathClock + dt) % this.breathPeriod;
    var u = this.breathClock / this.breathPeriod;
    var breathWave = 0;
    if (u < 0.38) breathWave = Math.sin((u / 0.38) * (Math.PI * 0.5));
    else if (u < 0.90) breathWave = Math.cos(((u - 0.38) / 0.52) * (Math.PI * 0.5));
    this.breathScale = 1.0 + 0.026 * breathWave;

    // Head tracks nearby koi or landed bird smoothly
    var targetYaw = clamp(lookAngle || 0, -0.75, 0.75);
    this.headYaw = lerp(this.headYaw, this.state === 'dozing' ? targetYaw * 0.2 : targetYaw, clamp(dt * 3.5, 0, 1));

    // Ear twitches decay sharply (~120 ms crisp flick)
    this.earTwitchL = Math.max(0, this.earTwitchL - dt * 8.2);
    this.earTwitchR = Math.max(0, this.earTwitchR - dt * 8.2);

    // 6-segment spring-lagged tail chain
    var tailFreq = this.state === 'stalking' ? 4.4 : this.state === 'watching' ? 2.1 : 0.95;
    this.tailPhase = (this.tailPhase + dt * tailFreq) % (TWO_PI * 16);
    var baseAmp = this.state === 'stalking' ? 0.26 : this.state === 'watching' ? 0.14 : 0.06;
    for (var i = 0; i < this.tailSegments; i++) {
      var frac = (i + 1) / this.tailSegments;
      this.tailAngles[i] = (baseAmp + this.flickPulse * 0.18) * frac * Math.sin(this.tailPhase - i * 0.58);
    }
    this.flickPulse = Math.max(0, this.flickPulse - dt * 1.4);

    // Paw-dip strike envelope: smooth reach out -> brief hover -> quick recoil
    if (this.state === 'pawing') {
      this.pawClock += dt;
      if (this.pawClock < 0.35) {
        this.pawReach = smoothstep(0, 0.35, this.pawClock);
      } else if (this.pawClock < 0.60) {
        this.pawReach = 1.0;
      } else if (this.pawClock < 0.85) {
        this.pawReach = 1.0 - smoothstep(0.60, 0.85, this.pawClock);
      } else {
        this.pawReach = 0;
        this.state = 'watching';
      }
    } else {
      this.pawReach = lerp(this.pawReach, 0, clamp(dt * 8, 0, 1));
    }

    this.crouchScale = lerp(this.crouchScale, this.state === 'stalking' ? 0.86 : 1.0, clamp(dt * 4, 0, 1));
    return this;
  };

  /**
   * 4. CRITTERS MOTION RIG (Dragonfly, Butterfly, Frog, Turtle, Jellyfish)
   */
  function CritterMotionRig(opts) {
    opts = opts || {};
    this.kind = opts.kind || 'dragonfly'; // 'dragonfly' | 'butterfly' | 'frog' | 'turtle' | 'jellyfish'
    this.x = opts.x || 0;
    this.y = opts.y || 0;
    this.heading = opts.heading || 0;
    this.phase = opts.phase || 0;
    this.speed = 0;
    this.wingScaleX = 1;
    this.wingAngleA = 0;
    this.wingAngleB = 0;
    this.limbExtend = 0; // Frog kick extension 0..1 OR turtle stroke phase
    this.bellScaleX = 1;
    this.bellScaleY = 1;
    this.tentacles = [];
    if (this.kind === 'jellyfish') {
      for (var i = 0; i < 6; i++) this.tentacles.push({ x: this.x, y: this.y + i * 7 });
    }
  }

  CritterMotionRig.prototype.step = function (dt, steer, reducedMotion) {
    dt = safeDt(dt, reducedMotion);
    if (dt === 0) return this;
    steer = steer || 0;

    if (this.kind === 'dragonfly') {
      // Abrupt dart-and-hover with counter-phased fore/hind wings
      this.phase += dt;
      var cycle = this.phase % 3.2;
      var darting = cycle < 0.75;
      this.speed = lerp(this.speed, darting ? 115 : 4, clamp(dt * 11, 0, 1));
      this.heading = wrapAngle(this.heading + steer * dt * (darting ? 2.4 : 0.4));
      this.x += Math.cos(this.heading) * this.speed * dt;
      this.y += Math.sin(this.heading) * this.speed * dt;
      var wf = darting ? 42 : 24;
      this.wingAngleA = 0.32 * Math.sin(this.phase * wf);
      this.wingAngleB = 0.32 * Math.sin(this.phase * wf + Math.PI);
    } else if (this.kind === 'butterfly') {
      // Clap-and-fling wing beat: horizontal width compresses to 26% at clap apex
      this.phase += dt * 7.8;
      var clap = 0.5 + 0.5 * Math.sin(this.phase);
      this.wingScaleX = 0.26 + 0.74 * Math.pow(clap, 0.75);
      this.heading = wrapAngle(this.heading + (steer + 0.55 * Math.sin(this.phase * 0.27)) * dt);
      this.speed = 32 + 22 * (1 - clap);
      this.x += Math.cos(this.heading) * this.speed * dt;
      this.y += Math.sin(this.heading) * this.speed * dt;
    } else if (this.kind === 'frog') {
      // Burst-kick swimming: 0.35s explosive kick -> 1.15s streamlined coast
      this.phase = (this.phase + dt) % 1.5;
      var kicking = this.phase < 0.35;
      this.limbExtend = kicking ? Math.sin((this.phase / 0.35) * Math.PI) : 0.12;
      var surge = kicking ? 78 * Math.sin((this.phase / 0.35) * Math.PI) : 14 * Math.exp(-(this.phase - 0.35) * 2.1);
      this.speed = surge;
      this.heading = wrapAngle(this.heading + steer * dt);
      this.x += Math.cos(this.heading) * this.speed * dt;
      this.y += Math.sin(this.heading) * this.speed * dt;
    } else if (this.kind === 'turtle') {
      // Alternating diagonal flipper stroke with gentle +/-4 deg yaw rock
      this.phase += dt * 2.2;
      var stroke = Math.sin(this.phase);
      this.limbExtend = stroke;
      this.heading = wrapAngle(this.heading + steer * dt + 0.06 * Math.cos(this.phase) * dt);
      this.speed = 18 + 8 * Math.abs(stroke);
      this.x += Math.cos(this.heading) * this.speed * dt;
      this.y += Math.sin(this.heading) * this.speed * dt;
    } else if (this.kind === 'jellyfish') {
      // Bell-contraction jet pulse + Verlet-like trailing tentacle chain
      this.phase = (this.phase + dt) % 1.65;
      var u = this.phase / 1.65;
      var contract = u < 0.28 ? Math.sin((u / 0.28) * Math.PI) : 0;
      this.bellScaleX = 1.0 - 0.18 * contract;
      this.bellScaleY = 1.0 + 0.14 * contract;
      this.speed = 6 + 34 * contract;
      this.heading = wrapAngle(this.heading + steer * dt * 0.45);
      this.x += Math.cos(this.heading) * this.speed * dt;
      this.y += Math.sin(this.heading) * this.speed * dt;

      if (this.tentacles.length) {
        this.tentacles[0].x = this.x;
        this.tentacles[0].y = this.y;
        for (var k = 1; k < this.tentacles.length; k++) {
          var prev = this.tentacles[k - 1];
          var cur = this.tentacles[k];
          var dx = cur.x - prev.x;
          var dy = cur.y - prev.y;
          var d = Math.hypot(dx, dy) || 1e-6;
          var targetLen = 7.5;
          cur.x = prev.x + (dx / d) * targetLen + Math.sin(this.phase * 3.8 - k * 0.6) * 0.28;
          cur.y = prev.y + (dy / d) * targetLen + Math.cos(this.phase * 3.2 - k * 0.5) * 0.28;
        }
      }
    }
    return this;
  };

  /**
   * 5. BOTANICAL WIND FIELD & SPRING-DAMPED FLOATING LILY PADS
   */
  function BotanicalWindField(opts) {
    opts = opts || {};
    this.time = 0;
    this.dirX = opts.dirX !== undefined ? opts.dirX : 0.78;
    this.dirY = opts.dirY !== undefined ? opts.dirY : 0.62;
    this.baseStrength = opts.baseStrength !== undefined ? opts.baseStrength : 0.35;
    this.gustSpeed = opts.gustSpeed || 0.85;
    this.pads = [];
  }

  BotanicalWindField.prototype.addPad = function (x, y, radius) {
    var pad = { anchorX: x, anchorY: y, x: x, y: y, vx: 0, vy: 0, rot: 0, vrot: 0, radius: radius || 36 };
    this.pads.push(pad);
    return pad;
  };

  BotanicalWindField.prototype.sampleWind = function (x, y) {
    var proj = (x * this.dirX + y * this.dirY) * 0.008 - this.time * this.gustSpeed;
    var gust = 0.5 + 0.5 * Math.sin(proj) * Math.cos(proj * 0.43 + 1.1);
    var mag = this.baseStrength + 0.65 * gust;
    return { x: this.dirX * mag, y: this.dirY * mag, sway: Math.sin(proj) * mag };
  };

  BotanicalWindField.prototype.impulsePoint = function (ix, iy, radius, strength) {
    for (var i = 0; i < this.pads.length; i++) {
      var p = this.pads[i];
      var dx = p.x - ix;
      var dy = p.y - iy;
      var d = Math.hypot(dx, dy);
      if (d < radius && d > 1e-4) {
        var falloff = 1 - d / radius;
        p.vx += (dx / d) * strength * falloff;
        p.vy += (dy / d) * strength * falloff;
        p.vrot += ((dx - dy) / d) * 0.45 * falloff;
      }
    }
  };

  BotanicalWindField.prototype.step = function (dt, reducedMotion) {
    dt = safeDt(dt, reducedMotion);
    if (dt === 0) return;
    this.time += dt;
    var k = 5.2; // Hooke's law underwater stem stiffness
    var c = 2.4; // Water viscous damping
    for (var i = 0; i < this.pads.length; i++) {
      var p = this.pads[i];
      var w = this.sampleWind(p.x, p.y);
      var ax = -k * (p.x - p.anchorX) - c * p.vx + w.x * 2.4;
      var ay = -k * (p.y - p.anchorY) - c * p.vy + w.y * 2.4;
      p.vx += ax * dt;
      p.vy += ay * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      var arot = -4.2 * p.rot - 2.1 * p.vrot + w.sway * 0.14;
      p.vrot += arot * dt;
      p.rot += p.vrot * dt;
    }
  };

  /**
   * 6. DUAL-LAYER COUNTER-SCROLLING WATER CAUSTICS STEPPER
   */
  function WaterCausticStepper() {
    this.uA = 0; this.vA = 0;
    this.uB = 0.37; this.vB = 0.61;
    this.intensity = 0.42;
  }

  WaterCausticStepper.prototype.step = function (dt, daylight, reducedMotion) {
    dt = safeDt(dt, reducedMotion);
    this.uA = (this.uA + dt * 0.018) % 1;
    this.vA = (this.vA + dt * 0.011) % 1;
    this.uB = (this.uB - dt * 0.014 + 1) % 1;
    this.vB = (this.vB + dt * 0.019) % 1;
    // Caustics glow brightest under midday sun, soften to moonlight shimmer at night
    var d = clamp(daylight !== undefined ? daylight : 1.0, 0, 1);
    this.intensity = 0.08 + 0.44 * d;
    return this;
  };

  /**
   * 7. WEATHER & UNDERWATER BUBBLE PARTICLE SYSTEM
   * Supports: 'rain' (diagonal streaks + surface impact callback), 'snow' (turbulent drift),
   * 'petals' (fluttering rotation), 'autumn' (tumbling leaves), 'bubbles' (buoyant rising wobble).
   */
  function WeatherParticleSystem(opts) {
    opts = opts || {};
    this.mode = 'clear';
    this.width = opts.width || 1280;
    this.height = opts.height || 760;
    this.maxCount = opts.maxCount || opts.count || 42;
    this.particles = [];
    this.time = 0;
    this.impacts = [];
    this._rnd = opts.rnd || Math.random;
    if (opts.mode && opts.mode !== 'clear') this.setMode(opts.mode);
  }

  WeatherParticleSystem.prototype.setMode = function (mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.particles = [];
    if (mode === 'clear') return;
    var count = mode === 'rain' ? this.maxCount : Math.min(this.maxCount, 28);
    for (var i = 0; i < count; i++) {
      this.particles.push(this._spawn(true));
    }
  };

  WeatherParticleSystem.prototype._spawn = function (randomY) {
    var r = this._rnd;
    var mode = this.mode;
    var x = r() * this.width;
    var y = randomY ? r() * this.height : (mode === 'bubbles' ? this.height + 20 : -20);
    var sz = 0.65 + r() * 0.7;
    return {
      x: x,
      y: y,
      vx: mode === 'rain' ? -90 : (r() * 2 - 1) * 18,
      vy: mode === 'rain' ? 420 + r() * 140 : mode === 'bubbles' ? -(26 + r() * 22) : (22 + r() * 28),
      size: sz,
      scale: sz,
      alpha: mode === 'rain' ? 0.68 : 0.76 + r() * 0.22,
      rot: mode === 'rain' ? 0 : r() * TWO_PI,
      vrot: (r() * 2 - 1) * (mode === 'rain' ? 0 : 1.6),
      phase: r() * TWO_PI,
      life: 0.5 + r() * 0.5,
      variant: Math.floor(r() * 4),
    };
  };

  WeatherParticleSystem.prototype.step = function (dt, windField, reducedMotion) {
    this.impacts = [];
    dt = safeDt(dt, reducedMotion);
    if (dt === 0 || this.mode === 'clear') return this.particles;
    this.time += dt;

    var mode = this.mode;
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      var windX = windField ? windField.sampleWind(p.x, p.y).x * 16 : 0;
      if (mode === 'rain') {
        p.x += (p.vx + windX * 0.3) * dt;
        p.y += p.vy * dt;
        p.life -= dt * 1.35;
        if (p.life <= 0 || p.y > this.height) {
          this.impacts.push({ x: clamp(p.x, 0, this.width), y: clamp(p.y, 0, this.height) });
          this.particles[i] = this._spawn(false);
        }
      } else if (mode === 'bubbles') {
        p.x += Math.sin(this.time * 3.1 + p.phase) * 14 * dt;
        p.y += p.vy * dt;
        p.size = Math.min(1.4, p.size + dt * 0.04);
        if (p.y < -24) this.particles[i] = this._spawn(false);
      } else {
        // Snow, petals, autumn leaves: sinusoidal lateral turbulence + gentle tumble
        var sway = Math.sin(this.time * (mode === 'snow' ? 1.4 : 2.1) + p.phase) * (mode === 'snow' ? 18 : 34);
        p.x += (p.vx + sway + windX) * dt;
        p.y += p.vy * dt;
        p.rot = wrapAngle(p.rot + p.vrot * dt);
        if (p.y > this.height + 28 || p.x < -40 || p.x > this.width + 40) {
          this.particles[i] = this._spawn(false);
        }
      }
    }
    return this.particles;
  };

  /**
   * 8. ANEMONE / CORAL / SEA-PEN RADIAL PULSE RIG
   * Organic tidal swell breathing & subtle twist for Tidepool, Coral Reef & Bioluminescent rooms.
   */
  function AnemonePulseRig(opts) {
    opts = opts || {};
    this.phase = opts.phase || 0;
    this.freq = opts.freq || 1.35;
    this.scaleX = 1;
    this.scaleY = 1;
    this.twist = 0;
    this.glow = 0.7;
  }

  AnemonePulseRig.prototype.step = function (dt, currentStrength, reducedMotion) {
    if (reducedMotion) {
      this.scaleX = 1;
      this.scaleY = 1;
      this.twist = 0;
      return this;
    }
    dt = safeDt(dt, false);
    if (dt === 0) return this;
    var cur = currentStrength !== undefined ? currentStrength : 1.0;
    this.phase = (this.phase + dt * this.freq) % (TWO_PI * 16);
    var s = Math.sin(this.phase);
    var c = Math.cos(this.phase * 0.65);
    this.scaleX = 1.0 + 0.075 * s * cur;
    this.scaleY = 1.0 - 0.055 * s * cur;
    this.twist = 0.11 * c * cur;
    this.glow = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(this.phase * 0.5));
    return this;
  };

  return {
    MAX_DT: MAX_DT,
    KoiSpineSolver: KoiSpineSolver,
    BirdMotionRig: BirdMotionRig,
    CompanionRig: CompanionRig,
    CritterMotionRig: CritterMotionRig,
    BotanicalWindField: BotanicalWindField,
    WaterCausticStepper: WaterCausticStepper,
    WeatherParticleSystem: WeatherParticleSystem,
    AnemonePulseRig: AnemonePulseRig,
  };
});
