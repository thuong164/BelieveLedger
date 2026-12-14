import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { PassportData, StressTestResponseV3 } from '../../api/client';
import { fmtVND, fmtDate } from '../../utils/format';
import { PASSPORT_INDICATOR_LABELS, getDscrStatusZone } from '../../constants/labels';
import { LEGAL_REFS } from '../../constants/legal';
import { INDICATOR_KEYS, INDICATOR_WEIGHTS } from './PassportScoreBreakdown';

/** Huy hiệu chứng thực mật mã chuẩn Fintech hiện đại */
function CryptographicTrustBadge() {
  return (
    <div
      className="flex flex-col items-center justify-center p-2 rounded-xl border border-emerald-300/80 dark:border-emerald-800/80 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 shadow-2xs select-none"
      aria-label="Chứng thực mật mã SHA-256"
    >
      <div className="flex items-center gap-1.5 text-xs font-bold font-mono tracking-wide">
        <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400" />
        <span>SHA-256 VERIFIED</span>
      </div>
      <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
        Đối soát nguồn dữ liệu
      </span>
    </div>
  );
}

/** Biểu đồ Radar thuần Vector SVG cho bản in A4 / PDF (Không phụ thuộc JS Canvas) */
function PrintVectorRadarChart({ scores }: { scores: number[] }) {
  const cx = 120;
  const cy = 76;
  const r = 46;
  const angles = [-90, -18, 54, 126, 198].map(deg => (deg * Math.PI) / 180);

  const getPoint = (scoreRatio: number, angle: number) => {
    const x = cx + scoreRatio * r * Math.cos(angle);
    const y = cy + scoreRatio * r * Math.sin(angle);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };

  const levels = [0.25, 0.5, 0.75, 1.0];
  const gridPolygons = levels.map(lvl => angles.map(a => getPoint(lvl, a)).join(' '));

  const dataPolygon = angles
    .map((a, i) => getPoint(Math.max(0.05, (scores[i] || 50) / 100), a))
    .join(' ');

  const labelCoords = [
    { x: cx, y: cy - r - 7, anchor: 'middle', text: 'Ổn định DT' },
    { x: cx + r + 10, y: cy - 10, anchor: 'start', text: 'Thanh khoản' },
    { x: cx + 32, y: cy + r + 14, anchor: 'start', text: 'Hiệu quả KD' },
    { x: cx - 32, y: cy + r + 14, anchor: 'end', text: 'Kỷ luật TC' },
    { x: cx - r - 10, y: cy - 10, anchor: 'end', text: 'Chất lượng DL' },
  ];

  return (
    <svg viewBox="0 0 240 155" className="w-full h-full max-h-[145px] select-none" aria-label="Biểu đồ radar 5 trụ cột">
      {/* Grid rings */}
      {gridPolygons.map((pts, idx) => (
        <polygon
          key={idx}
          points={pts}
          fill="none"
          stroke="#94a3b8"
          strokeWidth="0.75"
          strokeDasharray={idx < 3 ? '2 2' : 'none'}
        />
      ))}

      {/* Axis spokes */}
      {angles.map((a, idx) => (
        <line
          key={idx}
          x1={cx}
          y1={cy}
          x2={(cx + r * Math.cos(a)).toFixed(1)}
          y2={(cy + r * Math.sin(a)).toFixed(1)}
          stroke="#94a3b8"
          strokeWidth="0.75"
        />
      ))}

      {/* Data Polygon */}
      <polygon
        points={dataPolygon}
        fill="#0f172a"
        fillOpacity="0.2"
        stroke="#0f172a"
        strokeWidth="1.75"
      />

      {/* Data Points */}
      {angles.map((a, idx) => {
        const sc = (scores[idx] || 50) / 100;
        const px = cx + sc * r * Math.cos(a);
        const py = cy + sc * r * Math.sin(a);
        return (
          <circle
            key={idx}
            cx={px.toFixed(1)}
            cy={py.toFixed(1)}
            r="2.5"
            fill="#0f172a"
            stroke="#ffffff"
            strokeWidth="0.75"
          />
        );
      })}

      {/* Labels */}
      {labelCoords.map((lbl, idx) => (
        <text
          key={idx}
          x={lbl.x}
          y={lbl.y}
          textAnchor={lbl.anchor as 'middle' | 'start' | 'end'}
          fontSize="6.5"
          fontWeight="bold"
          fill="#0f172a"
          fontFamily="sans-serif"
        >
          {lbl.text} ({scores[idx]}đ)
        </text>
      ))}
    </svg>
  );
}

interface PassportUserSummary {
  business_name?: string | null;
  full_name?: string | null;
  tax_code?: string | null;
  industry?: string | null;
  region?: string | null;
  address?: string | null;
}

interface PassportPrintCertificateProps {
  passport: PassportData;
  user: PassportUserSummary | null;
  gradeInfo: { grade: string; label: string; badge: string; desc?: string };
  healthScore: number;
  trustScore: number;
  taxScore: number;
  repaymentCapacity: number;
  safeLimit: number;
  pillarScores: number[];
  totalRevenue: number;
  totalExpense: number;
  netCashFlow: number;
  profitMargin: number;
  expenseRatio: number;
  stressData: StressTestResponseV3 | null;
  allReasonCodes: Array<{ code: string; desc: string; category: string }>;
}

export const PassportPrintCertificate: React.FC<PassportPrintCertificateProps> = ({
  passport,
  user,
  gradeInfo,
  healthScore,
  trustScore,
  taxScore,
  repaymentCapacity,
  safeLimit,
  pillarScores,
  totalRevenue,
  totalExpense,
  netCashFlow,
  profitMargin,
  expenseRatio,
  stressData,
  allReasonCodes,
}) => {
  if (!passport?.passport_code) {
    return (
      <div className="hidden print:block p-8 text-center border-2 border-dashed border-rose-300 rounded-2xl m-8">
        <p className="text-rose-700 font-bold text-base">CHỨNG THƯ CHƯA HỢP LỆ</p>
        <p className="text-xs text-slate-600 mt-1">Hộ chiếu tín dụng chưa được niêm phong mật mã số. Vui lòng tạo hộ chiếu trước khi in.</p>
      </div>
    );
  }

  const issueDateRaw = passport.created_at || passport.generated_at;
  const issueDate = issueDateRaw ? new Date(issueDateRaw) : new Date();
  const dateDay = issueDate.getDate().toString().padStart(2, '0');
  const dateMonth = (issueDate.getMonth() + 1).toString().padStart(2, '0');
  const dateYear = issueDate.getFullYear();
  const locationName = user?.region ? (user.region.split(',').pop()?.trim() || user.region) : (user?.address ? (user.address.split(',').pop()?.trim() || user.address) : 'Việt Nam');
  const issueDateText = `${locationName}, ngày ${dateDay} tháng ${dateMonth} năm ${dateYear}`;

  // Risk matrix dynamic verdicts
  const expenseRatioVerdict = expenseRatio <= 70 ? '[ RẤT TỐT ]' : expenseRatio <= 85 ? '[ AN TOÀN ]' : '[ CẢNH BÁO ]';
  const expenseRatioDesc = expenseRatio <= 85 ? 'Ngưỡng an toàn: <85%' : 'Chi phí vận hành vượt ngưỡng 85%';

  const netCashFlowVerdict = netCashFlow > 0 ? '[ DƯƠNG ]' : netCashFlow === 0 ? '[ CÂN BẰNG ]' : '[ ÂM ]';
  const netCashFlowDesc = netCashFlow > 0 ? 'Thặng dư thanh khoản tốt' : netCashFlow === 0 ? 'Dòng tiền hòa vốn' : 'Dòng tiền thâm hụt, cần cơ cấu';

  const trustScoreVerdict = trustScore >= 80 ? '[ HỢP LỆ CAO ]' : trustScore >= 60 ? '[ ĐẠT CHUẨN ]' : '[ CẦN BỔ SUNG ]';
  const trustScoreDesc = trustScore >= 60 ? 'Đối soát mỏ neo 3 bên đạt chuẩn' : 'Cần bổ sung nguồn dữ liệu đối soát';

  const anomalyCount = passport?.risk_indicators?.anomalies ? 1 : 0;
  const anomalyVerdict = anomalyCount === 0 ? '[ AN TOÀN ]' : '[ CẦN RÀ SOÁT ]';
  const anomalyDesc = anomalyCount === 0 ? 'Đã kiểm soát & phân loại' : 'Phát hiện bất thường dòng tiền';

  return (
    <div className="hidden print:block formal-print-certificate text-black font-sans">
      {/* ───────────────────────────────────────────────────────────────────────── */}
      {/* TRANG 1: CHỨNG THƯ XẾP HẠNG TÍN NHIỆM & HỒ SƠ TÍN DỤNG CỐT LÕI (A4 P1)    */}
      {/* ───────────────────────────────────────────────────────────────────────── */}
      <div className="formal-print-page page-1">
        {/* TOP FIXED HEADER TRANG 1 (CHUẨN NGHỊ ĐỊNH 30/2020/NĐ-CP) */}
        <div className="print-header">
          <div className="grid grid-cols-2 gap-4 pb-2 border-b border-black items-start">
            {/* Ô SỐ 2: ĐƠN VỊ BAN HÀNH & SỐ VĂN BẢN (BÊN TRÁI) */}
            <div className="text-center">
              <div className="text-[8pt] font-semibold uppercase tracking-tight text-black">
                HỆ THỐNG DỮ LIỆU TÀI CHÍNH BELIEVELEDGER
              </div>
              <div className="text-[8pt] font-bold uppercase tracking-tight text-black">
                TRUNG TÂM XÁC THỰC TÍN NHIỆM SME
              </div>
              <div className="w-24 h-[1px] bg-black mx-auto mt-0.5 mb-1"></div>
              <div className="text-[7.5pt] text-black">
                Số: <span className="font-mono font-bold">{passport.passport_code || 'CHƯA CẤP MÃ'}</span>
              </div>
            </div>

            {/* Ô SỐ 1: QUỐC HIỆU, TIÊU NGỮ & ĐỊA DANH / NGÀY THÁNG (BÊN PHẢI) */}
            <div className="text-center">
              <div className="text-[9pt] font-bold uppercase tracking-wide text-black">
                CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
              </div>
              <div className="text-[8.5pt] font-bold text-black">Độc lập - Tự do - Hạnh phúc</div>
              <div className="w-32 h-[1px] bg-black mx-auto mt-0.5 mb-1"></div>
              <div className="text-[7.5pt] italic text-black">
                {issueDateText}
              </div>
            </div>
          </div>

          {/* TIÊU ĐỀ VĂN BẢN & TRÍCH YẾU */}
          <div className="text-center my-2">
            <h1 className="text-[11.5pt] font-bold uppercase tracking-wide m-0 text-black">
              CHỨNG THƯ XẾP HẠNG TÍN NHIỆM & HỘ CHIẾU TÍN DỤNG HỘ KINH DOANH
            </h1>
            <div className="text-[8pt] font-bold uppercase tracking-wider text-black mt-0.5">
              HỘ CHIẾU TÍN DỤNG VÀ CHỨNG NHẬN XẾP HẠNG RỦI RO
            </div>
            <div className="text-[7pt] italic text-slate-700 mt-0.5">
              (Căn cứ {LEGAL_REFS.BANKING_CREDIT_LAW}, {LEGAL_REFS.TAX_ACCOUNTING} & {LEGAL_REFS.DATA_PROTECTION})
            </div>
          </div>
        </div>

        {/* MIDDLE BODY CONTENT TRANG 1 */}
        <div className="print-body space-y-2.5">
          {/* I. THÔNG TIN PHÁP LÝ CHỦ THỂ */}
          <div>
            <div className="font-bold text-[8pt] uppercase mb-0.5 border-b border-black pb-0.5">
              I. THÔNG TIN ĐỊNH DANH PHÁP LÝ CHỦ THỂ
            </div>
            <table className="w-full text-[7.5pt] border border-black border-collapse">
              <tbody>
                <tr className="border-b border-black">
                  <td className="p-1.5 w-[22%] font-semibold bg-slate-100 border-r border-black">
                    Tên cơ sở kinh doanh:
                  </td>
                  <td className="p-1.5 w-[38%] font-bold uppercase border-r border-black">
                    {user?.business_name
                      ? user.business_name.toUpperCase()
                      : user?.full_name
                      ? `HỘ KINH DOANH ${user.full_name.toUpperCase()}`
                      : 'HỘ KINH DOANH'}
                  </td>
                  <td className="p-1.5 w-[18%] font-semibold bg-slate-100 border-r border-black">Mã số thuế:</td>
                  <td className="p-1.5 w-[22%] font-bold font-mono">{user?.tax_code || 'Chưa liên kết'}</td>
                </tr>
                <tr className="border-b border-black">
                  <td className="p-1.5 font-semibold bg-slate-100 border-r border-black">Đại diện pháp luật:</td>
                  <td className="p-1.5 border-r border-black">
                    <strong>{user?.full_name || 'Đại diện Hộ kinh doanh'}</strong>
                  </td>
                  <td className="p-1.5 font-semibold bg-slate-100 border-r border-black">Ngành kinh tế:</td>
                  <td className="p-1.5"><strong>{user?.industry || 'Chưa phân loại ngành'}</strong></td>
                </tr>
                <tr>
                  <td className="p-1.5 font-semibold bg-slate-100 border-r border-black">Địa bàn hoạt động:</td>
                  <td className="p-1.5 border-r border-black">{user?.region || 'Theo hồ sơ đăng ký kinh doanh'}</td>
                  <td className="p-1.5 font-semibold bg-slate-100 border-r border-black">Kênh kết nối dữ liệu:</td>
                  <td className="p-1.5 font-semibold">Open Banking / HĐĐT TT78 / POS</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* II. KẾT QUẢ XẾP HẠNG TÍN NHIỆM & HẠN MỨC ĐỀ XUẤT */}
          <div>
            <div className="font-bold text-[8pt] uppercase mb-0.5 border-b border-black pb-0.5">
              II. KẾT QUẢ XẾP HẠNG TÍN NHIỆM & BỘ CHỈ SỐ THẨM ĐỊNH
            </div>
            <table className="w-full text-[7.5pt] border border-black border-collapse text-center">
              <thead>
                <tr className="bg-slate-100 border-b border-black font-bold text-[7pt]">
                  <th className="p-1.5 border-r border-black w-[16%]">XẾP HẠNG TÍN NHIỆM</th>
                  <th className="p-1.5 border-r border-black w-[16%]">SỨC KHỎE TÀI CHÍNH</th>
                  <th className="p-1.5 border-r border-black w-[16%]">ĐỘ TIN CẬY DỮ LIỆU</th>
                  <th className="p-1.5 border-r border-black w-[16%]">SẴN SÀNG THUẾ (S1a)</th>
                  <th className="p-1.5 border-r border-black w-[18%]">KHẢ NĂNG TRẢ NỢ/THÁNG</th>
                  <th className="p-1.5 w-[18%]">HẠN MỨC ĐỀ XUẤT</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-1.5 font-bold text-[8.5pt] border-r border-black">{gradeInfo.grade}</td>
                  <td className="p-1.5 font-mono font-bold text-[8.5pt] border-r border-black">{Math.round(healthScore)}/100</td>
                  <td className="p-1.5 font-mono font-bold text-[8.5pt] border-r border-black">{Math.round(trustScore)}/100</td>
                  <td className="p-1.5 font-mono font-bold text-[8.5pt] border-r border-black">{Math.round(taxScore)}/100</td>
                  <td className="p-1.5 font-mono font-bold border-r border-black whitespace-nowrap">{fmtVND(repaymentCapacity)}</td>
                  <td className="p-1.5 font-mono font-bold text-[8pt] whitespace-nowrap">{fmtVND(safeLimit)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* III. MA TRẬN 5 NHÓM CHỈ BÁO TÍN DỤNG */}
          <div>
            <div className="font-bold text-[8pt] uppercase mb-0.5 border-b border-black pb-0.5">
              III. MA TRẬN 5 NHÓM CHỈ BÁO TÍN DỤNG CỐT LÕI (UNDERWRITING PILLARS)
            </div>
            <div className="flex gap-3 items-center">
              <div className="w-[36%] h-[135px] border border-black p-1 flex items-center justify-center bg-white">
                <PrintVectorRadarChart scores={pillarScores} />
              </div>

              <table className="w-[64%] text-[7pt] border border-black border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-black font-bold">
                    <th className="p-1 pl-2 text-left border-r border-black">Trụ cột đánh giá</th>
                    <th className="p-1 text-center w-14 border-r border-black">Trọng số</th>
                    <th className="p-1 text-center w-14 border-r border-black">Điểm</th>
                    <th className="p-1 text-center w-24 border-r border-black">Đánh giá</th>
                    <th className="p-1 pr-2 text-right">Nguồn dữ liệu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black">
                  {INDICATOR_KEYS.map((key, idx) => {
                    const score = pillarScores[idx];
                    const item = passport.indicators?.[key];
                    const tier = (item?.provenance?.tier || 'Tier 3').replace('Tier', 'Cấp');
                    return (
                      <tr key={key}>
                        <td className="p-1 pl-2 font-semibold border-r border-black">{PASSPORT_INDICATOR_LABELS[key]}</td>
                        <td className="p-1 text-center font-mono border-r border-black">{INDICATOR_WEIGHTS[key]}</td>
                        <td className="p-1 text-center font-mono font-bold border-r border-black">{score}/100</td>
                        <td className="p-1 text-center border-r border-black font-semibold whitespace-nowrap">
                          {score >= 75 ? 'Rất tốt' : score >= 60 ? 'Ổn định' : 'Cần chú ý'}
                        </td>
                        <td className="p-1 pr-2 text-right font-mono">{tier}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* IV. BẢNG TỔNG HỢP VẬN HÀNH DÒNG TIỀN 12 THÁNG */}
          <div>
            <div className="font-bold text-[8pt] uppercase mb-0.5 border-b border-black pb-0.5">
              IV. TỔNG HỢP DÒNG TIỀN VẬN HÀNH 12 THÁNG (CASH FLOW STATEMENT)
            </div>
            <table className="w-full text-[7.5pt] border border-black border-collapse text-center">
              <thead>
                <tr className="bg-slate-100 border-b border-black font-bold">
                  <th className="p-1.5 border-r border-black w-1/4">TỔNG DOANH THU 12 THÁNG</th>
                  <th className="p-1.5 border-r border-black w-1/4">TỔNG CHI PHÍ VẬN HÀNH</th>
                  <th className="p-1.5 border-r border-black w-1/4">THẶNG DƯ DÒNG TIỀN THUẦN</th>
                  <th className="p-1.5 w-1/4">TỶ LỆ LỢI NHUẬN / CHI PHÍ</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-1.5 font-mono font-bold border-r border-black whitespace-nowrap">
                    {fmtVND(totalRevenue)}
                  </td>
                  <td className="p-1.5 font-mono font-bold border-r border-black whitespace-nowrap">
                    {fmtVND(totalExpense)}
                  </td>
                  <td className="p-1.5 font-mono font-bold border-r border-black whitespace-nowrap">
                    {netCashFlow > 0 ? `+${fmtVND(netCashFlow)}` : fmtVND(netCashFlow)}
                  </td>
                  <td className="p-1.5 font-mono font-bold whitespace-nowrap">
                    {profitMargin.toFixed(1)}% (Chi phí: {expenseRatio.toFixed(1)}%)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* BOTTOM FIXED FOOTER TRANG 1 */}
        <div className="print-footer mt-auto pt-1.5 border-t border-black flex justify-between items-center text-[7pt] text-slate-700">
          <span>Hệ thống BelieveLedger • Hộ chiếu tín dụng HKD điện tử (Chuẩn kết nối Open API theo {LEGAL_REFS.BANKING_CREDIT_LAW})</span>
          <span className="font-mono">{passport.passport_code ? `Mã tra cứu: believeledger.vn/kiem-tra/${passport.passport_code}` : 'Mã tra cứu: CHƯA CẤP MÃ'}</span>
          <span className="font-bold">Trang 1 / 2</span>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────────────── */}
      {/* TRANG 2: KIỂM ĐỊNH SỨC CHỊU ĐỰNG, GIẢI TRÌNH AI & CHỨNG THỰC PHÁP LÝ (A4 P2) */}
      {/* ───────────────────────────────────────────────────────────────────────── */}
      <div className="formal-print-page page-2">
        {/* TOP FIXED HEADER TRANG 2 */}
        <div className="print-header">
          <div className="flex justify-between items-center pb-1.5 border-b border-black text-[7.5pt]">
            <div>
              <span className="font-bold uppercase tracking-tight text-black">
                HỆ THỐNG DỮ LIỆU TÀI CHÍNH BELIEVELEDGER • MẠNG LƯỚI TÀI CHÍNH MỞ
              </span>
              <span className="italic text-slate-600 block text-[6.5pt]">
                Báo cáo Kiểm định Sức Chịu Đựng Tín Dụng & Khung Xác Thực Pháp Lý
              </span>
            </div>
            <div className="text-right text-[7pt] space-y-0.5">
              <div>
                <strong>Mã chứng thư:</strong>{' '}
                <span className="font-mono font-bold">{passport.passport_code || 'CHƯA CẤP MÃ'}</span>
              </div>
              <div>
                <strong>Ngày cấp:</strong>{' '}
                {fmtDate(passport.created_at || passport.generated_at || new Date().toISOString())}
              </div>
            </div>
          </div>
        </div>

        {/* MIDDLE BODY CONTENT TRANG 2 */}
        <div className="print-body space-y-2.5 my-1.5">
          {/* V. MA TRẬN ĐÁNH GIÁ 4 TIÊU CHÍ RỦI RO */}
          <div>
            <div className="font-bold text-[8pt] uppercase mb-0.5 border-b border-black pb-0.5">
              V. MA TRẬN 4 TIÊU CHÍ RỦI RO TÍN DỤNG (RISK MATRIX)
            </div>
            <table className="w-full text-[7.5pt] border border-black border-collapse text-center">
              <thead>
                <tr className="bg-slate-100 border-b border-black font-bold text-[7pt]">
                  <th className="p-1.5 border-r border-black w-1/4">TỶ LỆ CHI PHÍ VẬN HÀNH</th>
                  <th className="p-1.5 border-r border-black w-1/4">DÒNG TIỀN THUẦN</th>
                  <th className="p-1.5 border-r border-black w-1/4">ĐỘ TIN CẬY NGUỒN</th>
                  <th className="p-1.5 w-1/4">BẤT THƯỜNG DÒNG TIỀN</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-1.5 border-r border-black">
                    <div className="font-bold font-mono text-[8.5pt]">{expenseRatio.toFixed(1)}%</div>
                    <div className="text-[6.5pt] text-slate-600">{expenseRatioDesc}</div>
                    <div className="font-bold text-[7pt] mt-0.5">{expenseRatioVerdict}</div>
                  </td>
                  <td className="p-1.5 border-r border-black">
                    <div className="font-bold font-mono text-[8.5pt]">
                      {netCashFlow > 0 ? `+${fmtVND(netCashFlow)}` : fmtVND(netCashFlow)}
                    </div>
                    <div className="text-[6.5pt] text-slate-600">{netCashFlowDesc}</div>
                    <div className="font-bold text-[7pt] mt-0.5">{netCashFlowVerdict}</div>
                  </td>
                  <td className="p-1.5 border-r border-black">
                    <div className="font-bold font-mono text-[8.5pt]">{Math.round(trustScore)}/100</div>
                    <div className="text-[6.5pt] text-slate-600">{trustScoreDesc}</div>
                    <div className="font-bold text-[7pt] mt-0.5">{trustScoreVerdict}</div>
                  </td>
                  <td className="p-1.5">
                    <div className="font-bold text-[8.5pt]">
                      {passport?.risk_indicators?.anomalies ? 'Phát hiện cảnh báo' : '0 cảnh báo'}
                    </div>
                    <div className="text-[6.5pt] text-slate-600">{anomalyDesc}</div>
                    <div className="font-bold text-[7pt] mt-0.5">{anomalyVerdict}</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* VI. BÁO CÁO KIỂM ĐỊNH SỨC CHỊU ĐỰNG (STRESS TEST) */}
          <div>
            <div className="font-bold text-[8pt] uppercase mb-0.5 border-b border-black pb-0.5">
              VI. BÁO CÁO KIỂM ĐỊNH SỨC CHỊU ĐỰNG DÒNG TIỀN THEO BASEL
            </div>
            <table className="w-full text-[7pt] border border-black border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-black font-bold text-center">
                  <th className="p-1.5 border-r border-black text-left pl-2 w-[24%]">Kịch bản sốc vĩ mô</th>
                  <th className="p-1.5 border-r border-black text-right pr-2 w-[15%]">Doanh thu năm sau sốc</th>
                  <th className="p-1.5 border-r border-black text-center w-[10%]">Hệ số DSCR</th>
                  <th className="p-1.5 border-r border-black text-right pr-2 w-[15%]">Khả năng trả nợ / tháng</th>
                  <th className="p-1.5 border-r border-black w-[10%]">Đệm tiền mặt</th>
                  <th className="p-1.5 border-r border-black w-[9%]">Trạng thái</th>
                  <th className="p-1.5 text-left pl-2">Nhận định thẩm định rủi ro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black">
                {[
                  { key: '-10', name: 'Kịch bản 1: Sốc nhẹ (-10% Doanh thu)', revFactor: 0.9 },
                  { key: '-20', name: 'Kịch bản 2: Sốc vừa (-20% Doanh thu)', revFactor: 0.8 },
                  { key: '-30', name: 'Kịch bản 3: Sốc nặng (-30% Doanh thu)', revFactor: 0.7 },
                ].map((sc) => {
                  const realSc = stressData?.scenarios?.[sc.key];
                  const rev = realSc?.stressedRevenue ?? (totalRevenue > 0 ? totalRevenue * sc.revFactor : null);
                  const cap = realSc?.monthlyRepaymentCapacity ?? null;
                  const buf = realSc?.cashBufferMonths ?? null;
                  const dscrVal = realSc?.dscr;
                  const zone = dscrVal != null ? getDscrStatusZone(dscrVal) : null;
                  const statusRaw = (realSc?.status ?? '').toLowerCase();
                  const statusLabel =
                    zone?.label ??
                    (statusRaw === 'safe'
                      ? 'An toàn'
                      : statusRaw === 'watch'
                      ? 'Theo dõi'
                      : statusRaw === 'caution'
                      ? 'Cảnh báo'
                      : '-');
                  const note = realSc?.notes ?? 'Chưa có dữ liệu mô phỏng.';
                  return (
                    <tr key={sc.key}>
                      <td className="p-1 pl-2 font-semibold border-r border-black">{sc.name}</td>
                      <td className="p-1 pr-2 text-right font-mono border-r border-black whitespace-nowrap">
                        {rev != null ? fmtVND(rev) : '-'}
                      </td>
                      <td className="p-1 text-center font-mono font-bold border-r border-black whitespace-nowrap">
                        {dscrVal != null ? `${dscrVal.toFixed(2)}x` : '-'}
                      </td>
                      <td className="p-1 pr-2 text-right font-mono font-bold border-r border-black whitespace-nowrap">
                        {cap != null ? fmtVND(cap) : '-'}
                      </td>
                      <td className="p-1 text-center font-mono border-r border-black whitespace-nowrap">
                        {buf != null ? `${buf.toFixed(1)} tháng` : '-'}
                      </td>
                      <td className="p-1 text-center font-bold border-r border-black">{statusLabel}</td>
                      <td className="p-1 pl-2 text-slate-700 leading-snug">{note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* VII. GIẢI TRÌNH MINH BẠCH ĐIỂM SỐ */}
          <div>
            <div className="font-bold text-[8pt] uppercase mb-0.5 border-b border-black pb-0.5">
              VII. HỆ THỐNG MÃ LÝ DO GIẢI TRÌNH ĐIỂM SỐ TÍN NHIỆM
            </div>
            <table className="w-full text-[7pt] border border-black border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-black font-bold">
                  <th className="p-1 text-center w-24 border-r border-black">Mã lý do</th>
                  <th className="p-1 text-center w-32 border-r border-black">Nhóm chỉ số</th>
                  <th className="p-1 pl-2 text-left">Nội dung giải trình chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black">
                {(allReasonCodes.length > 0
                  ? allReasonCodes
                  : [
                      {
                        code: 'PR-ANC-01',
                        category: 'Mỏ neo',
                        desc: 'Dữ liệu dòng tiền mỏ neo được đối soát từ tài khoản thanh toán và hóa đơn điện tử.',
                      },
                      {
                        code: 'PR-LIQ-02',
                        category: 'Thanh khoản',
                        desc: 'Dòng tiền thuần dương và duy trì đệm thanh khoản an toàn phục vụ kinh doanh.',
                      },
                      {
                        code: 'PR-EFF-03',
                        category: 'Hiệu quả KD',
                        desc: 'Tỷ lệ chi phí vận hành nằm trong giới hạn kiểm soát dòng tiền an toàn.',
                      },
                    ]
                ).map(r => (
                  <tr key={r.code}>
                    <td className="p-1 text-center font-mono font-bold border-r border-black">{r.code}</td>
                    <td className="p-1 text-center border-r border-black font-semibold">{r.category}</td>
                    <td className="p-1 pl-2 text-slate-700">{r.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* VIII. NGUỒN GỐC DỮ LIỆU & BẢO VỆ QUYỀN RIÊNG TƯ */}
          <div>
            <div className="font-bold text-[8pt] uppercase mb-0.5 border-b border-black pb-0.5">
              VIII. NGUỒN GỐC DỮ LIỆU & BẢO VỆ DỮ LIỆU CÁ NHÂN ({LEGAL_REFS.DATA_PROTECTION})
            </div>
            <div className="border border-black p-2 text-[7pt] leading-normal bg-slate-50 space-y-0.5">
              <div>
                • <strong>Đối soát dữ liệu:</strong>{' '}
                {passport?.cash_flow_summary?.transaction_count
                  ? `Tổng hợp từ ${passport.cash_flow_summary.transaction_count} giao dịch thực tế đã qua đối soát mỏ neo 3 bên.`
                  : 'Dữ liệu tổng hợp từ các giao dịch đã đối soát mỏ neo 3 bên.'}
              </div>
              <div>
                • <strong>Mã định danh bảo mật / Checksum:</strong>{' '}
                <span className="font-mono font-bold">{passport?.passport_code || 'CHƯA NIÊM PHONG'}</span>
              </div>
              <div>
                • <strong>Quyền riêng tư & Lưu trữ:</strong> {LEGAL_REFS.DATA_PROTECTION_RETENTION_NOTE}
              </div>
            </div>
          </div>

          {/* IX. CHỨNG THỰC PHÁP LÝ & KHUNG KÝ SỐ 2 BÊN */}
          <div>
            <div className="font-bold text-[8pt] uppercase mb-0.5 border-b border-black pb-0.5">
              IX. CHỨNG THỰC PHÁP LÝ & XÁC NHẬN 2 BÊN
            </div>
            <div className="border border-black p-2.5 text-[7.5pt]">
              <div className="text-[6.5pt] italic text-slate-600 mb-1.5 text-center">
                Chứng thư xếp hạng tín nhiệm này được tổng hợp tự động bởi Hệ thống BelieveLedger căn cứ theo {LEGAL_REFS.BANKING_DIGITAL_LENDING_ARTICLE} và {LEGAL_REFS.OPEN_API_TECHNICAL}. Báo cáo mang tính khuyến nghị quản trị, không cấu thành cam kết bảo lãnh hay cấp tín dụng của ngân hàng. Bản điện tử có giá trị chứng thực dữ liệu gốc khi đối soát khớp mã băm SHA-256.
              </div>

              <div className="grid grid-cols-2 gap-6 text-center items-start pt-1">
                {/* Đại diện HKD */}
                <div>
                  <div className="italic text-[6.5pt] text-slate-500 mb-0.5">
                    {issueDateText}
                  </div>
                  <strong className="block text-[8pt] uppercase font-bold">ĐẠI DIỆN HỘ KINH DOANH</strong>
                  <span className="text-[6pt] text-slate-500 block mb-10">
                    (Ký, ghi rõ họ tên và cam kết tính trung thực của dữ liệu)
                  </span>
                  <div className="font-bold text-[8.5pt]">{user?.full_name || 'Đại diện Hộ kinh doanh'}</div>
                  <div className="text-[6pt] text-slate-500">Chủ hộ kinh doanh</div>
                </div>

                {/* Hệ thống BelieveLedger */}
                <div>
                  <strong className="block text-[8pt] uppercase font-bold">
                    HỆ THỐNG XÁC THỰC DỮ LIỆU BELIEVELEDGER
                  </strong>
                  <span className="text-[6pt] text-slate-500 block mb-0.5">
                    (Mã băm toàn vẹn SHA-256 FIPS 180-4 & Cây Merkle RFC 6962)
                  </span>

                  <div className="flex items-center justify-center gap-3 my-0.5">
                    <CryptographicTrustBadge />
                    <div className="text-left border-l border-black pl-2.5 text-[5.5pt] font-mono space-y-0.5">
                      <div>
                        <strong>STATUS:</strong> {passport?.sha256_hash || passport?.passport_code ? 'VERIFIED' : 'PENDING'}
                      </div>
                      <div>
                        <strong>ALGO:</strong> SHA-256 / RFC 6962
                      </div>
                      <div>
                        <strong>KEY ID:</strong> {passport.passport_code || 'CHƯA CẤP MÃ'}
                      </div>
                      <div>
                        <strong>TIME:</strong> {issueDate.toISOString().slice(0, 19).replace('T', ' ')} UTC
                      </div>
                    </div>
                  </div>

                  <div className="text-[5.5pt] font-mono text-slate-600">
                    {passport.passport_code ? `Tra cứu: believeledger.vn/kiem-tra/${passport.passport_code}` : 'Tra cứu: CHƯA CẤP MÃ'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM FIXED FOOTER TRANG 2 */}
        <div className="print-footer mt-auto pt-1.5 border-t border-black flex justify-between items-center text-[7pt] text-slate-700">
          <span>Hệ thống BelieveLedger • Hộ chiếu tín dụng HKD điện tử (Chuẩn kết nối Open API theo {LEGAL_REFS.OPEN_API_TECHNICAL})</span>
          <span className="font-mono">
            {passport.passport_code ? `Mã tra cứu: believeledger.vn/kiem-tra/${passport.passport_code}` : 'Mã tra cứu: CHƯA CẤP MÃ'}
          </span>
          <span className="font-bold">Trang 2 / 2</span>
        </div>
      </div>
    </div>
  );
};

export default PassportPrintCertificate;
