// camera.js — Ma trận Camera 2D (Zoom, Pan, biến đổi tọa độ World <-> Screen, ResizeObserver & DPR)

export class GocNhin {
  constructor(khungVe, hamKhiDoiKichThuoc = null) {
    this.khungVe = khungVe;
    this.hamKhiDoiKichThuoc = hamKhiDoiKichThuoc;

    this.scale = 1.0;
    this.tiLeNhoNhat = 0.2;
    this.maxScale = 4.5;
    this.offsetX = 60;
    this.offsetY = 40;

    this.chieuRongVungHienThi = 800;
    this.chieuCaoVungHienThi = 600;
    this.dpr = window.devicePixelRatio || 1;

    this.khoiTaoTheoDoiKichThuoc();
  }

  khoiTaoTheoDoiKichThuoc() {
    const parent = this.khungVe.parentElement || this.khungVe;
    this.resizeObserver = new ResizeObserver(() => {
      this.dongBoKichThuocKhungVe();
      if (this.hamKhiDoiKichThuoc) this.hamKhiDoiKichThuoc();
    });
    this.resizeObserver.observe(parent);
    window.addEventListener('resize', () => {
      this.dongBoKichThuocKhungVe();
      if (this.hamKhiDoiKichThuoc) this.hamKhiDoiKichThuoc();
    });
    this.dongBoKichThuocKhungVe();
  }

  dongBoKichThuocKhungVe() {
    const parent = this.khungVe.parentElement || this.khungVe;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(100, Math.floor(rect.width));
    const h = Math.max(100, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;

    if (w !== this.chieuRongVungHienThi || h !== this.chieuCaoVungHienThi || dpr !== this.dpr) {
      this.chieuRongVungHienThi = w;
      this.chieuCaoVungHienThi = h;
      this.dpr = dpr;
      this.khungVe.width = Math.round(w * dpr);
      this.khungVe.height = Math.round(h * dpr);
      this.khungVe.style.width = `${w}px`;
      this.khungVe.style.height = `${h}px`;
    }
  }

  doiToaDoTheGioiSangManHinh(wx, wy) {
    return {
      x: wx * this.scale + this.offsetX,
      y: wy * this.scale + this.offsetY,
    };
  }

  doiToaDoManHinhSangTheGioi(sx, sy) {
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale,
    };
  }

  // Tính biên thế giới từ ma trận nghịch đảo Camera — bảo đảm lưới phủ kín 100% diện tích khung nhìn
  layGioiHanTheGioi() {
    const gocTrenTrai = this.doiToaDoManHinhSangTheGioi(0, 0);
    const gocDuoiPhai = this.doiToaDoManHinhSangTheGioi(this.chieuRongVungHienThi, this.chieuCaoVungHienThi);
    return {
      bienTraiTheGioi: gocTrenTrai.x,
      bienTrenTheGioi: gocTrenTrai.y,
      bienPhaiTheGioi: gocDuoiPhai.x,
      bienDuoiTheGioi: gocDuoiPhai.y,
      width: gocDuoiPhai.x - gocTrenTrai.x,
      height: gocDuoiPhai.y - gocTrenTrai.y,
    };
  }

  phongToTaiViTri(toaDoManHinhX, toaDoManHinhY, heSoPhongTo) {
    const toaDoTheGioiTruoc = this.doiToaDoManHinhSangTheGioi(toaDoManHinhX, toaDoManHinhY);
    const tiLeTiepTheo = Math.max(this.tiLeNhoNhat, Math.min(this.maxScale, this.scale * heSoPhongTo));
    this.scale = tiLeTiepTheo;
    this.offsetX = toaDoManHinhX - toaDoTheGioiTruoc.x * this.scale;
    this.offsetY = toaDoManHinhY - toaDoTheGioiTruoc.y * this.scale;
  }

  datTiLePhong(phanTram) {
    const cx = this.chieuRongVungHienThi * 0.5;
    const cy = this.chieuCaoVungHienThi * 0.5;
    const dich = Math.max(this.tiLeNhoNhat, Math.min(this.maxScale, phanTram / 100));
    this.phongToTaiViTri(cx, cy, dich / this.scale);
  }

  dichChuyenManHinh(dxManHinh, dyManHinh) {
    this.offsetX += dxManHinh;
    this.offsetY += dyManHinh;
  }

  canKhungTheoCacDinh(danhSachDinh, leDemPx = 90) {
    this.dongBoKichThuocKhungVe();
    if (!danhSachDinh || danhSachDinh.length === 0) {
      this.scale = 1.0;
      this.offsetX = 80;
      this.offsetY = 60;
      return;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of danhSachDinh) {
      if (n.x < minX) minX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.x > maxX) maxX = n.x;
      if (n.y > maxY) maxY = n.y;
    }

    const chieuRongVung = Math.max(120, maxX - minX);
    const chieuCaoVung = Math.max(120, maxY - minY);
    const chieuRongKhaDung = Math.max(200, this.chieuRongVungHienThi - leDemPx * 2);
    const chieuCaoKhaDung = Math.max(180, this.chieuCaoVungHienThi - leDemPx * 2);

    const tiLeTiepTheo = Math.max(this.tiLeNhoNhat, Math.min(1.6, Math.min(chieuRongKhaDung / chieuRongVung, chieuCaoKhaDung / chieuCaoVung)));
    this.scale = tiLeTiepTheo;

    const tamX = (minX + maxX) * 0.5;
    const tamY = (minY + maxY) * 0.5;
    this.offsetX = this.chieuRongVungHienThi * 0.5 - tamX * this.scale;
    this.offsetY = this.chieuCaoVungHienThi * 0.5 - tamY * this.scale;
  }
}
