import { toWorld } from "../../core/vehicle.js";

// Đèn ngã tư: pha theo thời gian và vị trí cột (bên phải vạch dừng)
const lightPhase = (t, axis) => { const u = (t + (axis ? 18 : 0)) % 36; return u < 15 ? "g" : u < 18 ? "y" : "r"; };
function courseLights(L) {
  return ["x1","x2","x3","x4"].map(k => {
    const s = L.stops[k], [x, y] = toWorld(s, 0, L.half + 0.8);
    return { x, y, axis:s.axis, h:s.h };
  });
}

export { lightPhase, courseLights };
