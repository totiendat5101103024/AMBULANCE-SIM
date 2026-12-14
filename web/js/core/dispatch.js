// dispatch.js — Mô hình trình bày (presentation-only) cho Greedy Dispatch một lượt.
//
// Tệp này KHÔNG tính toán thuật toán. Phân công trạm → tai nạn, số xe và tuyến
// đường đều do C++/WASM trả về. JavaScript chỉ:
//   - giữ danh sách xe để vẽ,
//   - nội suy vị trí xe trên tuyến C++ đã trả,
//   - ghi nhận nạn nhân được cứu ngay khi xe tới hiện trường;
//   - đưa xe về đúng bệnh viện gốc và chỉ mở lại xe khi xe đã về tới nơi.
//
// Mỗi xe đi từ bệnh viện gốc -> hiện trường -> trở về chính bệnh viện đó.

export const SO_XE_TOI_DA_MOI_TRAM = 2;

export const TRANG_THAI_TAI_NAN = {
  DANG_HOAT_DONG: 'dangHoatDong',
  DA_GIAI_QUYET: 'daGiaiQuyet',
};

export const GIAI_DOAN_XE = {
  SAN_SANG: 'sanSang',
  DANG_DEN_HIEN_TRUONG: 'dangDenHienTruong',
  TAI_HIEN_TRUONG: 'taiHienTruong',
  DANG_QUAY_VE: 'dangQuayVe',
};

export const THOI_GIAN_TAI_HIEN_TRUONG_PHUT = 0.35;

export function taoTaiNan(maDinh, tongSoBenhNhan = 1) {
  const tong = Math.max(1, Math.round(tongSoBenhNhan));
  return dongBoThongSoTaiNan({
    maDinh,
    tongSoBenhNhan: tong,
    soBenhNhanDaCuu: 0,
    soBenhNhanDaPhanCong: 0,
    soBenhNhanConLai: tong,
    soBenhNhanDangCho: tong,
    trangThai: TRANG_THAI_TAI_NAN.DANG_HOAT_DONG,
  });
}

export function dongBoThongSoTaiNan(taiNan) {
  taiNan.tongSoBenhNhan = Math.max(1, Math.round(taiNan.tongSoBenhNhan || 1));
  taiNan.soBenhNhanDaCuu = Math.max(0, Math.min(taiNan.tongSoBenhNhan, Math.round(taiNan.soBenhNhanDaCuu || 0)));
  taiNan.soBenhNhanDaPhanCong = Math.max(
    0,
    Math.min(taiNan.tongSoBenhNhan - taiNan.soBenhNhanDaCuu, Math.round(taiNan.soBenhNhanDaPhanCong || 0))
  );
  taiNan.soBenhNhanConLai = Math.max(0, taiNan.tongSoBenhNhan - taiNan.soBenhNhanDaCuu);
  taiNan.soBenhNhanDangCho = Math.max(0, taiNan.tongSoBenhNhan - taiNan.soBenhNhanDaCuu - taiNan.soBenhNhanDaPhanCong);
  taiNan.trangThai = taiNan.soBenhNhanConLai === 0 ? TRANG_THAI_TAI_NAN.DA_GIAI_QUYET : TRANG_THAI_TAI_NAN.DANG_HOAT_DONG;
  return taiNan;
}

export function taoMaXeCuuThuong(soThuTu) {
  return `AMB-${String(soThuTu).padStart(2, '0')}`;
}

export function nhanTrangThaiXeTiengViet(giaiDoan, nhiemVuHoanTat = false) {
  switch (giaiDoan) {
    case GIAI_DOAN_XE.SAN_SANG:
      return 'Sẵn sàng';
    case GIAI_DOAN_XE.DANG_DEN_HIEN_TRUONG:
      return 'Đang đến hiện trường';
    case GIAI_DOAN_XE.TAI_HIEN_TRUONG:
      return 'Đang tiếp nhận bệnh nhân';
    case GIAI_DOAN_XE.DANG_QUAY_VE:
      return 'Đang đưa bệnh nhân về bệnh viện';
    default:
      return 'Sẵn sàng';
  }
}

export function tinhLaiSoXeSanSangCuaTram(danhSachTram, doiXe) {
  for (const tram of danhSachTram) {
    tram.available = doiXe.filter(
      (xe) => xe.maTramGoc === tram.maDinh && xe.giaiDoan === GIAI_DOAN_XE.SAN_SANG
    ).length;
  }
}

export function taoDoiXeTuDanhSachTram(danhSachTram, doThi) {
  const sorted = [...danhSachTram].sort((a, b) => a.number - b.number);
  const doiXe = [];
  let soThuTu = 1;

  for (const st of sorted) {
    const dinh = doThi.dinh(st.maDinh);
    const pos = dinh ? { x: dinh.x, y: dinh.y } : { x: 0, y: 0 };
    const cap = Math.max(1, Math.min(SO_XE_TOI_DA_MOI_TRAM, st.sucChua));
    for (let slot = 1; slot <= cap; slot += 1) {
      doiXe.push({
        id: taoMaXeCuuThuong(soThuTu++),
        maTramGoc: st.maDinh,
        soThuTuTramGoc: st.number,
        maHienThiTramGoc: `S${st.number}`,
        maTramHienTai: st.maDinh,
        soThuTuTramHienTai: st.number,
        maHienThiTramHienTai: `S${st.number}`,
        chiSoXeTrongTram: slot,
        giaiDoan: GIAI_DOAN_XE.SAN_SANG,
        luotDieuPhoi: 0,
        soChuyenDaHoanTat: 0,
        dangChoBenhNhan: false,
        sanSangQuayVe: false,
        maDinhTaiNanDich: null,
        nhanTaiNanDich: '',
        taiNanDich: null,
        loTrinhDangChay: null,
        thoiDiemBatDauLoTrinhPhut: 0,
        thoiGianDaDiPhut: 0,
        thoiGianTaiHienTruongPhut: 0,
        daGhiNhanTiepNhanBenhNhan: false,
        daGhiNhanCuuBenhNhan: false,
        nhiemVuHoanTat: false,
        x: pos.x,
        y: pos.y,
        gocNghieng: 0,
      });
    }
  }
  return doiXe;
}

// Áp dụng kế hoạch C++ trả về lên đội xe để hiển thị. Không đổi phân công,
// không đổi station availability (phần đó lấy từ stationUpdates của C++).
export function apDungKeHoachDieuPhoi({ doiXe, danhSachLoTrinh }) {
  const assigned = [];

  for (const loTrinh of danhSachLoTrinh) {
    const xe = doiXe.find((item) =>
      item.giaiDoan === GIAI_DOAN_XE.SAN_SANG && item.maTramGoc === loTrinh.maTram
    );
    if (!xe) continue;

    xe.giaiDoan = GIAI_DOAN_XE.DANG_DEN_HIEN_TRUONG;
    xe.luotDieuPhoi = 1;
    xe.loTrinhDangChay = loTrinh.duongDi;
    xe.thoiGianDaDiPhut = 0;
    xe.thoiGianTaiHienTruongPhut = 0;
    xe.daGhiNhanTiepNhanBenhNhan = false;
    xe.daGhiNhanCuuBenhNhan = false;
    xe.nhiemVuHoanTat = false;
    xe.sanSangQuayVe = false;
    xe.maDinhTaiNanDich = loTrinh.maDinhTaiNan;
    xe.nhanTaiNanDich = loTrinh.taiNan?.label || `Đỉnh ${loTrinh.maDinhTaiNan}`;
    xe.taiNanDich = loTrinh.taiNan || null;
    xe.soBenhNhanDuKienCuu = 1;
    assigned.push(xe);
  }

  return assigned;
}

export function layViTriXeTrenLoTrinh(loTrinh, thoiGianDaTroiPhut) {
  if (!loTrinh || !loTrinh.duongDi || loTrinh.duongDi.length === 0) return null;
  if (!loTrinh.legs || loTrinh.legs.length === 0) {
    const pt = loTrinh.duongDi[loTrinh.duongDi.length - 1];
    return { x: pt.x, y: pt.y, gocNghieng: 0, finished: true, chiSoChang: 0 };
  }

  const duongGhepMau = (danhSachDiem, ratio) => {
    if (!danhSachDiem || danhSachDiem.length < 2) return null;
    const lengths = [];
    let tong = 0;
    for (let i = 1; i < danhSachDiem.length; i += 1) {
      const length = Math.hypot(danhSachDiem[i].x - danhSachDiem[i - 1].x, danhSachDiem[i].y - danhSachDiem[i - 1].y);
      lengths.push(length);
      tong += length;
    }
    if (tong <= 1e-9) {
      return { x: danhSachDiem[0].x, y: danhSachDiem[0].y, gocNghieng: 0 };
    }
    let dich = tong * Math.max(0, Math.min(1, ratio));
    for (let i = 0; i < lengths.length; i += 1) {
      const length = lengths[i];
      if (dich <= length || i === lengths.length - 1) {
        const t = length > 1e-9 ? Math.max(0, Math.min(1, dich / length)) : 1;
        const a = danhSachDiem[i];
        const b = danhSachDiem[i + 1];
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          gocNghieng: Math.atan2(b.y - a.y, b.x - a.x),
        };
      }
      dich -= length;
    }
    return null;
  };

  for (let i = 0; i < loTrinh.legs.length; i += 1) {
    const leg = loTrinh.legs[i];
    const thoiGianBatDau = leg.tongThoiGianPhutTichLuy - leg.timeMin;
    if (thoiGianDaTroiPhut <= leg.tongThoiGianPhutTichLuy) {
      const ratio = leg.timeMin > 1e-9
        ? Math.max(0, Math.min(1, (thoiGianDaTroiPhut - thoiGianBatDau) / leg.timeMin))
        : 1;
      const danhSachDiem = leg.geometry || [leg.toaDoDau, leg.toaDoCuoi];
      const banDoMau = duongGhepMau(danhSachDiem, ratio);
      if (banDoMau) return { ...banDoMau, finished: false, chiSoChang: i };
    }
  }

  const changCuoi = loTrinh.legs[loTrinh.legs.length - 1];
  const danhSachDiem = changCuoi.geometry || [changCuoi.toaDoDau, changCuoi.toaDoCuoi];
  const end = danhSachDiem[danhSachDiem.length - 1];
  const before = danhSachDiem[Math.max(0, danhSachDiem.length - 2)];
  return {
    x: end.x,
    y: end.y,
    gocNghieng: Math.atan2(end.y - before.y, end.x - before.x),
    finished: true,
    chiSoChang: loTrinh.legs.length - 1,
  };
}

// Đồ thị hiện tại là vô hướng, nên đường về bệnh viện dùng lại đúng tuyến đã đi
// nhưng đảo ngược thứ tự các điểm và các đoạn đường.
export function daoNguocLoTrinh(loTrinh) {
  if (!loTrinh) return null;

  const cacChangDaDaoNguoc = [];
  let tongThoiGianPhutTichLuy = 0;
  const legs = loTrinh.legs || [];

  for (let index = legs.length - 1; index >= 0; index -= 1) {
    const leg = legs[index];
    const hinhHocBanDau = leg.geometry || [leg.toaDoDau, leg.toaDoCuoi];
    const geometry = [...hinhHocBanDau].reverse();
    tongThoiGianPhutTichLuy += leg.timeMin;
    cacChangDaDaoNguoc.push({
      ...leg,
      tongThoiGianPhutTichLuy,
      geometry,
      toaDoDau: geometry[0],
      toaDoCuoi: geometry[geometry.length - 1],
    });
  }

  return {
    ...loTrinh,
    nodes: [...(loTrinh.nodes || [])].reverse(),
    edges: [...(loTrinh.edges || [])].reverse(),
    duongDi: [...(loTrinh.duongDi || [])].reverse(),
    legs: cacChangDaDaoNguoc,
    geometryPath: [...(loTrinh.geometryPath || [])].reverse(),
  };
}

function tinhThoiGianLoTrinhPhut(loTrinh) {
  if (!loTrinh || !loTrinh.legs || loTrinh.legs.length === 0) return 0;
  return loTrinh.legs[loTrinh.legs.length - 1].tongThoiGianPhutTichLuy;
}

// Vòng lặp animation thuần trình bày. Không gọi Dijkstra, không phân công lại.
export function capNhatKhungMoPhongMotLuot(buocThoiGianMoPhongPhut, { doiXe, danhSachTaiNan, danhSachTram, moPhong }) {
  moPhong.timeMin += buocThoiGianMoPhongPhut;
  const events = [];

  for (const xe of doiXe) {
    if ((xe.giaiDoan === GIAI_DOAN_XE.DANG_DEN_HIEN_TRUONG ||
         xe.giaiDoan === GIAI_DOAN_XE.DANG_QUAY_VE) && xe.loTrinhDangChay) {
      xe.thoiGianDaDiPhut += buocThoiGianMoPhongPhut;
      const tongPhut = tinhThoiGianLoTrinhPhut(xe.loTrinhDangChay);
      const banDoMau = layViTriXeTrenLoTrinh(xe.loTrinhDangChay, xe.thoiGianDaDiPhut);
      if (banDoMau) {
        xe.x = banDoMau.x;
        xe.y = banDoMau.y;
        xe.gocNghieng = banDoMau.gocNghieng;
      }

      if (xe.thoiGianDaDiPhut >= tongPhut) {
        xe.x = banDoMau?.x ?? xe.x;
        xe.y = banDoMau?.y ?? xe.y;
        const soBenhNhan = xe.soBenhNhanDuKienCuu || 1;

        if (xe.giaiDoan === GIAI_DOAN_XE.DANG_DEN_HIEN_TRUONG) {
          xe.giaiDoan = GIAI_DOAN_XE.TAI_HIEN_TRUONG;
          xe.thoiGianTaiHienTruongPhut = 0;

          // Ghi nhan da cuu ngay khi xe toi hien truong, chi ghi mot lan.
          if (!xe.daGhiNhanCuuBenhNhan) {
            const taiNan = xe.taiNanDich;

            if (taiNan) {
              taiNan.soBenhNhanDaCuu = Math.min(
                taiNan.tongSoBenhNhan,
                taiNan.soBenhNhanDaCuu + soBenhNhan
              );
              taiNan.soBenhNhanDaPhanCong = Math.max(
                0,
                taiNan.soBenhNhanDaPhanCong - soBenhNhan
              );
              dongBoThongSoTaiNan(taiNan);
            }

            moPhong.tongSoBenhNhanDaCuu += soBenhNhan;
            xe.daGhiNhanCuuBenhNhan = true;
          }

          events.push({
            type: 'vehicle_arrived',
            thongBao: `🚑 ${xe.id} đã tới ${xe.nhanTaiNanDich || 'hiện trường'}; đã ghi nhận cứu bệnh nhân.`,
          });
        } else {
          // Xe chi duoc tinh la san sang khi da quay ve benh vien goc.
          xe.soChuyenDaHoanTat += 1;
          xe.maTramHienTai = xe.maTramGoc;
          xe.soThuTuTramHienTai = xe.soThuTuTramGoc;
          xe.maHienThiTramHienTai = xe.maHienThiTramGoc;
          xe.dangChoBenhNhan = false;
          xe.sanSangQuayVe = false;
          xe.nhiemVuHoanTat = true;
          xe.giaiDoan = GIAI_DOAN_XE.SAN_SANG;
          xe.loTrinhDangChay = null;
          xe.thoiGianDaDiPhut = 0;
          xe.thoiGianTaiHienTruongPhut = 0;
          xe.maDinhTaiNanDich = null;
          xe.nhanTaiNanDich = '';
          xe.taiNanDich = null;

          if (danhSachTram) tinhLaiSoXeSanSangCuaTram(danhSachTram, doiXe);
          events.push({
            type: 'rescue_complete',
            thongBao: `✅ ${xe.id} đã đưa ${soBenhNhan} bệnh nhân về bệnh viện gốc S${xe.soThuTuTramGoc} và trở lại sẵn sàng.`,
          });
        }
      }
      continue;
    }

    if (xe.giaiDoan === GIAI_DOAN_XE.TAI_HIEN_TRUONG && !xe.daGhiNhanTiepNhanBenhNhan) {
      xe.thoiGianTaiHienTruongPhut += buocThoiGianMoPhongPhut;
      if (xe.thoiGianTaiHienTruongPhut >= THOI_GIAN_TAI_HIEN_TRUONG_PHUT) {
        xe.daGhiNhanTiepNhanBenhNhan = true;
        xe.dangChoBenhNhan = true;
        xe.nhiemVuHoanTat = false;
        xe.loTrinhDangChay = daoNguocLoTrinh(xe.loTrinhDangChay);
        xe.thoiGianDaDiPhut = 0;
        xe.giaiDoan = GIAI_DOAN_XE.DANG_QUAY_VE;
        events.push({
          type: 'patient_loaded',
          thongBao: `🩺 ${xe.id} đã tiếp nhận ${xe.soBenhNhanDuKienCuu || 1} bệnh nhân; đang đưa về bệnh viện gốc S${xe.soThuTuTramGoc}.`,
        });
      }
    }
  }

  const coXeDangHoatDong = doiXe.some((xe) => xe.giaiDoan !== GIAI_DOAN_XE.SAN_SANG);
  if (!moPhong.hoanTat && !coXeDangHoatDong) {
    moPhong.hoanTat = true;
    moPhong.dangChay = false;
    moPhong.thoiDiemKetThucCuuPhut = moPhong.timeMin;
    const soBenhNhanDangCho = danhSachTaiNan.reduce((tong, taiNan) => {
      dongBoThongSoTaiNan(taiNan);
      return tong + taiNan.soBenhNhanDangCho;
    }, 0);
    const thongBaoDangCho = soBenhNhanDangCho > 0
      ? ` Còn ${soBenhNhanDangCho} bệnh nhân chưa được xe tiếp nhận.`
      : '';
    events.push({
      type: 'mission_complete',
      thongBao: `🏁 Các xe đã trở về bệnh viện gốc sau ${moPhong.timeMin.toFixed(2)} phút mô phỏng.${thongBaoDangCho}`,
    });
  }

  return events;
}
