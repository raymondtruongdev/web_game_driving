// Trạng thái phiên chơi hiện tại, dùng chung cho mọi module (đọc trực tiếp, đổi bằng setSession)
let level, car, G;
function setSession(l, c, g) { level = l; car = c; G = g; }
const keys = {};
// project: đổi điểm trong hệ xe ra toạ độ trên khung lái (do renderer cung cấp)
// camBig: hình camera lùi đang phóng to
const view = { overview:false, project:null, camBig:true };

export { level, car, G, setSession, keys, view };
