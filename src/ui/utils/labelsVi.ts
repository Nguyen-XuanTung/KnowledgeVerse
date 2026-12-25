export const EPISTEMIC_LABELS_VI: Record<string, string> = {
  established: 'Kiến thức đã xác lập',
  bounded_study: 'Nghiên cứu có giới hạn',
  simplified_model: 'Mô hình đơn giản hóa',
  hypothesis: 'Giả thuyết khoa học',
  academic_perspective: 'Quan điểm học thuật',
  debated: 'Còn tranh luận khoa học',
  insufficient_evidence: 'Thiếu bằng chứng',
  outdated: 'Thông tin đã lỗi thời',
};

export const VERIFICATION_STATUS_VI: Record<string, string> = {
  draft: 'Bản nháp',
  source_checked: 'Đã đối chiếu nguồn',
  cross_checked: 'Đã kiểm chứng chéo',
  automated_reviewed: 'Đã kiểm định tự động',
  human_reviewed: 'Đã thẩm định bởi người duyệt',
  needs_update: 'Cần cập nhật',
  disputed: 'Đang tranh luận',
  withdrawn: 'Đã rút lại',
};

export const DIFFICULTY_VI: Record<string, string> = {
  discovery: 'Cấp 1: Khám phá',
  mechanism: 'Cấp 2: Hiểu bản chất',
  deep: 'Cấp 3: Chuyên sâu',
};

export const QUIZ_FORMAT_VI: Record<string, string> = {
  multiple_choice: 'Trắc nghiệm',
  true_false: 'Đúng hoặc sai',
  matching: 'Ghép cặp',
  fill_blank: 'Điền khái niệm',
  ordering: 'Sắp xếp thứ tự',
  chart_reading: 'Đọc biểu đồ',
  map_reading: 'Đọc bản đồ',
  image_identification: 'Nhận diện hình ảnh',
  simulation_prediction: 'Dự đoán mô phỏng',
  phenomenon_explanation: 'Giải thích hiện tượng',
  application: 'Câu hỏi vận dụng',
};

export const QUIZ_SKILL_VI: Record<string, string> = {
  recognition: 'Nhận diện',
  mechanism: 'Hiểu cơ chế',
  application: 'Vận dụng',
  interpretation: 'Đọc dữ liệu',
  critique: 'Tư duy phản biện',
};

export const SUPPORT_LEVEL_VI: Record<string, string> = {
  strong_partial_evidence: 'Có bằng chứng thực nghiệm một phần',
  speculative_model: 'Mô hình lý thuyết mở',
  philosophical_framework: 'Khung lập luận triết học',
  active_debate: 'Đang tranh luận tích cực',
};

export const FEASIBILITY_LABELS_VI: Record<string, string> = {
  A: 'Loại A: Có thể xảy ra về mặt vật lý',
  B: 'Loại B: Khả thi lý thuyết, vượt giới hạn kỹ thuật',
  C: 'Loại C: Thí nghiệm tư tưởng giả định thay quy luật',
  D: 'Loại D: Khoa học hiện tại chưa đủ dữ liệu',
  E: 'Loại E: Kịch bản kinh tế, xã hội hoặc lịch sử phản thực tế',
};

export const PARAMETER_BASIS_VI: Record<string, string> = {
  measured: 'Số liệu đo thực tế',
  statistical: 'Dữ liệu thống kê',
  assumed: 'Giả định minh họa',
  derived: 'Giá trị suy ra',
};

export const KNOWLEDGE_RELATION_VI: Record<string, string> = {
  prerequisite_foundation: 'Kiến thức nền',
  explains_mechanism: 'Giải thích cơ chế',
  applies_principle: 'Áp dụng nguyên lý',
  contrasts_case: 'So sánh đối chiếu',
  analogous_hypothesis: 'Giả định tương tự',
};

export function labelVi(map: Record<string, string>, key: string): string {
  return map[key] ?? key;
}

export const LICENSE_LABELS_VI: Record<string, string> = {
  public_domain: 'phạm vi công cộng',
  cc0: 'CC0',
  cc_by: 'CC BY',
  cc_by_sa: 'CC BY-SA',
};

/** Many attributions already name the licence; the figure credit then leaves out its own label. */
export function attributionNamesLicense(attribution: string): boolean {
  return /\bCC(?:0|\b)|public domain/i.test(attribution);
}
