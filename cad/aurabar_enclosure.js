const { draw, drawRectangle, drawCircle } = replicad;

const CONFIG = {
  width: 340,
  frontLen: 78,       
  frontAngle: 68,  
  topDepth: 26,       
  bottomDepth: 66,     
  wall: 2.5,

 
  screenW: 220,
  screenH: 55,
  screenX: -50,
  screenS: 39,         

  oledRecessW: 84,
  oledRecessH: 22,
  oledW: 25,
  oledH: 14,
  oledX: 116,
  oledS: 55,

  knobDia: 7,          
  knobX: 84,
  controlRowS: 23,
  switchSize: 14,      
  switchXs: [110, 129, 148],
};

const main = () => {
  const {
    width,
    frontLen,
    frontAngle,
    topDepth,
    bottomDepth,
    wall,
  } = CONFIG;

  const frontRad = (frontAngle * Math.PI) / 180;
  const H = frontLen * Math.sin(frontRad);
  const frontRun = frontLen * Math.cos(frontRad);
  const topBackY = frontRun + topDepth;
  const backRun = bottomDepth - topBackY;
  const backSin = H / Math.hypot(backRun, H);

  let topShell = draw([0, 0])
    .lineTo([frontRun, H])
    .lineTo([topBackY, H])
    .lineTo([bottomDepth, 0])
    .close()
    .sketchOnPlane("YZ", -width / 2)
    .extrude(width);
  const frontShift = wall / Math.sin(frontRad);
  const backShift = wall / backSin;
  const frontYAt = (z) => z / Math.tan(frontRad) + frontShift;
  const backYAt = (z) => bottomDepth - (z / H) * backRun - backShift;

  const cavity = draw([frontYAt(-1), -1])
    .lineTo([frontYAt(H - wall), H - wall])
    .lineTo([backYAt(H - wall), H - wall])
    .lineTo([backYAt(-1), -1])
    .close()
    .sketchOnPlane("YZ", -(width / 2 - wall))
    .extrude(width - wall * 2);

  topShell = topShell.cut(cavity);
  const bossX = width / 2 - wall - 4;
  const corners = [
    [-bossX, 14],
    [bossX, 14],
    [-bossX, bottomDepth - 11],
    [bossX, bottomDepth - 11],
  ];

  for (const [cx, cy] of corners) {
    const boss = drawCircle(4)
      .translate(cx, cy)
      .sketchOnPlane("XY", 0)
      .extrude(12);
    topShell = topShell.fuse(boss);

    const insertHole = drawCircle(1.6) // 3.2 mm bore for M2.5 brass inserts
      .translate(cx, cy)
      .sketchOnPlane("XY", -1)
      .extrude(11);
    topShell = topShell.cut(insertHole);
  }
  const cutFront = (shape2D, depthIntoWall = 8) =>
    shape2D
      .sketchOnPlane("XY", -depthIntoWall)
      .extrude(depthIntoWall + 4)
      .rotate(frontAngle, [0, 0, 0], [1, 0, 0]);

  topShell = topShell
    
    .cut(
      cutFront(
        drawRectangle(CONFIG.screenW, CONFIG.screenH).translate(
          CONFIG.screenX,
          CONFIG.screenS
        )
      )
    )
    .cut(
      cutFront(
        drawRectangle(CONFIG.oledRecessW, CONFIG.oledRecessH).translate(
          CONFIG.oledX,
          CONFIG.oledS
        ),
        0.8
      )
    )
    .cut(
      cutFront(
        drawRectangle(CONFIG.oledW, CONFIG.oledH).translate(
          CONFIG.oledX,
          CONFIG.oledS
        )
      )
    )
    .cut(
      cutFront(
        drawCircle(CONFIG.knobDia / 2).translate(
          CONFIG.knobX,
          CONFIG.controlRowS
        )
      )
    );
  for (const sx of CONFIG.switchXs) {
    topShell = topShell.cut(
      cutFront(
        drawRectangle(CONFIG.switchSize, CONFIG.switchSize).translate(
          sx,
          CONFIG.controlRowS
        )
      )
    );
  }
  const cutRear = (w, h, xPos, zHeight = 18) =>
    drawRectangle(w, h)
      .translate(xPos, zHeight)
      .sketchOnPlane("XY", -14)
      .extrude(28)
      .rotate(90, [0, 0, 0], [1, 0, 0])
      .translate(0, bottomDepth, 0);

  const rearPorts = [
    [24, 12, 95],   // Wide left port (HDMI)
    [26, 6, 45],    // Slim slot 1 (USB-C / vent)
    [26, 6, 0],     // Slim slot 2
    [26, 6, -45],   // Slim slot 3
    [14, 14, -95],  // Square right port (RP2040 USB-C)
  ];

  for (const [pw, ph, px] of rearPorts) {
    topShell = topShell.cut(cutRear(pw, ph, px));
  }
  const lidZ = -18;
  let bottomPlate = drawRectangle(width, bottomDepth)
    .translate(0, bottomDepth / 2)
    .sketchOnPlane("XY", lidZ)
    .extrude(wall);

  for (const [cx, cy] of corners) {
    const screwHole = drawCircle(1.4) // 2.8 mm M2.5 screw clearance
      .translate(cx, cy)
      .sketchOnPlane("XY", lidZ - 1)
      .extrude(wall + 2);
    bottomPlate = bottomPlate.cut(screwHole);
  }

  return [
    { shape: topShell, name: "enclosure_top", color: "#c04b38" },
    { shape: bottomPlate, name: "enclosure_bottom", color: "#2d3748" },
  ];
};