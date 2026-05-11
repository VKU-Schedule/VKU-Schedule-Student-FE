/**
 * Mapping 11 giá trị aspect sang nhãn tiếng Việt
 */
export const ASPECT_LABELS = {
  ky_nang_giang_day: 'Kỹ năng giảng dạy',
  kinh_nghiem: 'Kinh nghiệm',
  hanh_vi: 'Hành vi',
  bai_tap: 'Bài tập',
  cham_diem: 'Chấm điểm',
  cung_cap_tai_lieu: 'Cung cấp tài liệu',
  kien_thuc: 'Kiến thức',
  chuong_trinh_hoc: 'Chương trình học',
  thiet_bi_day_hoc: 'Thiết bị dạy học',
  de_xuat: 'Đề xuất',
  noi_chung: 'Nói chung',
}

/**
 * Mapping sentiment sang Ant Design color token
 * - positive → success (xanh lá)
 * - negative → error (đỏ)
 * - neutral  → default (xám)
 */
export const SENTIMENT_COLORS = {
  positive: 'success',
  negative: 'error',
  neutral: 'default',
}

/**
 * Mapping sentiment sang màu hex để dùng trong style trực tiếp
 */
export const SENTIMENT_HEX_COLORS = {
  positive: '#52c41a',
  negative: '#ff4d4f',
  neutral: '#8c8c8c',
}

/**
 * Mapping sentiment sang nhãn tiếng Việt
 */
export const SENTIMENT_LABELS = {
  positive: 'Tích cực',
  negative: 'Tiêu cực',
  neutral: 'Trung lập',
}
