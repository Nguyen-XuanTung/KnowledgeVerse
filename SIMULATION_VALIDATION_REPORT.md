# Báo cáo kiểm thử 160 phòng thí nghiệm tương tác

Số liệu phân loại được tính trực tiếp từ `SIMULATION_CATALOG` thông qua `scripts/lib/corpusStats.ts`.

- Tổng số mô phỏng hoạt động: 160 (60 phòng thí nghiệm nền + 100 mô phỏng mới cho What If?)
- Mô hình định lượng có phương trình: 152
- Mô hình minh họa cơ chế: 8
- Ma trận kiểm chứng biên tham số (mặc định, tối thiểu, tối đa) cho toàn bộ 160 mô phỏng: `docs/audit/simulation-validation-matrix.json` (160/160 đạt).
- Kiểm tra trường hợp chuẩn trong Vitest (`tests/unit/simulations.test.ts`): Con lắc phi tuyến RK4 (`sim-09`), Khối khí quyển Kasten-Young & tán xạ Rayleigh (`sim-13`), Điểm sôi Clausius-Clapeyron (`sim-22`), Tuần hoàn nhiệt muối Stommel (`sim-33`), Lý thuyết trò chơi Tit-for-Tat (`sim-45`), Mạng MLP giải XOR (`sim-58`), Định luật Ohm (`sim-15`), Giãn nở thời gian (`sim-06`), Định luật Snell (`sim-12`), Nghịch lý sinh nhật (`sim-36`), Lãi kép (`sim-47`), MV = PY (`sim-48`), Hệ nhị phân (`sim-53`), Cổng logic (`sim-52`) cùng các mô hình What If? (`sim-wi-01`, `sim-wi-06`, `sim-wi-17`, `sim-wi-20`, `sim-wi-21`).
- Thời gian tính toán trung bình mỗi khung hình: 0.0362 ms (tối đa 0.7625 ms).
