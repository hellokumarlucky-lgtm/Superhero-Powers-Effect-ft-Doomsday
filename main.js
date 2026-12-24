(() => {
  // Prevent the extension script from being added twice to the same page.
  if (window.superheroFxIsReady) return;
  window.superheroFxIsReady = true;

  let selectedEffect = "off";
  const runningEffects = new Set();

  // The popup runs in Chrome's isolated extension world. This message lets
  // it tell the page script which effect the user selected.
  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    if (event.data?.source !== "SUPERHERO_WEBCAM_FX") return;
    if (event.data.type !== "SET_EFFECT") return;

    const availableEffects = ["laser", "web", "mask", "magic", "off"];
    if (!availableEffects.includes(event.data.effect)) return;

    selectedEffect = event.data.effect;
    runningEffects.forEach((effectController) => {
      effectController.effect = selectedEffect;
    });
  });

  // Number keys are quick shortcuts when the call tab is focused.
  window.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;

    const activeElement = event.target;
    const tagName = activeElement?.tagName?.toLowerCase();
    const isTyping =
      tagName === "input" ||
      tagName === "textarea" ||
      activeElement?.isContentEditable;

    if (isTyping) return;

    if (event.shiftKey) {
      const moves = {
        ArrowLeft: ["x", -0.01],
        ArrowRight: ["x", 0.01],
        ArrowUp: ["y", -0.01],
        ArrowDown: ["y", 0.01],
        "+": ["s", 0.05],
        _: ["s", -0.05],
      };
      const move = moves[event.key];
      if (move && selectedEffect !== "off") {
        fit[move[0]] += move[1];
        fit.s = Math.max(0.4, fit.s);
        event.preventDefault();
      }
    }

    const shortcuts = {
      1: "laser",
      2: "web",
      3: "mask",
      4: "magic",
      0: "off",
    };

    if (!shortcuts[event.key]) return;

    selectedEffect = shortcuts[event.key];
    runningEffects.forEach((effectController) => {
      effectController.effect = selectedEffect;
    });
  });

  // Animated effects. Positions are approximate; Shift+arrows and Shift +/- adjust them.
  const fit = { x: 0, y: 0, size: 1 };
  const TAU = Math.PI * 2;

  // Draws one glowing stroke through a list of [x, y] points.
  function line(ctx, points, color, width, blur = 0) {
    ctx.strokeStyle = ctx.shadowColor = color;
    ctx.lineWidth = width;
    ctx.shadowBlur = blur;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }

  // A soft ball of light with a white-hot middle.
  function dot(ctx, x, y, radius, color) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, "#fff");
    gradient.addColorStop(0.3, color);
    gradient.addColorStop(1, "transparent");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }

  // Little embers that fly out, fall and fade, over and over.
  function sparks(ctx, x, y, time, color, count, reach) {
    for (let i = 0; i < count; i++) {
      const life = (time / 600 + i * 0.618) % 1;
      const angle = i * 2.4;
      const distance = life * reach;
      ctx.globalAlpha = 1 - life;
      dot(
        ctx,
        x + Math.cos(angle) * distance,
        y + Math.sin(angle) * distance + life * life * reach * 0.5,
        4,
        color,
      );
    }
    ctx.globalAlpha = 1;
  }

  // Tint the edges of the room so the power seems to light the scene.
  function glowEdges(ctx, width, height, color) {
    const gradient = ctx.createRadialGradient(
      width / 2,
      height / 2,
      height * 0.3,
      width / 2,
      height / 2,
      width * 0.65,
    );
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(1, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  // The burst you see the moment a power switches on.
  function burst(ctx, width, height, age) {
    const fade = 1 - age / 700;
    if (fade <= 0) return;
    const x = width * (0.5 + fit.x);
    const y = height * (0.45 + fit.y);
    ctx.save();
    ctx.globalAlpha = fade * fade;
    ctx.globalCompositeOperation = "lighter";
    [0, 0.18, 0.36].forEach((delay) => {
      const radius = Math.max(0, 1 - fade - delay) * width * 0.8;
      ctx.strokeStyle = "#cdb8ff";
      ctx.lineWidth = 14 * fade;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.stroke();
    });
    for (let i = 0; i < 36; i++) {
      const angle = (i * TAU) / 36;
      const near = (1 - fade) * width * 0.5;
      const far = near + width * 0.08;
      line(
        ctx,
        [
          [x + Math.cos(angle) * near, y + Math.sin(angle) * near],
          [x + Math.cos(angle) * far, y + Math.sin(angle) * far],
        ],
        "#fff",
        2,
      );
    }
    ctx.restore();
  }

  const painters = {
    // Two beams from your eyes. Quick flickering makes them feel alive.
    laser(ctx, width, height, time, progress) {
      glowEdges(ctx, width, height, "rgba(120,0,0,.45)");
      const unit = Math.min(width, height),
        scale = fit.size;
      const y = height * (0.39 + fit.y);
      ctx.globalCompositeOperation = "lighter";
      [-1, 1].forEach((side) => {
        const x = width * (0.5 + fit.x) + side * unit * 0.12 * scale;
        const end = [
          x + (width - x) * progress,
          y + (height * (side < 0 ? 0.68 : 0.78) - y) * progress,
        ];
        const flicker = 1 + Math.sin(time / 27 + side) * 0.15;
        line(
          ctx,
          [[x, y], end],
          "rgba(255,0,0,.35)",
          unit * 0.04 * flicker,
          40,
        );
        line(ctx, [[x, y], end], "#ff2a1a", unit * 0.016 * flicker, 20);
        line(ctx, [[x, y], end], "#fff2e0", unit * 0.005, 8);
        dot(ctx, x, y, unit * 0.045 * flicker, "#ff2a1a");
        line(
          ctx,
          [
            [x - unit * 0.09, y],
            [x + unit * 0.09, y],
          ],
          "rgba(255,120,90,.7)",
          2,
          10,
        );
        sparks(
          ctx,
          end[0],
          end[1],
          time + side * 99,
          "#ff7a20",
          18,
          unit * 0.14,
        );
      });
    },

    // Shoots out, spreads into a net, fades, then fires again.
    web(ctx, width, height, time, progress) {
      const unit = Math.min(width, height) * fit.size;
      const startX = width * (0.5 + fit.x),
        startY = height * (0.72 + fit.y);
      const endX = startX + unit * 0.55,
        endY = startY - unit * 0.6;
      const shot = (time % 2200) / 2200;
      const reach = Math.min(1, shot * 4) * progress;
      const tip = [
        startX + (endX - startX) * reach,
        startY + (endY - startY) * reach,
      ];
      ctx.globalAlpha = shot > 0.85 ? (1 - shot) / 0.15 : 1;
      for (let strand = -2; strand <= 2; strand++) {
        const points = [];
        for (let i = 0; i <= 20; i++) {
          const f = i / 20;
          const wave =
            Math.sin(f * 9 + time / 90 + strand) * unit * 0.008 +
            strand * unit * 0.012;
          const bend = Math.sin(f * Math.PI) * wave;
          points.push([
            startX + (tip[0] - startX) * f + bend,
            startY + (tip[1] - startY) * f + bend,
          ]);
        }
        line(ctx, points, "rgba(240,248,255,.85)", strand ? 1.2 : 3, 6);
      }
      if (reach >= 1) {
        const grow = Math.min(1, (shot - 0.25) * 6);
        const spoke = (i, radius) => [
          endX + Math.cos((i * TAU) / 10) * radius,
          endY + Math.sin((i * TAU) / 10) * radius,
        ];
        for (let i = 0; i < 10; i++)
          line(
            ctx,
            [[endX, endY], spoke(i, unit * 0.22 * grow)],
            "#f4faff",
            1.5,
            5,
          );
        for (let ring = 1; ring <= 5; ring++) {
          const points = [];
          for (let i = 0; i <= 20; i++)
            points.push(
              spoke(i / 2, unit * 0.04 * ring * grow * (i % 2 ? 0.86 : 1)),
            );
          line(ctx, points, "rgba(235,245,255,.8)", 1.2);
        }
      }
      dot(ctx, startX, startY, unit * 0.025, "#bfeaff");
      ctx.globalAlpha = 1;
    },

    // Original armored visor design.
    mask(ctx, width, height, time, progress) {
      glowEdges(ctx, width, height, "rgba(0,30,60,.4)");
      const radius = Math.min(width, height) * 0.2 * fit.size;
      ctx.translate(
        width * (0.5 + fit.x),
        height * (0.43 + fit.y) - (1 - progress) * height * 0.6,
      );
      const path = (points) => {
        ctx.beginPath();
        points.forEach(([x, y]) => ctx.lineTo(x * radius, y * radius));
        ctx.closePath();
      };
      const metal = ctx.createLinearGradient(-radius, -radius, radius, radius);
      const shine = 0.2 + ((time / 2500) % 1) * 0.6;
      metal.addColorStop(0, "#141b26");
      metal.addColorStop(shine - 0.15, "#56657a");
      metal.addColorStop(shine, "#eef5ff");
      metal.addColorStop(shine + 0.15, "#4a586c");
      metal.addColorStop(1, "#10151e");
      ctx.fillStyle = metal;
      ctx.shadowColor = "rgba(0,0,0,.7)";
      ctx.shadowBlur = 25;
      path([
        [-0.55, -1.15],
        [0, -1],
        [0.55, -1.15],
        [0.95, -0.55],
        [0.85, 0.45],
        [0.4, 1.1],
        [-0.4, 1.1],
        [-0.85, 0.45],
        [-0.95, -0.55],
      ]);
      ctx.fill();
      [-1, 1].forEach((side) => {
        const at = (list) =>
          list.map(([x, y]) => [x * side * radius, y * radius]);
        line(
          ctx,
          at([
            [0.12, -0.95],
            [0.3, -0.45],
            [0.9, -0.5],
          ]),
          "rgba(0,0,0,.6)",
          3,
        );
        line(
          ctx,
          at([
            [0.82, 0.15],
            [0.35, 0.45],
            [0.22, 1.05],
          ]),
          "rgba(0,0,0,.6)",
          3,
        );
        ctx.fillStyle = "#03070d";
        path([
          [side * 0.12, -0.12],
          [side * 0.72, -0.3],
          [side * 0.62, 0.05],
          [side * 0.18, 0.1],
        ]);
        ctx.fill();
        line(
          ctx,
          at([
            [0.22, -0.02],
            [0.62, -0.16],
          ]),
          "#6ff3ff",
          radius * 0.05,
          18 + Math.sin(time / 200) * 8,
        );
        [
          [0.78, -0.55],
          [0.7, 0.4],
          [0.33, 0.95],
        ].forEach(([x, y]) =>
          dot(ctx, side * x * radius, y * radius, radius * 0.035, "#8c9bb0"),
        );
      });
      for (let i = 0; i < 4; i++)
        line(
          ctx,
          [
            [-0.22 * radius, (0.55 + i * 0.1) * radius],
            [0.22 * radius, (0.55 + i * 0.1) * radius],
          ],
          "#05080d",
          3,
        );
      const scan = (((time / 1400) % 1) * 2 - 1) * radius;
      line(
        ctx,
        [
          [-0.75 * radius, scan],
          [0.75 * radius, scan],
        ],
        "rgba(111,243,255,.35)",
        2,
        12,
      );
    },

    // Original sigils: nested triangles, orbiting motes and tick marks.
    magic(ctx, width, height, time, progress) {
      glowEdges(ctx, width, height, "rgba(50,0,110,.4)");
      ctx.globalCompositeOperation = "lighter";
      [-1, 1].forEach((side) => {
        const x = width * (0.5 + side * 0.28 + fit.x),
          y = height * (0.62 + fit.y);
        const radius =
          Math.min(width, height) *
          0.17 *
          fit.size *
          progress *
          (1 + Math.sin(time / 240) * 0.04);
        const poly = (sides, radius, turn, color) => {
          const points = [];
          for (let i = 0; i <= sides; i++) {
            const angle = turn + (i * TAU) / sides;
            points.push([
              x + Math.cos(angle) * radius,
              y + Math.sin(angle) * radius,
            ]);
          }
          line(ctx, points, color, 2.5, 16);
        };
        const spin = (side * time) / 1400;
        poly(48, radius, 0, "#a66bff");
        poly(48, radius * 0.82, 0, "#4ee6d0");
        poly(3, radius * 0.82, spin, "#c9a0ff");
        poly(3, radius * 0.82, spin + Math.PI, "#c9a0ff");
        poly(5, radius * 0.4, -spin * 2, "#4ee6d0");
        for (let i = 0; i < 24; i++) {
          const angle = -spin + (i * TAU) / 24;
          const tick = i % 3 ? 0.93 : 0.86;
          line(
            ctx,
            [
              [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius],
              [
                x + Math.cos(angle) * radius * tick,
                y + Math.sin(angle) * radius * tick,
              ],
            ],
            "#e6d4ff",
            2,
          );
        }
        for (let i = 0; i < 3; i++) {
          const angle = spin * 3 + (i * TAU) / 3;
          dot(
            ctx,
            x + Math.cos(angle) * radius * 1.15,
            y + Math.sin(angle) * radius * 1.15,
            9,
            "#4ee6d0",
          );
        }
        sparks(ctx, x, y, time + side * 50, "#a66bff", 22, radius * 1.6);
      });
    },
  };

  // Turn the original camera stream into a canvas stream. The original audio
  // tracks are kept, so the microphone continues to work.
  function createEffectStream(cameraStream) {
    if (!HTMLCanvasElement.prototype.captureStream) return cameraStream;
    if (!cameraStream.getVideoTracks().length) return cameraStream;

    const cameraPreview = document.createElement("video");
    cameraPreview.muted = true;
    cameraPreview.playsInline = true;
    cameraPreview.srcObject = cameraStream;
    cameraPreview.play().catch(() => {});

    const effectCanvas = document.createElement("canvas");
    effectCanvas.width = 1280;
    effectCanvas.height = 720;

    const canvasContext = effectCanvas.getContext("2d");
    const processedVideo = effectCanvas.captureStream(30);
    const effectController = { effect: selectedEffect };
    runningEffects.add(effectController);

    let timerId = 0;
    let shownEffect = "off";
    let startedAt = 0;
    let isStopped = false;

    function renderFrame() {
      if (isStopped || cameraPreview.readyState < 2) return;
      const w = cameraPreview.videoWidth || 1280;
      const h = cameraPreview.videoHeight || 720;
      if (effectCanvas.width !== w || effectCanvas.height !== h) {
        effectCanvas.width = w;
        effectCanvas.height = h;
      }
      // Not mirrored: other people see you the right way round.
      canvasContext.drawImage(cameraPreview, 0, 0, w, h);

      const now = performance.now();
      if (shownEffect !== effectController.effect) {
        shownEffect = effectController.effect;
        startedAt = now;
      }
      if (!painters[shownEffect]) return;
      const progress =
        1 - Math.pow(1 - Math.min(1, (now - startedAt) / 500), 3);
      canvasContext.save();
      canvasContext.lineCap = canvasContext.lineJoin = "round";
      painters[shownEffect](canvasContext, w, h, now, progress);
      burst(canvasContext, w, h, now - startedAt);
      canvasContext.restore();
    }

    cameraPreview.addEventListener("loadedmetadata", () => {
      cameraPreview.play().catch(() => {});
    });

    // A timer, because animation frames pause completely in hidden tabs.
    timerId = setInterval(renderFrame, 33);

    const microphoneTracks = cameraStream.getAudioTracks();
    const combinedStream = new MediaStream([
      ...processedVideo.getVideoTracks(),
      ...microphoneTracks,
    ]);

    function stopProcessing() {
      if (isStopped) return;
      isStopped = true;
      clearInterval(timerId);
      cameraStream.getVideoTracks().forEach((track) => track.stop());
      runningEffects.delete(effectController);
      processedVideo
        .getTracks()
        .forEach((track) => MediaStreamTrack.prototype.stop.call(track));
      cameraPreview.pause();
      cameraPreview.srcObject = null;
    }

    // stop() does not fire "ended", so wrap it to release the real webcam.
    processedVideo.getVideoTracks().forEach((track) => {
      const stopTrack = track.stop.bind(track);
      track.stop = () => {
        stopTrack();
        stopProcessing();
      };
    });
    cameraStream.getVideoTracks().forEach((track) => {
      track.addEventListener("ended", stopProcessing, { once: true });
    });

    cameraStream.addEventListener?.("inactive", stopProcessing, { once: true });
    return combinedStream;
  }

  // Intercept camera requests made after this script has loaded.
  // Some calling websites may use another camera pipeline, so this is not
  // guaranteed to work on every version of every video-call service.
  if (!navigator.mediaDevices?.getUserMedia) return;

  const originalGetUserMedia = navigator.mediaDevices.getUserMedia.bind(
    navigator.mediaDevices,
  );

  navigator.mediaDevices.getUserMedia = async function (constraints) {
    const cameraStream = await originalGetUserMedia(constraints);

    // Leave microphone-only requests unchanged.
    if (!constraints || constraints.video === false) return cameraStream;
    if (!cameraStream.getVideoTracks().length) return cameraStream;

    try {
      return createEffectStream(cameraStream);
    } catch (error) {
      console.warn("[Ridohero] Could not start the effect:", error);
      return cameraStream;
    }
  };

  console.info("[Ridohero] Ready when you are.");
})();
