# Báo cáo kiểm thử 60 phòng thí nghiệm tương tác

Số liệu phân loại được tính trực tiếp từ `SIMULATION_CATALOG` thông qua `scripts/lib/corpusStats.ts`.

- Tổng số mô phỏng hoạt động: 60
- Mô hình định lượng có phương trình: 54
- Mô hình minh họa cơ chế: 6
- Kiểm tra trường hợp chuẩn trong Vitest (`tests/unit/simulations.test.ts`): Định luật Ohm, Giãn nở thời gian tương đối tính (v = 0,866c), Phản xạ toàn phần Snell, Nghịch lý sinh nhật (n = 23 đạt 50,73% và lặp lại đúng theo random seed), Lãi kép, Phương trình trao đổi MV = PY, Hệ nhị phân 8-bit, Cổng logic XOR.
- Thời gian tính toán trung bình mỗi khung hình: 0.0426 ms (tối đa 1.083 ms).
