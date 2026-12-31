// Trạng thái phiên chơi hiện tại, dùng chung cho mọi module (đọc trực tiếp, đổi bằng setSession)
let level, car, G;
function setSession(l, c, g) { level = l; car = c; G = g; }
const keys = {};
// project: đổi điểm trong hệ xe ra toạ độ trên khung lái (do renderer cung cấp)
// guide: cửa sổ Hướng dẫn đang mở, game tạm dừng
// shut: ô gương hông nào đang tắt (chỉ dùng trên cảm ứng)
// camBig: hình camera lùi đang phóng to
const view = { overview:false, project:null, camBig:true, guide:false, shut:{ mL:false, mR:false } };

export { level, car, G, setSession, keys, view };
