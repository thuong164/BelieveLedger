# BelieveLedger — Stage Production (Self-Hosted Infrastructure)

Cẩm nang triển khai và vận hành hạ tầng môi trường **Production / Pilot Ngân hàng**:
- **Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 & Nghị định 13/2023/NĐ-CP:** toàn bộ dữ liệu (tài chính, CCCD, sao kê, hóa đơn) lưu trữ trên máy chủ trong lãnh thổ Việt Nam (Data Residency).
- **Thông tư 64/2024/TT-NHNN:** DB/MinIO không expose port công khai, mã hóa at-rest theo cấu hình ổ đĩa của hạ tầng, TLS tại tầng proxy/ingress phía trước gateway này.
- **Vận hành:** auto-scaling qua HPA (K8s), self-healing qua health probes, rolling update không gián đoạn (`maxUnavailable: 0`).

---

## 1. Hai Lựa Chọn Triển Khai

### Lựa Chọn A: Docker Compose Hardened (Dành cho VPS / Máy chủ vật lý độc lập)
* **Phù hợp:** Giai đoạn Pilot thử nghiệm với 1-3 đối tác Ngân hàng.
* **Cấu hình:** `infra/stage_production/docker-compose.prod.yml`
* **Quy trình triển khai:**
  ```bash
  cd infra/stage_production
  cp .env.production.example .env.production
  # Điền mật khẩu mạnh cho POSTGRES_PASSWORD và JWT_SECRET_KEY
  docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
  ```
* **Cơ chế Edge Gateway:** Toàn bộ lưu lượng truy cập đi qua cổng `gateway` (Nginx) với Rate Limiting cho `/api/v1/auth/` (5 r/s, burst 10) và các endpoint API còn lại (30 r/s, burst 50). Cổng database 5432 và MinIO không được publish ra ngoài — chỉ truy cập được từ mạng nội bộ `believeledger_prod_net`.
* **TLS:** `nginx/default.conf` hiện chỉ listen cổng 80. TLS chấm dứt tại hạ tầng phía trước (load balancer nhà cung cấp VPS / reverse proxy riêng), hoặc bổ sung `listen 443 ssl` + mount `./nginx/certs` (thư mục này chưa có trong repo) trực tiếp vào gateway.

### Lựa Chọn B: Kubernetes Multi-Node Cluster (Dành cho Cụm Doanh Nghiệp Lớn)
* **Phù hợp:** Vận hành thương mại quy mô hàng triệu hộ kinh doanh trên Viettel IDC / FPT Cloud / VNPT Cloud / K3s / OpenShift.
* **Cấu hình manifests:** `infra/stage_production/k8s/`
* **Quy trình triển khai:**
  ```bash
  # 1. Khởi tạo namespace và secrets
  kubectl apply -f k8s/namespace.yaml
  kubectl apply -f k8s/configmap.yaml
  # Tạo secret thật từ template secrets.example.yaml
  kubectl apply -f k8s/secrets.yaml

  # 2. Triển khai backend & frontend
  kubectl apply -f k8s/backend-deployment.yaml
  kubectl apply -f k8s/frontend-deployment.yaml

  # 3. Kích hoạt Auto-Scaling & An toàn mạng
  kubectl apply -f k8s/hpa.yaml
  kubectl apply -f k8s/network-policy.yaml
  kubectl apply -f k8s/ingress.yaml
  ```

---

## 2. Chiến Lược Tự Phục Hồi & Tự Động Co Giãn

1. **Auto-Scaling (HPA):**
   * Backend tự động mở rộng từ **3 Pods lên tối đa 30 Pods** khi CPU > 70% hoặc Memory > 80% (so với requests).
2. **Health Probes:**
   * `startupProbe` (tối đa ~55s): cho phép backend khởi động (migration, ML bootstrap) trước khi bị probe khác giám sát.
   * `livenessProbe` (10s/lần): restart Pod khi endpoint health lỗi HTTP hoặc timeout liên tục 3 lần.
   * `readinessProbe` (5s/lần): rút Pod khỏi Service khi endpoint health lỗi HTTP/timeout. Lưu ý: `/api/v1/health` hiện trả HTTP 200 ngay cả khi DB degraded — Pod chỉ bị rút khi backend treo hoàn toàn.
3. **Zero-Downtime Rolling Update:**
   * Cấu hình `maxSurge: 25%`, `maxUnavailable: 0` đảm bảo không mất kết nối của người dùng khi cập nhật phiên bản mới.

> **Lưu ý K8s:** thư mục `k8s/` chưa kèm manifest cho PostgreSQL và MinIO — `configmap.yaml`/`secrets.example.yaml` trỏ tới `postgres-service`/`minio-service` mà bạn phải tự triển khai (in-cluster hoặc managed service). `namespace.yaml` bật Pod Security Standard `restricted`, trong khi image frontend (nginx listen cổng 80) cần chạy root — xem comment trong `k8s/frontend-deployment.yaml`.

---

## 3. Quy Trình Sao Lưu & Khôi Phục Dữ Liệu (Disaster Recovery)

Hai script chạy **bên trong container `db`** (thư mục `scripts/` được mount read-only vào `/scripts`); không có scheduler sẵn — gắn cron/host scheduler nếu muốn chạy định kỳ.

* **Sao lưu (Encrypted Backup):**
  ```bash
  # Biến POSTGRES_USER/POSTGRES_PASSWORD được kế thừa từ environment của container db
  docker compose -f docker-compose.prod.yml exec \
    -e BACKUP_ENCRYPTION_KEY='<khóa mã hóa, nếu không sẽ dùng POSTGRES_PASSWORD>' \
    db /scripts/backup_db.sh
  ```
  File sao lưu `believeledger_db_YYYYMMDD_HHMMSS.sql.gz.enc` ghi vào volume `believeledger_prod_backups` (mount tại `/backups`); script tự xóa file cũ hơn `RETENTION_DAYS` (mặc định 30) mỗi lần chạy.

* **Khôi phục sự cố (Restore):**
  ```bash
  docker compose -f docker-compose.prod.yml exec \
    -e BACKUP_ENCRYPTION_KEY='<khóa đã dùng khi backup>' \
    db /scripts/restore_db.sh /backups/believeledger_db_YYYYMMDD_HHMMSS.sql.gz.enc
  ```
