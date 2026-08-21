const canvas = document.getElementById("gardenCanvas");
const ctx = canvas.getContext("2d");
const restartButton = document.getElementById("restartButton");

const TAU = Math.PI * 2;

const palette = [
  {
    petal: "#ff8ab8",
    light: "#ffd1e2",
    center: "#ffd86b",
    type: "daisy"
  },
  {
    petal: "#9b8cff",
    light: "#d7d0ff",
    center: "#f5d56b",
    type: "bell"
  },
  {
    petal: "#ff6b62",
    light: "#ffc0a8",
    center: "#2b1712",
    type: "poppy"
  },
  {
    petal: "#f4d7ff",
    light: "#fff3ff",
    center: "#ffe07a",
    type: "daisy"
  },
  {
    petal: "#67c8ff",
    light: "#c9eeff",
    center: "#fff0a0",
    type: "bell"
  },
  {
    petal: "#ffba55",
    light: "#ffe1a6",
    center: "#6a351c",
    type: "poppy"
  }
];

let width = 0;
let height = 0;
let pixelRatio = 1;
let flowers = [];
let particles = [];
let animationFrame = 0;

const clamp = (value, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

const lerp = (start, end, progress) =>
  start + (end - start) * progress;

const easeOutCubic = progress => {
  const value = clamp(progress);
  return 1 - Math.pow(1 - value, 3);
};

const easeInOutCubic = progress => {
  const value = clamp(progress);

  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
};

function resizeCanvas() {
  width = window.innerWidth;
  height = window.innerHeight;
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);

  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  ctx.setTransform(
    pixelRatio,
    0,
    0,
    pixelRatio,
    0,
    0
  );
}

function createFlower(x, options = {}) {
  const baseY = height + 10;

  const targetY =
    options.targetY ??
    lerp(height * 0.36, height * 0.68, Math.random());

  const sway =
    options.sway ??
    lerp(-width * 0.08, width * 0.08, Math.random());

  const color =
    palette[
      options.paletteIndex ??
      Math.floor(Math.random() * palette.length)
    ];

  const size =
    options.size ??
    lerp(24, 48, Math.random()) *
      Math.min(1, width / 720 + 0.25);

  flowers.push({
    x,
    baseY,
    targetY,
    sway,
    size,
    color,
    delay: options.delay ?? 0,
    duration: options.duration ?? lerp(2200, 3400, Math.random()),
    phase: Math.random() * TAU,
    lean: lerp(-0.18, 0.18, Math.random()),
    leaves: [
      lerp(0.32, 0.48, Math.random()),
      lerp(0.58, 0.76, Math.random())
    ],
    born: performance.now()
  });
}

function seedGarden() {
  flowers = [];

  particles = Array.from(
    {
      length: Math.min(70, Math.floor(width / 16))
    },
    () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: lerp(0.35, 1.4, Math.random()),
      alpha: lerp(0.08, 0.42, Math.random()),
      speed: lerp(0.03, 0.14, Math.random()),
      phase: Math.random() * TAU
    })
  );

  const flowerCount = width < 560 ? 7 : 11;

  for (let index = 0; index < flowerCount; index += 1) {
    const x =
      lerp(
        width * 0.07,
        width * 0.93,
        (index + 0.5) / flowerCount
      ) + lerp(-18, 18, Math.random());

    const centerBias =
      1 - Math.abs(x - width / 2) / (width / 2);

    createFlower(x, {
      targetY:
        lerp(
          height * 0.67,
          height * 0.43,
          centerBias
        ) + lerp(-55, 55, Math.random()),

      size: lerp(25, 44, Math.random()),
      paletteIndex: index % palette.length,
      delay: 220 + index * 150 + Math.random() * 280,
      duration: lerp(2200, 3300, Math.random())
    });
  }
}

function getStemPoint(flower, progress, wind) {
  const bend =
    flower.sway * Math.sin(Math.PI * progress) +
    wind * progress * progress;

  return {
    x:
      flower.x +
      bend +
      flower.lean *
        (flower.baseY - flower.targetY) *
        progress,

    y: lerp(
      flower.baseY,
      flower.targetY,
      progress
    )
  };
}

function drawStem(flower, growth, wind) {
  if (growth <= 0) {
    return;
  }

  const segments = 36;

  ctx.beginPath();

  for (let index = 0; index <= segments; index += 1) {
    const progress =
      growth * index / segments;

    const point =
      getStemPoint(flower, progress, wind);

    if (index === 0) {
      ctx.moveTo(point.x, point.y);
    } else {
      ctx.lineTo(point.x, point.y);
    }
  }

  const gradient = ctx.createLinearGradient(
    flower.x,
    flower.baseY,
    flower.x,
    flower.targetY
  );

  gradient.addColorStop(0, "#173920");
  gradient.addColorStop(0.55, "#397c48");
  gradient.addColorStop(1, "#70aa69");

  ctx.strokeStyle = gradient;
  ctx.lineWidth = Math.max(1.4, flower.size * 0.075);
  ctx.lineCap = "round";
  ctx.stroke();

  flower.leaves.forEach((position, index) => {
    const leafProgress =
      clamp((growth - position) / 0.18);

    if (leafProgress <= 0) {
      return;
    }

    const point =
      getStemPoint(flower, position, wind);

    const direction =
      index % 2 === 0 ? -1 : 1;

    drawLeaf(
      point.x,
      point.y,
      flower.size * 0.75,
      direction,
      leafProgress,
      wind
    );
  });
}

function drawLeaf(
  x,
  y,
  size,
  direction,
  progress,
  wind
) {
  ctx.save();

  ctx.translate(x, y);
  ctx.rotate(direction * (-0.52 + wind * 0.002));

  const scale = easeOutCubic(progress);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.moveTo(0, 0);

  ctx.bezierCurveTo(
    direction * size * 0.18,
    -size * 0.22,
    direction * size * 0.72,
    -size * 0.18,
    direction * size,
    0
  );

  ctx.bezierCurveTo(
    direction * size * 0.62,
    size * 0.18,
    direction * size * 0.18,
    size * 0.18,
    0,
    0
  );

  const gradient = ctx.createLinearGradient(
    0,
    0,
    direction * size,
    0
  );

  gradient.addColorStop(
    0,
    "rgba(42, 107, 58, 0.9)"
  );

  gradient.addColorStop(
    1,
    "rgba(89, 150, 88, 0.65)"
  );

  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.restore();
}

function createPetalGradient(size, color) {
  const gradient = ctx.createRadialGradient(
    0,
    0,
    2,
    0,
    0,
    size
  );

  gradient.addColorStop(0, color.light);
  gradient.addColorStop(0.45, color.petal);
  gradient.addColorStop(1, `${color.petal}99`);

  return gradient;
}

function drawDaisy(size, opening, color) {
  const petalCount = 10;

  for (let index = 0; index < petalCount; index += 1) {
    ctx.save();

    ctx.rotate(index * TAU / petalCount);

    ctx.scale(
      opening,
      lerp(0.15, 1, opening)
    );

    ctx.beginPath();
    ctx.moveTo(0, -size * 0.06);

    ctx.bezierCurveTo(
      -size * 0.22,
      -size * 0.28,
      -size * 0.17,
      -size * 0.78,
      0,
      -size
    );

    ctx.bezierCurveTo(
      size * 0.17,
      -size * 0.78,
      size * 0.22,
      -size * 0.28,
      0,
      -size * 0.06
    );

    ctx.fillStyle =
      createPetalGradient(size, color);

    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();

  ctx.arc(
    0,
    0,
    size * 0.24 * opening,
    0,
    TAU
  );

  ctx.fillStyle = color.center;
  ctx.fill();
}

function drawPoppy(size, opening, color) {
  for (let index = 0; index < 6; index += 1) {
    ctx.save();

    ctx.rotate(index * TAU / 6 + 0.22);

    ctx.scale(
      opening,
      lerp(0.2, 1, opening)
    );

    ctx.beginPath();
    ctx.moveTo(0, 0);

    ctx.bezierCurveTo(
      -size * 0.52,
      -size * 0.15,
      -size * 0.58,
      -size * 0.68,
      0,
      -size * 0.84
    );

    ctx.bezierCurveTo(
      size * 0.58,
      -size * 0.68,
      size * 0.52,
      -size * 0.15,
      0,
      0
    );

    ctx.fillStyle =
      createPetalGradient(size, color);

    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();

  ctx.arc(
    0,
    0,
    size * 0.17 * opening,
    0,
    TAU
  );

  ctx.fillStyle = color.center;
  ctx.fill();
}

function drawBell(size, opening, color) {
  ctx.rotate(-0.08);

  for (let index = -2; index <= 2; index += 1) {
    ctx.save();

    ctx.rotate(index * 0.32 * opening);

    ctx.scale(
      lerp(0.18, 1, opening),
      lerp(0.4, 1, opening)
    );

    ctx.beginPath();
    ctx.moveTo(0, 0);

    ctx.bezierCurveTo(
      -size * 0.3,
      -size * 0.15,
      -size * 0.36,
      -size * 0.72,
      0,
      -size * 0.96
    );

    ctx.bezierCurveTo(
      size * 0.36,
      -size * 0.72,
      size * 0.3,
      -size * 0.15,
      0,
      0
    );

    ctx.fillStyle =
      createPetalGradient(size, color);

    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();

  ctx.arc(
    0,
    0,
    size * 0.13 * opening,
    0,
    TAU
  );

  ctx.fillStyle = color.center;
  ctx.fill();
}

function drawFlowerHead(flower, bloom, wind) {
  if (bloom <= 0) {
    return;
  }

  const point =
    getStemPoint(flower, 1, wind);

  const opening =
    easeInOutCubic(bloom);

  ctx.save();

  ctx.translate(point.x, point.y);

  ctx.rotate(
    wind * 0.003 +
    flower.lean * 0.25
  );

  ctx.globalAlpha =
    clamp(bloom * 1.35);

  ctx.shadowColor =
    flower.color.petal;

  ctx.shadowBlur =
    5 + opening * 15;

  if (flower.color.type === "bell") {
    drawBell(
      flower.size,
      opening,
      flower.color
    );
  } else if (flower.color.type === "poppy") {
    drawPoppy(
      flower.size,
      opening,
      flower.color
    );
  } else {
    drawDaisy(
      flower.size,
      opening,
      flower.color
    );
  }

  ctx.restore();
}

function drawParticles(time) {
  particles.forEach(particle => {
    const twinkle =
      0.4 +
      0.6 *
        Math.sin(
          time * 0.0015 +
          particle.phase
        );

    const y =
      (
        particle.y -
        time * particle.speed * 0.01 +
        height
      ) % height;

    ctx.beginPath();

    ctx.arc(
      particle.x,
      y,
      particle.radius,
      0,
      TAU
    );

    ctx.fillStyle =
      `rgba(184, 232, 175, ${
        particle.alpha * twinkle
      })`;

    ctx.fill();
  });
}

function animate(time) {
  ctx.clearRect(0, 0, width, height);

  drawParticles(time);

  flowers.forEach(flower => {
    const age =
      time -
      flower.born -
      flower.delay;

    const growth =
      easeOutCubic(
        age /
        (flower.duration * 0.7)
      );

    const bloom =
      clamp(
        (
          age -
          flower.duration * 0.54
        ) /
        (flower.duration * 0.46)
      );

    const wind =
      Math.sin(
        time * 0.00072 +
        flower.phase
      ) *
      Math.min(9, width * 0.012);

    drawStem(
      flower,
      growth,
      wind
    );

    drawFlowerHead(
      flower,
      bloom,
      wind
    );
  });

  animationFrame =
    requestAnimationFrame(animate);
}

function addFlowerAt(x, y) {
  createFlower(
    clamp(x, 30, width - 30),
    {
      targetY: clamp(
        y,
        height * 0.27,
        height * 0.75
      ),
      size: lerp(
        26,
        43,
        Math.random()
      ),
      duration: 2200
    }
  );
}

canvas.addEventListener(
  "pointerdown",
  event => {
    addFlowerAt(
      event.clientX,
      event.clientY
    );
  }
);

restartButton.addEventListener(
  "click",
  event => {
    event.stopPropagation();
    seedGarden();
  }
);

window.addEventListener(
  "resize",
  () => {
    resizeCanvas();
    seedGarden();
  }
);

resizeCanvas();
seedGarden();

cancelAnimationFrame(animationFrame);
animationFrame = requestAnimationFrame(animate);
