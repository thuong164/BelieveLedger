#set document(
  title: "Đặc Tả Kỹ Thuật Hệ Thống BelieveLedger",
  author: "Đỗ Thị Hoài Thương, Trần Hải Đức, Hồ Minh Dũng, Bùi Nam Việt - Đội ngũ Sáng lập Dự án BelieveLedger (SoTinAI)",
  date: datetime(year: 2026, month: 9, day: 5),
)

#set page(
  paper: "a4",
  margin: (top: 2.5cm, bottom: 2.5cm, left: 2.5cm, right: 2.0cm),
  header: context [
    #if counter(page).get().first() > 1 [
      #align(left)[#text(font: "Times New Roman", size: 8.5pt, fill: rgb("#64748b"))[BelieveLedger: Software Architecture & Technical Specification]]
      #v(-3pt)
      #line(length: 100%, stroke: 0.5pt + rgb("#e2e8f0"))
    ]
  ],
  footer: context [
    #if counter(page).get().first() > 1 [
      #line(length: 100%, stroke: 0.5pt + rgb("#e2e8f0"))
      #v(2pt)
      #grid(
        columns: (1fr, 1fr),
        align(left)[#text(font: "Times New Roman", size: 8.5pt, fill: rgb("#94a3b8"))[BelieveLedger | Đề Án ATTACKER 2026 | IEEE 1016-2009]],
        align(right)[#text(font: "Times New Roman", size: 8.5pt, fill: rgb("#475569"), weight: "bold")[Trang #counter(page).display("1 / 1", both: true)]]
      )
    ]
  ]
)

#set text(
  font: "Times New Roman",
  size: 11pt,
  lang: "vi",
  spacing: 120%,
)

#set par(
  justify: true,
  leading: 0.72em,
)

#set heading(numbering: "1.1.")
// Chuẩn hóa hiển thị siêu liên kết và trích dẫn nội bộ (Hyperlinks & Internal Citations)
// Gam màu xanh (#0369a1 - Deep Sky Blue) đạt chuẩn tương phản WCAG 2.1 AA (4.9:1) giúp người đọc nhận biết ngay điểm tương tác
#show link: set text(fill: rgb("#0369a1"))
// Giữ nguyên màu chữ thông thường cho các đề mục trong Mục lục tài liệu
#show outline: it => {
  show link: set text(fill: rgb("#0f172a"))
  it
}

#show heading: it => block(sticky: true)[
  #v(if it.level == 1 { 16pt } else if it.level == 2 { 12pt } else { 8pt })
  #text(
    font: "Times New Roman",
    fill: if it.level == 1 { rgb("#0f172a") } else if it.level == 2 { rgb("#1e293b") } else { rgb("#334155") },
    weight: "bold",
    size: if it.level == 1 { 14pt } else if it.level == 2 { 12pt } else { 11pt }
  )[#it]
  #v(5pt)
]

// Chuẩn hóa hiển thị công thức toán học:
// 1. Phân số trong dòng văn bản (inline) chuyển sang dạng ngang/gạch chéo để không phá vỡ khoảng cách dòng
#show math.equation.where(block: false): set math.frac(style: "horizontal")
// 2. Công thức khối (block display) có khoảng cách hợp lý, cho phép ngắt trang linh hoạt
#show math.equation.where(block: true): set block(spacing: 0.65em, breakable: true)

#show table: set text(size: 8.5pt)
#show table.cell: set par(justify: false, leading: 0.55em)
#show table.cell.where(y: 0): set text(weight: "bold", fill: rgb("#0f172a"))
#set table(
  fill: (x, y) => if y == 0 { rgb("#f8fafc") } else { none },
  stroke: 0.5pt + rgb("#cbd5e1"),
  inset: (x: 5.5pt, y: 5.5pt)
)

// Cho phép bẻ dòng linh hoạt trong các định danh code / đường dẫn file dài khi hiển thị trong bảng
#show raw.where(block: false): it => {
  show "_": "_\u{200b}"
  show "/": "/\u{200b}"
  show ".": ".\u{200b}"
  show "-": "-\u{200b}"
  it
}

// Khối ghi chú kỹ thuật và pháp lý chuyên ngành
#let callout(title: none, stroke-color: rgb("#0284c7"), fill-color: rgb("#f0f9ff"), body) = block(
  width: 100%,
  stroke: (left: 3.5pt + stroke-color, rest: 0.5pt + stroke-color.lighten(60%)),
  fill: fill-color,
  inset: (x: 10pt, y: 8pt),
  radius: (right: 3pt),
  spacing: 10pt,
  [
    #if title != none [
      #text(font: "Times New Roman", weight: "bold", size: 10pt, fill: stroke-color.darken(25%))[#title]
      #v(3pt)
    ]
    #text(font: "Times New Roman", size: 9.5pt, fill: rgb("#1e293b"))[#body]
  ]
)

#let tech-invariant(body) = callout(
  title: "Nguyên Tắc Thiết Kế Bất Biến",
  stroke-color: rgb("#047857"),
  fill-color: rgb("#f0fdf4"),
  body
)

#let boundary-limit(body) = callout(
  title: "Giới Hạn Kỹ Thuật Và Giả Định Vận Hành",
  stroke-color: rgb("#b45309"),
  fill-color: rgb("#fffbeb"),
  body
)

#let legal-basis(body) = callout(
  title: "Căn Cứ Pháp Lý & Chuẩn Mực Tuân Thủ",
  stroke-color: rgb("#1e40af"),
  fill-color: rgb("#eff6ff"),
  body
)

// ==========================================
// TRANG BÌA (COVER PAGE - PAGE 1)
// ==========================================

#align(center)[
  #text(size: 10pt, weight: "bold", fill: rgb("#1e3a8a"), tracking: 1.2pt)[
    TRƯỜNG ĐẠI HỌC KINH TẾ -- LUẬT | ĐẠI HỌC QUỐC GIA TP. HỒ CHÍ MINH
  ] \
  #v(2pt)
  #text(size: 11pt, weight: "bold", fill: rgb("#047857"), tracking: 1.2pt)[
    CUỘC THI KHỞI NGHIỆP CÔNG NGHỆ TÀI CHÍNH TOÀN QUỐC -- ATTACKER 2026
  ] \
  #v(2pt)
  #text(size: 9.5pt, style: "italic", fill: rgb("#475569"))[
    Chủ đề: "Are You An Innovator? We're Your Investors"
  ] \
  #v(8pt)
  #line(length: 45%, stroke: 1.2pt + rgb("#047857"))
]

#v(1fr)

#align(center)[
  #text(size: 11pt, weight: "bold", fill: rgb("#0284c7"), tracking: 1.5pt)[
    BÁO CÁO ĐẶC TẢ THIẾT KẾ KỸ THUẬT HỆ THỐNG
  ] \
  #v(4pt)
  #text(size: 9.5pt, fill: rgb("#64748b"))[
    Tiêu Chuẩn Thiết Kế Kỹ Thuật Phần Mềm Quốc Tế ISO/IEC/IEEE 42010:2022 & IEEE Std 1016-2009
  ] \
  #v(16pt)
  #text(size: 20pt, weight: "bold", fill: rgb("#0f172a"))[
    HỆ THỐNG SỔ KẾ TOÁN SỐ VÀ HỘ CHIẾU TÍN DỤNG TRUNG LẬP BELIEVELEDGER
  ] \
  #v(10pt)
  #text(size: 11pt, fill: rgb("#334155"), style: "italic")[
    Hạ Tầng Trung Gian Chuẩn Hóa Dữ Liệu Dòng Tiền & Hỗ Trợ Thẩm Định Tín Dụng Cho Hộ Kinh Doanh Cá Thể
  ] \
  #v(12pt)
  #line(length: 50%, stroke: 1.5pt + rgb("#047857"))
]

#v(1fr)

#block(
  fill: rgb("#f8fafc"),
  stroke: 0.8pt + rgb("#cbd5e1"),
  inset: (x: 18pt, y: 16pt),
  radius: 4pt,
  width: 100%,
  [
    #grid(
      columns: (1fr, 1fr),
      gutter: 16pt,
      [
        #text(size: 9.5pt)[
          *Đề án dự thi:* BelieveLedger (SoTinAI) \
          #v(3pt)
          *Hạng mục:* Fintech & Financial Data Infrastructure \
          #v(3pt)
          *Đơn vị dự thi:* Đội ngũ Sáng lập Dự án BelieveLedger \
          #v(3pt)
          *Thành viên thực hiện:* \
          • Đỗ Thị Hoài Thương -- Hệ thống thông tin \
          • Trần Hải Đức -- Thị giác máy tính \
          • Hồ Minh Dũng -- Mạng máy tính \
          • Bùi Nam Việt -- Khoa học dữ liệu
        ]
      ],
      [
        #text(size: 9.5pt)[
          *Vòng thi:* Vòng 3 -- Chung kết Toàn quốc \
          #v(3pt)
          *Giai đoạn phát triển:* Bản thử nghiệm khả dụng (MVP) \
          #v(3pt)
          *Hệ thống thử nghiệm:* \
          #text(size: 8.5pt)[#link("https://frontend-three-snowy-51.vercel.app/")[frontend-three-snowy-51.vercel.app]] \
          #v(3pt)
          *Mã hồ sơ kỹ thuật:* `BL-SPEC-TECH-2026` \
          #v(3pt)
          *Mô hình phát triển:* Thương mại độc quyền / Mã nguồn đóng (Closed-Source / Proprietary Commercial) bảo vệ bí mật công nghệ lõi theo chuẩn ISO/IEC/IEEE 42010:2022 & IEEE Std 1016-2009 \
          #v(3pt)
          *Thời gian hoàn thiện:* Tháng 09/2026
        ]
      ]
    )
  ]
)

#v(1fr)

#align(center)[
  #text(size: 10pt, weight: "bold", fill: rgb("#475569"))[
    THÀNH PHỐ HỒ CHÍ MINH -- NĂM 2026
  ]
]

#pagebreak()

// ==========================================
// MỤC LỤC TÀI LIỆU (TABLE OF CONTENTS - PAGE 2)
// ==========================================

#align(center)[
  #text(size: 14pt, weight: "bold", fill: rgb("#0f172a"))[MỤC LỤC TÀI LIỆU]
  #v(8pt)
]

#block[
  #set text(size: 9pt)
  #set par(leading: 0.52em)
  #outline(
    title: none,
    indent: 1.2em,
    depth: 2
  )
]

#pagebreak()

// ==========================================
// DANH MỤC HÌNH ẢNH, BẢNG BIỂU & CHỮ VIẾT TẮT (PRELIMINARIES - PAGE 3)
// ==========================================

#align(center)[
  #text(size: 13pt, weight: "bold", fill: rgb("#0f172a"))[DANH MỤC HÌNH ẢNH, BẢNG BIỂU & CHỮ VIẾT TẮT]
  #v(3pt)
]

#block(
  fill: rgb("#f8fafc"),
  stroke: 0.5pt + rgb("#cbd5e1"),
  inset: (x: 10pt, y: 7pt),
  radius: 3pt,
  width: 100%,
)[
  #text(weight: "bold", size: 9pt, fill: rgb("#1e293b"))[DANH MỤC TỪ VIẾT TẮT & THUẬT NGỮ]
  #v(4pt)
  #grid(
    columns: (1fr, 1fr),
    gutter: 14pt,
    [
      #set text(size: 7.2pt)
      #set par(leading: 0.42em)
      *API:* Application Programming Interface\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Giao diện lập trình ứng dụng]\
      #v(2.5pt)
      *C14N:* Canonical XML 1.0\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Chuẩn hóa dữ liệu cấu trúc XML]\
      #v(2.5pt)
      *CCR:* Cash Discipline Ratio\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Chỉ số kỷ luật tiền mặt]\
      #v(2.5pt)
      *DSCR:* Debt Service Coverage Ratio\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Hệ số phủ khả năng trả nợ]\
      #v(2.5pt)
      *FCFDS:* Free Cash Flow for Debt Service\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Dòng tiền tự do phục vụ nghĩa vụ nợ]\
      #v(2.5pt)
      *FHS:* Financial Health Score\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Điểm sức khỏe tài chính hộ kinh doanh]\
      #v(2.5pt)
      *FMEA:* Failure Mode & Effects Analysis\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Phân tích dạng hỏng và tác động]\
      #v(2.5pt)
      *HITL:* Human-in-the-Loop\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Cơ chế con người tham gia giám sát]\
      #v(2.5pt)
      *HĐĐT:* Hóa đơn điện tử (theo Nghị định 123/2020/NĐ-CP)
    ],
    [
      #set text(size: 7.2pt)
      #set par(leading: 0.42em)
      *HKD:* Hộ kinh doanh cá thể\
      #v(4.5pt)
      *IQR:* Interquartile Range\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Khoảng biến thiên phân vị]\
      #v(2.5pt)
      *MAD:* Median Absolute Deviation\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Độ lệch tuyệt đối trung vị]\
      #v(2.5pt)
      *mTLS:* Mutual Transport Layer Security\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Xác thực bảo mật hai chiều tầng truyền tải]\
      #v(2.5pt)
      *NHNN:* Ngân hàng Nhà nước Việt Nam\
      #v(4.5pt)
      *OER:* Operating Expense Ratio\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Tỷ lệ chi phí hoạt động trên doanh thu]\
      #v(2.5pt)
      *PII:* Personally Identifiable Information\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Thông tin dữ liệu định danh cá nhân]\
      #v(2.5pt)
      *POS:* Point of Sale\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Điểm chấp nhận thanh toán]\
      #v(2.5pt)
      *TSR:* Ticket Size Range\
      #text(size: 6.8pt, fill: rgb("#475569"))[#sym.arrow.r Dải giá trị quy mô đơn hàng bán lẻ]
    ]
  )
]

#v(6pt)

#let entry(title, target_label) = block(spacing: 4.8pt)[
  #link(target_label)[#text(fill: rgb("#0f172a"))[#title]]
  #box(width: 1fr, repeat[ . ])
  #link(target_label)[#text(fill: rgb("#0f172a"), weight: "bold")[#context counter(page).at(target_label).first()]]
]

#text(weight: "bold", size: 9pt, fill: rgb("#1e293b"))[DANH MỤC SƠ ĐỒ KIẾN TRÚC]
#v(2.5pt)
#block[
  #set text(size: 8pt)
  #entry([*Sơ đồ 1:* Kiến trúc phân tầng tổng thể hệ thống (ISO/IEC/IEEE 42010:2022)], <fig_1>)
  #entry([*Sơ đồ 2:* Chu trình tuần tự tích hợp kỹ thuật giữa các phân hệ], <fig_2>)
  #entry([*Sơ đồ 3:* Luồng đối soát tam giác O(N) và gom lô quyết toán POS/TMĐT], <fig_3>)
  #entry([*Sơ đồ 4:* Mạch ngắt an toàn dòng tiền FCFDS và xác định hạn mức tín dụng], <fig_4>)
  #entry([*Sơ đồ 5:* Vòng đời Scoped Consent và che dữ liệu máy chủ (Luật 91/2025/QH15 & NĐ 356/2025/NĐ-CP)], <fig_5>)
  #entry([*Sơ đồ 6:* Cấu trúc cây Merkle RFC 6962 và kiểm toán O(log N) từ lá lên gốc], <fig_6>)
]

#v(6pt)

#text(weight: "bold", size: 9pt, fill: rgb("#1e293b"))[DANH MỤC BẢNG BIỂU KỸ THUẬT]
#v(2.5pt)
#block[
  #set text(size: 8pt)
  #entry([*Bảng 1:* Đối chiếu quy định pháp lý thực định và thiết kế hệ thống], <tbl_1>)
  #entry([*Bảng 2:* Đối chuẩn kiến trúc kỹ thuật giữa BelieveLedger và các giải pháp liên quan], <tbl_2>)
  #entry([*Bảng 3:* Ràng buộc kỹ thuật phi chức năng và nguyên tắc bất biến kiến trúc], <tbl_3>)
  #entry([*Bảng 4:* Phân loại chi tiết các tầng dữ liệu theo mức độ tin cậy và mỏ neo đối soát], <tbl_4>)
  #entry([*Bảng 5:* Ma trận nhận diện rủi ro dữ liệu và biện pháp xử lý], <tbl_5>)
  #entry([*Bảng 6:* Phân định trách nhiệm xử lý dữ liệu giữa hệ thống và người dùng], <tbl_6>)
  #entry([*Bảng 7:* Mô phỏng áp lực dòng tiền trong 3 kịch bản biến động], <tbl_7>)
  #entry([*Bảng 8:* Bảng mã giải thích kết quả đánh giá hai chiều], <tbl_8>)
  #entry([*Bảng 9:* Ma trận phân tích dạng hỏng kỹ thuật và cơ chế dự phòng (FMEA)], <tbl_9>)
  #entry([*Bảng 10:* Tập dữ liệu kiểm chuẩn thực nghiệm đa nguồn và tham số hiệu chuẩn], <tbl_10>)
  #entry([*Bảng 11:* Kết quả đo lường định lượng và tiêu chuẩn nghiệm thu kỹ thuật], <tbl_11>)
]

#pagebreak()

// ==========================================
// NỘI DUNG CHÍNH (MAIN SPECIFICATION - PAGE 4+)
// ==========================================

= Tổng Quan Hệ Thống, Hành Lang Thể Chế Và Phạm Vi Áp Dụng

== Động Lực Kỹ Thuật & Bài Toán Hệ Thống
Hộ kinh doanh cá thể tại Việt Nam thường giao dịch qua nhiều kênh: tiền mặt tại quầy, chuyển khoản VietQR, quẹt thẻ POS, ví điện tử và các sàn thương mại điện tử (Shopee, TikTok Shop, GrabFood). Về mặt kỹ thuật và xử lý dữ liệu, hệ thống tập trung giải quyết 3 bài toán chính:
1. *Dữ liệu dòng tiền phân mảnh:* Mỗi kênh giao dịch có định dạng và chu kỳ khác nhau: Webhook POS theo ca bán hàng, sao kê ngân hàng dạng CSV/XLSX, hóa đơn điện tử dạng XML, và sàn TMĐT với tiền về trễ từ 1 đến 3 ngày làm việc (chu kỳ $T+1$ đến $T+3$).
2. *Lẫn lộn giữa tài chính gia đình và kinh doanh:* Tài khoản thanh toán của chủ hộ thường dùng chung cho cả doanh thu kinh doanh và chi tiêu sinh hoạt, đòi hỏi cơ chế bóc tách chi tiêu cá nhân kết hợp sự xác nhận của chủ hộ (HITL).
3. *Thiếu cơ chế đối soát độc lập:* Dữ liệu tự kê khai thiếu chứng từ đối chứng độc lập khiến tổ chức tín dụng khó xác minh độ tin cậy của dòng tiền, dẫn đến thời gian thẩm định kéo dài.

BelieveLedger được xây dựng như một *Hạ tầng trung gian chuẩn hóa dữ liệu dòng tiền*. Hệ thống hỗ trợ thu thập dữ liệu đa nguồn, đối soát tam giác $O(N)$, khử trùng lặp giao dịch, tạo bằng chứng kiểm toán bằng cây Merkle RFC 6962 và kiểm soát quyền chia sẻ dữ liệu theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 & Nghị định số 356/2025/NĐ-CP (kế thừa từ Nghị định 13/2023/NĐ-CP).

== Kiến Trúc Phân Tầng Tổng Thể Hệ Thống
Hệ thống tuân thủ khung kiến trúc đa góc nhìn ISO/IEC/IEEE 42010:2022, phân tách ranh giới rõ ràng thành 5 tầng độc lập:

#align(center)[
  #block(
    fill: rgb("#f8fafc"),
    stroke: 0.8pt + rgb("#cbd5e1"),
    inset: (x: 8pt, y: 5pt),
    radius: 4pt,
    width: 100%,
    breakable: false,
    [
      #set text(size: 7.5pt)
      // Layer flow indicator
      #rect(fill: rgb("#ffffff"), stroke: 0.4pt + rgb("#cbd5e1"), radius: 2.5pt, width: 100%, inset: (x: 6pt, y: 2.5pt))[
        #grid(
          columns: (1fr, 1fr),
          align: (left + horizon, right + horizon),
          text(size: 6.8pt, fill: rgb("#334155"))[#sym.arrow.b *Luồng Lệnh Thẩm Định:* Top-Down DSS Request],
          text(size: 6.8pt, fill: rgb("#334155"))[#sym.arrow.t *Luồng Dữ Liệu Niêm Phong:* Bottom-Up Trust Data]
        )
      ]
      #v(3pt)
      #grid(
        columns: (1fr),
        gutter: 3.5pt,
        // Tier 5
        rect(fill: rgb("#f0fdf4"), stroke: 0.5pt + rgb("#16a34a"), radius: 2.5pt, width: 100%, inset: (x: 5pt, y: 3.5pt))[
          #grid(
            columns: (25%, 75%),
            gutter: 5pt,
            align: (left + horizon, left + horizon),
            [*TẦNG 5: TRÌNH DIỄN*\ #text(size: 6.5pt, fill: rgb("#16a34a"))[Presentation Layer]],
            grid(
              columns: (1fr, 1.15fr, 0.95fr),
              gutter: 3.5pt,
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#86efac"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Portal HKD*\ #text(size: 6.5pt)[Sổ S1a/S2a, Dòng tiền]]
              ],
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#86efac"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Bank Portal*\ #text(size: 6.5pt)[Thẩm định tín dụng, Merkle]]
              ],
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#86efac"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Tax Portal*\ #text(size: 6.5pt)[Tuân thủ K-Anonymity]]
              ]
            )
          )
        ],
        // Tier 4
        rect(fill: rgb("#eff6ff"), stroke: 0.5pt + rgb("#2563eb"), radius: 2.5pt, width: 100%, inset: (x: 5pt, y: 3.5pt))[
          #grid(
            columns: (25%, 75%),
            gutter: 5pt,
            align: (left + horizon, left + horizon),
            [*TẦNG 4: BẢO MẬT*\ #text(size: 6.5pt, fill: rgb("#2563eb"))[Security & Cryptography]],
            grid(
              columns: (1fr, 1.15fr, 0.95fr),
              gutter: 3.5pt,
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#93c5fd"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Cây Merkle RFC 6962*\ #text(size: 6.5pt)[Băm 0x00 lá / 0x01 nút]]
              ],
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#93c5fd"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Scoped Consent*\ #text(size: 6.5pt)[Phân quyền trường $<= 180$ ngày]]
              ],
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#93c5fd"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Server Masking*\ #text(size: 6.5pt)[Khử PII, HTTP 403 tức thì]]
              ]
            )
          )
        ],
        // Tier 3
        rect(fill: rgb("#faf5ff"), stroke: 0.5pt + rgb("#9333ea"), radius: 2.5pt, width: 100%, inset: (x: 5pt, y: 3.5pt))[
          #grid(
            columns: (25%, 75%),
            gutter: 5pt,
            align: (left + horizon, left + horizon),
            [*TẦNG 3: PHÂN TÍCH*\ #text(size: 6.5pt, fill: rgb("#9333ea"))[Core Financial Analytics]],
            grid(
              columns: (1fr, 1.15fr, 0.95fr),
              gutter: 3.5pt,
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#d8b4fe"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Đối Soát Tam Giác O(N)*\ #text(size: 6.5pt)[Gom lô POS/TMĐT ($T+1..T+3$, trễ 1--3 ngày)]]
              ],
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#d8b4fe"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Bộ 3 Chỉ Báo Bán Lẻ*\ #text(size: 6.5pt)[TSR Tukey, Gap, Split]]
              ],
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#d8b4fe"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*FCFDS & Mạch Ngắt*\ #text(size: 6.5pt)[Đèn giao thông FHS 5 trụ cột]]
              ]
            )
          )
        ],
        // Tier 2
        rect(fill: rgb("#fff7ed"), stroke: 0.5pt + rgb("#ea580c"), radius: 2.5pt, width: 100%, inset: (x: 5pt, y: 3.5pt))[
          #grid(
            columns: (25%, 75%),
            gutter: 5pt,
            align: (left + horizon, left + horizon),
            [*TẦNG 2: CHUẨN HÓA*\ #text(size: 6.5pt, fill: rgb("#ea580c"))[Normalization & HITL]],
            grid(
              columns: (1fr, 1.15fr, 0.95fr),
              gutter: 3.5pt,
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#fdba74"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*NLP & Regex Pipeline*\ #text(size: 6.5pt)[Khử nhiễu mô tả giao dịch]]
              ],
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#fdba74"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Khử Trùng Lặp 2D*\ #text(size: 6.5pt)[Băm `SHA-256(u||d||a||m)`]]
              ],
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#fdba74"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Hàng Đợi HITL*\ #text(size: 6.5pt)[Chủ hộ duyệt khi $p < 0.80$]]
              ]
            )
          )
        ],
        // Tier 1
        rect(fill: rgb("#f1f5f9"), stroke: 0.5pt + rgb("#475569"), radius: 2.5pt, width: 100%, inset: (x: 5pt, y: 3.5pt))[
          #grid(
            columns: (25%, 75%),
            gutter: 5pt,
            align: (left + horizon, left + horizon),
            [*TẦNG 1: TIẾP NHẬN*\ #text(size: 6.5pt, fill: rgb("#475569"))[Multi-Source Ingestion]],
            grid(
              columns: (1fr, 1.15fr, 0.95fr),
              gutter: 3.5pt,
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#cbd5e1"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Tier 1A: Open Banking*\ #text(size: 6.5pt)[REST API, OAuth 2.0 / mTLS]]
              ],
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#cbd5e1"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Tier 1B: HĐĐT XML*\ #text(size: 6.5pt)[XAdES C14N SHA-256 Digest]]
              ],
              rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#cbd5e1"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[*Tier 2/3: POS & CSV*\ #text(size: 6.5pt)[Webhook TMĐT, Bảng kê]]
              ]
            )
          )
        ]
      )
      #v(2.5pt)
      #text(size: 7.2pt, fill: rgb("#64748b"), style: "italic")[
        Sơ đồ 1: Kiến trúc phân tầng tổng thể hệ thống BelieveLedger theo chuẩn mực ISO/IEC/IEEE 42010:2022
      ] <fig_1>
    ]
  )
]

== Căn Cứ Pháp Lý Thực Định Và Chuẩn Mực Thể Chế
Hệ thống BelieveLedger được xây dựng và vận hành hoàn toàn dựa trên khung khổ pháp luật thực định đang có hiệu lực thi hành tại Việt Nam:

+ *Thủ tướng Chính phủ (2022) - Quyết định số 508/QĐ-TTg, Quốc hội (2025) - Nghị quyết số 198/2025/QH15 & Chính phủ (2026) - Nghị định số 141/2026/NĐ-CP:* Phê duyệt Chiến lược cải cách hệ thống thuế đến năm 2030; chính thức bãi bỏ phương pháp thuế khoán từ ngày 01/01/2026, chuyển sang cơ chế tự khai, tự nộp theo doanh thu thực tế; bãi bỏ lệ phí môn bài và cung cấp nền tảng kế toán số dùng chung miễn phí cho hộ kinh doanh [#link(<ref_13>)[13], #link(<ref_3>)[3], #link(<ref_13b>)[13b]].
+ *Bộ Tài chính (2025, 2021b) - Thông tư số 152/2025/TT-BTC & Thông tư số 40/2021/TT-BTC:* Quy định chế độ kế toán mới cho hộ kinh doanh có hiệu lực từ 01/01/2026 (thay thế Thông tư 88/2021/TT-BTC). Chuẩn hóa hệ thống mẫu sổ pháp định bắt buộc gồm Mẫu S1a-HKD (doanh thu bán hàng hóa, dịch vụ cho hộ thuộc diện miễn thuế hoặc kê khai có doanh thu $<= 1$ tỷ đồng/năm theo Nghị định 141/2026/NĐ-CP) và Mẫu S2a-HKD (doanh thu và tính thuế GTGT, TNCN đối với hộ có doanh thu $> 1$ tỷ đồng/năm). Phân loại chính xác doanh thu theo 4 nhóm ngành nghề tính thuế quy định tại Phụ lục I Thông tư 40/2021/TT-BTC: (1) Phân phối hàng hóa 1% GTGT, 0.5% TNCN; (2) Dịch vụ, xây dựng 5% GTGT, 2% TNCN; (3) Sản xuất, vận tải, F&B 3% GTGT, 1.5% TNCN; (4) Hoạt động kinh doanh khác 2% GTGT, 1% TNCN [#link(<ref_8>)[8], #link(<ref_9>)[9]]. Thời hạn lưu trữ điện tử tối thiểu 05 năm theo Luật Kế toán 2015 #link(<ref_4>)[\[4\]].
+ *Quốc hội (2025) - Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, Chính phủ (2025) - Nghị định số 356/2025/NĐ-CP & Nghị định số 13/2023/NĐ-CP:* Luật hóa và mở rộng toàn diện quyền của chủ thể dữ liệu (Điều 9: quyền được biết, đồng ý, truy cập, rút lại sự đồng ý, xóa dữ liệu); nguyên tắc xử lý dữ liệu cá nhân theo phạm vi đồng thuận không chọn sẵn (explicit opt-in theo Khoản 3 Điều 6 Nghị định 356/2025/NĐ-CP); cơ chế rút lại sự đồng ý tức thì (Instant Revocation); và quy định bắt buộc về lập Hồ sơ Đánh giá tác động xử lý dữ liệu cá nhân (DPIA) gửi Cục An ninh mạng và phòng, chống tội phạm sử dụng công nghệ cao (A05) - Bộ Công an [#link(<ref_6>)[6], #link(<ref_6b>)[6b], #link(<ref_6c>)[6c]]. BelieveLedger giữ vai trò pháp lý là Bên Xử lý Dữ liệu Cá nhân theo sự ủy quyền hợp pháp của Chủ hộ kinh doanh.
+ *Quốc hội (2024) - Luật Các tổ chức tín dụng số 32/2024/QH15:* Hiệu lực từ 01/07/2024; xác định thẩm quyền quyết định cấp tín dụng, phê duyệt giải ngân và định giá lãi suất thuộc độc quyền của Tổ chức tín dụng; khẳng định BelieveLedger là Hệ thống Hỗ trợ Ra Quyết định (DSS), không tự động giải ngân và không thay thế vai trò thẩm định của TCTD #link(<ref_1>)[\[1\]].
+ *Quốc hội (2023) - Luật Giao dịch điện tử số 20/2023/QH15 & Bộ Tài chính (2021c) - Thông tư số 78/2021/TT-BTC, Nghị định số 123/2020/NĐ-CP:* Xác lập giá trị pháp lý của thông điệp dữ liệu điện tử tương đương bản gốc (Điều 9--13), chữ ký điện tử an toàn (Điều 22--25) [#link(<ref_2>)[2]]; chuẩn hóa định dạng hóa đơn điện tử XML, chuẩn Canonical XML (C14N) và mã băm toàn vẹn SHA-256 DigestValue [#link(<ref_7>)[7], #link(<ref_10>)[10]].
+ *Thủ tướng Chính phủ (2023) - Quyết định số 11/2023/QĐ-TTg & Ngân hàng Nhà nước Việt Nam (2025) - Thông tư số 27/2025/TT-NHNN:* Quy định mức giao dịch có giá trị lớn từ 400 triệu đồng trở lên (QĐ 11) và giao dịch chuyển tiền điện tử từ 500 triệu đồng trở lên (TT 27/2025 thay thế TT 09/2023) phải báo cáo theo Luật Phòng, chống rửa tiền số 14/2022/QH15 [#link(<ref_5>)[5], #link(<ref_11>)[11], #link(<ref_12>)[12]]. Hệ thống tích hợp các ngưỡng này để nhận diện giao dịch đột biến phục vụ rà soát rủi ro dòng tiền.
+ *Ngân hàng Nhà nước Việt Nam (2023b) - Thông tư số 06/2023/TT-NHNN & Thủ tướng Chính phủ (2020) - Quyết định số 749/QĐ-TTg:* Quy định hoạt động cho vay qua phương tiện điện tử đối với các khoản vay nhỏ phục vụ đời sống/sản xuất kinh doanh của TCTD #link(<ref_14>)[\[14\]]; thúc đẩy Chương trình Chuyển đổi số quốc gia trong lĩnh vực tài chính - ngân hàng #link(<ref_15>)[\[15\]].

#legal-basis[
  Kiến trúc hệ thống của BelieveLedger được thiết kế nhằm cụ thể hóa các quy định pháp lý nêu trên thành các điều kiện kỹ thuật nhất quán trong hệ thống, bảo đảm tính minh bạch và độ tin cậy của sổ sách kế toán cùng hồ sơ dữ liệu dòng tiền.
]

== Bảng 1: Đối Chiếu Quy Định Pháp Lý Thực Định Và Thiết Kế Hệ Thống <tbl_1>

#table(
  columns: (1.2fr, 0.9fr, 1.9fr, 1.7fr, 1.5fr),
  table.header(
    [Văn Bản Pháp Quy],
    [Điều Khoản],
    [Yêu Cầu Kỹ Thuật Pháp Định],
    [Phân Hệ Chức Năng],
    [Phương Pháp Kiểm Tra & Tiêu Chuẩn]
  ),
  [Luật Quản lý thuế số 38/2019 & QĐ 508/QĐ-TTg],
  [Điều 51 & Điều 91; Lộ trình bỏ khoán],
  [Tự động đối soát dòng tiền và hóa đơn điện tử khởi tạo từ máy tính tiền; chuẩn bị dữ liệu phục vụ tự kê khai.],
  [Phân Hệ Quản Lý Dữ Liệu Kê Khai Thuế],
  [Kiểm thử đối soát hóa đơn điện tử và bảng kê dòng tiền theo quý],

  [Thông tư 152/2025/TT-BTC & Thông tư 40/2021/TT-BTC],
  [Mẫu sổ kế toán S1a-HKD & S2a-HKD],
  [Tự động ghi sổ Mẫu S1a-HKD (doanh thu miễn thuế <= 1 tỷ) và Mẫu S2a-HKD (tính thuế % doanh thu > 1 tỷ theo 4 nhóm ngành); hỗ trợ kê khai thuế điện tử khi bãi bỏ thuế khoán.],
  [Phân Hệ Kết Xuất Sổ Kế Toán Số],
  [Kiểm chuẩn cấu trúc xuất biểu mẫu S1a-HKD/S2a-HKD và phân bổ thuế theo Phụ lục I TT 40],

  [Luật 91/2025/QH15 & Nghị định 13/2023/NĐ-CP],
  [Điều 9, Điều 17 & Điều 38 (DPIA)],
  [Thu thập sự đồng thuận theo mục đích cụ thể; thu hồi tức thì; phân quyền theo trường; sẵn sàng Hồ sơ DPIA cho Cục A05.],
  [Phân Hệ Quản Lý Ủy Quyền Dữ Liệu],
  [Kiểm tra thu hồi quyền truy cập (HTTP 403) và che dữ liệu máy chủ],

  [Luật Các TCTD số 32/2024/QH15],
  [Thẩm quyền thẩm định & cấp tín dụng],
  [Định vị hệ thống hỗ trợ ra quyết định (DSS); minh bạch 5 trụ cột FHS; không tự động giải ngân; bảo lưu quyền quyết định cho TCTD.],
  [Phân Hệ Đánh Giá Hộ Chiếu Tín Dụng],
  [Kiểm định tính toán 5 trụ cột FHS và giải trình mã Reason Codes 2 chiều],

  [Thông tư 78/2021/TT-BTC & NĐ 123/2020/NĐ-CP],
  [Chuẩn XML Hóa đơn điện tử],
  [Chuẩn hóa C14N XML, đối soát DigestValue SHA-256 trên thẻ `<DLHDon>`, xác thực chữ ký số X.509 RSA, loại trừ hóa đơn hủy Status=4.],
  [Phân Hệ Xác Thực Hóa Đơn Điện Tử],
  [Kiểm chuẩn cấu trúc C14N XML, chữ ký số X.509 RSA và mã trạng thái],

  [QĐ 11/2023/QĐ-TTg, TT 27/2025 & Luật PCRT 2022],
  [Giám sát giao dịch lớn],
  [Nhận diện và cắm cờ cảnh báo giao dịch giá trị lớn vượt ngưỡng 400 - 500 triệu đồng; phục vụ cán bộ tín dụng rà soát dòng tiền bất thường.],
  [Phân Hệ Giám Sát Dòng Tiền Lớn & Dị Biệt],
  [Kiểm thử ngưỡng cảnh báo 400 - 500 triệu VNĐ và phát hiện ngoại lai Robust MAD]
)

== Đối Chuẩn Kiến Trúc Kỹ Thuật

=== Lớp Trung Gian Dữ Liệu Trung Lập Đa Nguồn
BelieveLedger được thiết kế như một *hạ tầng trung gian chuẩn hóa dữ liệu dòng tiền đa nguồn*, phân định ranh giới giữa các hệ thống ghi nhận giao dịch tại chỗ và cơ sở dữ liệu tín dụng tập trung:
- *Phân tách với các giải pháp POS/kế toán đơn lẻ:* Các phần mềm bán hàng hoặc kế toán đóng gói nội bộ thường chỉ ghi nhận dữ liệu trong khuôn khổ ứng dụng của hãng. Trong thực tế, hộ kinh doanh vận hành đa kênh đồng thời: bán lẻ qua POS, thanh toán chuyển khoản qua VietQR, bán hàng qua sàn TMĐT và thanh toán tiền hàng qua tài khoản ngân hàng. Từng ứng dụng riêng lẻ chỉ nắm giữ một phần dữ liệu rời rạc. BelieveLedger đóng vai trò là cầu nối trung gian độc lập, thu thập và đối soát dữ liệu từ nhiều nguồn về một cấu trúc dữ liệu thống nhất.
#v(2pt)
*Bảng 2: Đối chuẩn kiến trúc kỹ thuật giữa BelieveLedger và các giải pháp liên quan* <tbl_2>
#v(2pt)

#table(
  columns: (1.1fr, 1.4fr, 1.4fr, 1.7fr),
  table.header(
    [Tiêu Chí Kiến Trúc],
    [Mô Hình ERP/POS Đóng],
    [Hệ Thống Báo Cáo Tín Dụng Tập Trung],
    [BelieveLedger (Kiến trúc phân tách DSS)]
  ),
  [Mô hình kiến trúc],
  [Cơ sở dữ liệu nguyên khối, dữ liệu khép kín trong phân hệ của nhà cung cấp.],
  [Kho dữ liệu quan hệ tập trung quốc gia, cập nhật theo kỳ báo cáo định kỳ.],
  [Kiến trúc hướng sự kiện trung lập, hỗ trợ phân tách tầng.],

  [Phạm vi nguồn dữ liệu],
  [Chỉ giới hạn trong nội bộ ứng dụng POS hoặc phần mềm kế toán của hãng.],
  [Dữ liệu dư nợ, phân loại nhóm nợ và lịch sử quan hệ tín dụng tại các TCTD.],
  [Đa kênh thực tế: Open Banking REST API, HĐĐT XML (XAdES), POS Webhook, sao kê CSV.],

  [Đối tượng phân tích],
  [Người dùng đã sử dụng phần mềm đóng gói nội bộ tối thiểu từ 6 đến 12 tháng.],
  [Khách hàng đã có lịch sử phát sinh quan hệ tín dụng chính thức với ngân hàng.],
  [Hộ kinh doanh vận hành dòng tiền thực tế nhưng chưa có lịch sử tín dụng ngân hàng.],

  [Chuẩn hóa sổ pháp định],
  [Yêu cầu mua module kế toán đóng gói, cấu hình biểu mẫu phức tạp.],
  [Không cung cấp chức năng kế toán pháp định hay hạch toán thuế.],
  [Tự động kết xuất Sổ S1a-HKD (<= 1 tỷ) và S2a-HKD (> 1 tỷ) chuẩn Thông tư 152/2025/TT-BTC & Thông tư 40/2021/TT-BTC.],

  [Cơ chế kiểm chứng dữ liệu],
  [Kiểm soát phân quyền tài khoản người dùng ứng dụng nội bộ.],
  [Quy trình đối soát báo cáo định kỳ theo lô của các tổ chức tín dụng thành viên.],
  [Nguyên lý Mỏ neo 3 tầng, đối soát tam giác O(N), cây Merkle RFC 6962 O(log N).],

  [Quản trị quyền riêng tư],
  [Chính sách điều khoản dịch vụ nội bộ của phần mềm.],
  [Quy chế bảo mật thông tin nội bộ của hệ thống thông tin Ngân hàng Nhà nước.],
  [Ủy quyền có phạm vi, thời hạn <= 180 ngày, thu hồi tức thì HTTP 403.]
)

=== Chức Năng Cốt Lõi
Hệ thống hỗ trợ đồng thời hai nhu cầu căn bản của hộ kinh doanh:
+ *Nhu cầu thường xuyên - Sổ kế toán số:* Công cụ lập sổ kế toán số, kết xuất sổ chuẩn Mẫu S1a-HKD (doanh thu bán hàng hóa, dịch vụ cho hộ <= 1 tỷ đồng) và Mẫu S2a-HKD (tính thuế % trên doanh thu cho hộ > 1 tỷ đồng) theo đúng Thông tư 152/2025/TT-BTC và Thông tư 40/2021/TT-BTC. Hỗ trợ hộ kinh doanh tự kê khai minh bạch khi bãi bỏ thuế khoán theo Nghị quyết 198/2025/QH15 & Nghị định 141/2026/NĐ-CP.
+ *Nhu cầu định kỳ - Hộ chiếu tín dụng số:* Hộ chiếu tín dụng số tổng hợp 5 nhóm chỉ báo định lượng:
  1. *Độ ổn định doanh thu ($S_"rev"$):* Hệ số biến thiên doanh thu qua các chu kỳ kinh doanh.
  2. *Khả năng thanh khoản ($S_"liq"$):* Tỷ suất dòng tiền thuần và số ngày đệm tiền mặt an toàn.
  3. *Hiệu quả kinh doanh & chi phí ($S_"eff"$):* Tỷ lệ chi phí vận hành trên doanh thu.
  4. *Mức độ kỷ luật tài chính ($S_"disc"$):* Mức độ biến động dị biệt và tuân thủ nghĩa vụ thuế.
  5. *Chất lượng & nguồn gốc xác thực dữ liệu ($S_"data"$):* Tỷ trọng dữ liệu mỏ neo có chữ ký số xác thực từ ngân hàng và cơ quan thuế.

=== Ranh Giới Hoạt Động & Trách Nhiệm Pháp Lý
Nhằm tuân thủ Luật Các tổ chức tín dụng năm 2024 và các quy định liên quan, BelieveLedger xác định rõ 5 ranh giới vận hành:
- *Không nhận tiền gửi:* Hệ thống không mở tài khoản tiền gửi, không huy động vốn dưới bất kỳ hình thức nào.
- *Không giữ tiền thanh toán:* Hệ thống không giữ tiền trung gian của người dùng hay đối tác.
- *Không cấp vốn trực tiếp:* Hệ thống không cho vay, không tham gia hoạt động cho vay ngang hàng (P2P lending).
- *Không thay thế CIC:* Hệ thống không thực hiện xếp hạng tín nhiệm quốc gia, không lập danh sách đen tín dụng.
- *Không tự động phê duyệt tín dụng:* Hệ thống là *Hệ thống Hỗ trợ Ra Quyết định (DSS)*. Toàn bộ quyền quyết định cấp tín dụng, phê duyệt hạn mức và lãi suất thuộc về tổ chức tín dụng theo Luật Các TCTD số 32/2024/QH15.

=== Lựa Chọn Kiến Trúc Công Nghệ: Không Áp Dụng Blockchain
Hệ thống lựa chọn không áp dụng chuỗi khối (Blockchain) dựa trên các căn cứ thực tiễn và kỹ thuật:
- *Chi phí và tài nguyên vận hành:* Bán lẻ hộ kinh doanh có số lượng giao dịch nhỏ lẻ lớn. Blockchain làm tăng chi phí tính toán, phát sinh độ trễ xác nhận và tăng dung lượng lưu trữ không cần thiết cho quy mô này.
- *Phù hợp với quyền rút lại sự đồng thuận:* Tính chất không thể xóa dữ liệu của Blockchain xung đột với quyền yêu cầu xóa dữ liệu cá nhân khi người dùng thu hồi ủy quyền (theo Luật 91/2025/QH15 & Nghị định 356/2025/NĐ-CP).
- *Giải pháp thay thế phù hợp:* Hệ thống ứng dụng các kỹ thuật mật mã học chuẩn: *Mã băm SHA-256*, *Chữ ký số X.509 RSA/HMAC-SHA256* và *Nhật ký kiểm toán chỉ ghi thêm*. Phương án này bảo đảm tính toàn vẹn dữ liệu, thời gian phản hồi nhanh và chi phí hạ tầng hợp lý.

#tech-invariant[
  Mọi chỉ số tài chính do hệ thống tính toán đều dựa trên các công thức tất định từ dữ liệu giao dịch cụ thể, kèm mã băm SHA-256 đối soát nguồn gốc. Hệ thống không sử dụng các mô hình học sâu hộp đen để tính điểm tín dụng, bảo đảm mọi kết quả đều có thể giải trình rõ ràng theo thông lệ chấm điểm tín dụng #link(<ref_26>)[\[26\]], Luật 91/2025/QH15 và Nghị định 13/2023/NĐ-CP.
]

== Chu Trình Tuần Tự Tích Hợp Kỹ Thuật

Chu trình tương tác kỹ thuật giữa Hộ kinh doanh, Cổng Tiếp nhận, Động cơ Xử lý & Tương tác Người - Máy, Động cơ Niêm phong Merkle và Cổng Thẩm định Ngân hàng được thể hiện qua lược đồ tích hợp:

#align(center)[
  #block(
    fill: rgb("#f8fafc"),
    stroke: 0.8pt + rgb("#cbd5e1"),
    inset: (x: 8pt, y: 6pt),
    radius: 4pt,
    width: 100%,
    breakable: false,
    [
      #set text(size: 7.5pt)
      // Top topology banner showing end-to-end integration
      #rect(fill: rgb("#ffffff"), stroke: 0.4pt + rgb("#cbd5e1"), radius: 2.5pt, width: 100%, inset: (x: 4pt, y: 3pt))[
        #grid(
          columns: (1fr, auto, 1.15fr, auto, 1.25fr, auto, 1.15fr, auto, 1fr),
          gutter: 2pt,
          align: center + horizon,
          rect(fill: rgb("#eff6ff"), stroke: 0.35pt + rgb("#2563eb"), radius: 2pt, inset: (x: 3pt, y: 2pt))[*HKD Client*],
          text(size: 6.5pt, fill: rgb("#94a3b8"))[#sym.arrow.r.l],
          rect(fill: rgb("#f1f5f9"), stroke: 0.35pt + rgb("#475569"), radius: 2pt, inset: (x: 3pt, y: 2pt))[*Ingestion Gateway*],
          text(size: 6.5pt, fill: rgb("#94a3b8"))[#sym.arrow.r.l],
          rect(fill: rgb("#fff7ed"), stroke: 0.35pt + rgb("#ea580c"), radius: 2pt, inset: (x: 3pt, y: 2pt))[*Processing & HITL*],
          text(size: 6.5pt, fill: rgb("#94a3b8"))[#sym.arrow.r.l],
          rect(fill: rgb("#faf5ff"), stroke: 0.35pt + rgb("#9333ea"), radius: 2pt, inset: (x: 3pt, y: 2pt))[*Merkle Engine*],
          text(size: 6.5pt, fill: rgb("#94a3b8"))[#sym.arrow.r.l],
          rect(fill: rgb("#f0fdf4"), stroke: 0.35pt + rgb("#16a34a"), radius: 2pt, inset: (x: 3pt, y: 2pt))[*Bank Portal*]
        )
      ]
      #v(3pt)
      #grid(
        columns: (1fr),
        gutter: 3pt,
        // Step 1
        rect(fill: rgb("#ffffff"), stroke: 0.45pt + rgb("#2563eb"), radius: 2.5pt, width: 100%, inset: (x: 6pt, y: 3.5pt))[
          #grid(
            columns: (1.6fr, 3.4fr),
            gutter: 6pt,
            align: (left + horizon, left + horizon),
            [
              #text(weight: "bold", fill: rgb("#2563eb"))[CHẶNG 1: SCOPED CONSENT] \
              #text(size: 6.5pt)[HKD #sym.arrow.r `POST /consents` #sym.arrow.r Gateway]
            ],
            [Khởi tạo ủy quyền: Chọn phạm vi trường `[basic_info, revenue_summary, cash_flow]`, thời hạn hiệu lực $<= 180$ ngày theo Luật 91/2025/QH15 & Nghị định 13/2023/NĐ-CP.]
          )
        ],
        // Step 2
        rect(fill: rgb("#ffffff"), stroke: 0.45pt + rgb("#475569"), radius: 2.5pt, width: 100%, inset: (x: 6pt, y: 3.5pt))[
          #grid(
            columns: (1.6fr, 3.4fr),
            gutter: 6pt,
            align: (left + horizon, left + horizon),
            [
              #text(weight: "bold", fill: rgb("#475569"))[CHẶNG 2: NẠP ĐA NGUỒN] \
              #text(size: 6.5pt)[Đa Nguồn #sym.arrow.r REST/XML #sym.arrow.r Gateway]
            ],
            [Tiếp nhận luồng giao dịch: Open Banking OAuth 2.0 / mTLS (Tier 1A), HĐĐT XML C14N SHA-256 DigestValue (Tier 1B), POS Webhook (Tier 2), bảng kê CSV (Tier 3).]
          )
        ],
        // Step 3
        rect(fill: rgb("#ffffff"), stroke: 0.45pt + rgb("#ea580c"), radius: 2.5pt, width: 100%, inset: (x: 6pt, y: 3.5pt))[
          #grid(
            columns: (1.6fr, 3.4fr),
            gutter: 6pt,
            align: (left + horizon, left + horizon),
            [
              #text(weight: "bold", fill: rgb("#ea580c"))[CHẶNG 3: KHỬ LẶP & HITL] \
              #text(size: 6.5pt)[Processing #sym.arrow.r Duyệt $p < 0.80$ #sym.arrow.r HKD]
            ],
            [Khử trùng lặp `SHA-256(u||d||a||m)`; bóc tách chi tiêu gia đình. Với giao dịch có độ tự tin $p < 0.80$, định tuyến vào hàng đợi HITL để chủ hộ duyệt danh mục.]
          )
        ],
        // Step 4
        rect(fill: rgb("#ffffff"), stroke: 0.45pt + rgb("#9333ea"), radius: 2.5pt, width: 100%, inset: (x: 6pt, y: 3.5pt))[
          #grid(
            columns: (1.6fr, 3.4fr),
            gutter: 6pt,
            align: (left + horizon, left + horizon),
            [
              #text(weight: "bold", fill: rgb("#9333ea"))[CHẶNG 4: ĐO LƯỜNG & BĂM] \
              #text(size: 6.5pt)[Processing #sym.arrow.r RFC 6962 #sym.arrow.r Merkle]
            ],
            [Tính FCFDS, kiểm tra mạch ngắt NCF, điểm FHS 5 trụ cột; đóng gói cấu trúc Merkle Tree RFC 6962 (băm lá `0x00`, nút `0x01`), chốt Merkle Root Hash làm mỏ neo toàn vẹn.]
          )
        ],
        // Step 5
        rect(fill: rgb("#ffffff"), stroke: 0.45pt + rgb("#16a34a"), radius: 2.5pt, width: 100%, inset: (x: 6pt, y: 3.5pt))[
          #grid(
            columns: (1.6fr, 3.4fr),
            gutter: 6pt,
            align: (left + horizon, left + horizon),
            [
              #text(weight: "bold", fill: rgb("#16a34a"))[CHẶNG 5: THẨM ĐỊNH TÍN DỤNG] \
              #text(size: 6.5pt)[Bank #sym.arrow.r Verify $O(log N)$ #sym.arrow.r Merkle]
            ],
            [Truy vấn hồ sơ qua `DataMaskingMiddleware` theo Consent; Cán bộ tín dụng thẩm tra Merkle Proof tại chỗ trong $O(log N)$ phép băm SHA-256 và ra quyết định cấp tín dụng.]
          )
        ]
      )
      #v(2.5pt)
      #text(size: 7.2pt, fill: rgb("#64748b"), style: "italic")[
        Sơ đồ 2: Chu trình tuần tự tích hợp kỹ thuật giữa các phân hệ BelieveLedger
      ] <fig_2>
    ]
  )
]

Chu trình tích hợp 5 bước từ cấp ủy quyền Scoped Consent đến thẩm tra Merkle Proof vận hành tự động với độ trễ phản hồi $t < 1.5$s, bảo đảm tính toàn vẹn dữ liệu và tuân thủ Luật 91/2025/QH15 & Nghị định 356/2025/NĐ-CP.

== Bảng 3: Ràng Buộc Kỹ Thuật Phi Chức Năng <tbl_3>

Bảng ràng buộc phi chức năng áp dụng trong thiết kế hệ thống:

#table(
  columns: (1.2fr, 1.1fr, 2.2fr, 1.5fr),
  table.header(
    [Ràng Buộc Kỹ Thuật],
    [Chỉ Số Đo Lường],
    [Quy Chuẩn Ràng Buộc],
    [Cơ Chế Thực Thi & Giám Sát]
  ),
  [Tính Giải Thích Được],
  [Bảng mã lý do hai chiều],
  [Không sử dụng mô hình học sâu hộp đen trong tính điểm tín dụng. 100% công thức định lượng tất định từ dữ liệu kế toán thực tế.],
  [Cung cấp mã PR-01..PR-05 (tích cực) và AR-01..AR-06 (rủi ro) kèm khuyến nghị số liệu định lượng.],

  [Kiểm Soát Người - Máy],
  [Xác suất tin cậy NLP\ ($p in [0.0, 1.0]$)],
  [Mọi giao dịch có độ tự tin $p < 0.80$ được đưa vào hàng đợi HITL để chủ hộ xác nhận.],
  [Giao diện HITL hàng đợi; ghi nhớ thói quen phân loại tại Tầng 0; không tự động phán đoán khi mơ hồ.],

  [Vòng Đời Mô Hình Học Máy],
  [Điểm F1-Score & Accuracy\ kiểm thử đối chuẩn],
  [Dữ liệu điều chỉnh lưu tại vùng đệm cách ly. Mô hình mới chỉ kích hoạt khi $"F1"_"mới" >= "F1"_"Rule" + 0.05$ và $"Acc"_"mới" >= "Acc"_"cũ"$.],
  [Kiểm định đối chuẩn tự động; phiên bản hóa trọng số kèm mã băm SHA-256.],

  [Tối Thiểu Hóa Dữ Liệu],
  [Phạm vi trường chia sẻ],
  [Chỉ thu thập các trường phục vụ kế toán và dòng tiền. Lọc và che dữ liệu trực tiếp tại tầng máy chủ.],
  [Chặn truy vấn tức thì (HTTP 403) khi Consent hết hạn hoặc bị thu hồi; không lưu trữ vị trí GPS, danh bạ.],

  [Ranh Giới Nghiệp Vụ DSS],
  [Thẩm quyền giải ngân &\ phê duyệt hạn mức],
  [Hệ thống là Hệ Thống Hỗ Trợ Ra Quyết Định (DSS); không tự động cấp hạn mức tín dụng hoặc giải ngân tiền vay.],
  [Tuân thủ quy định Luật Các TCTD số 32/2024/QH15; quyền phê duyệt tín dụng thuộc về TCTD.]
)

#pagebreak()
= Tiếp Nhận Và Chuẩn Hóa Dữ Liệu Đa Nguồn

== Phân Tầng Nguồn Dữ Liệu Và Nguyên Lý Mỏ Neo
Hệ thống phân chia dữ liệu đầu vào thành 3 tầng theo *Nguyên lý Mỏ neo*: Dữ liệu tự kê khai không được tự nâng mức tin cậy nếu thiếu dữ liệu đối soát độc lập từ bên thứ ba (ngân hàng, hóa đơn điện tử).

Hệ thống xác định hệ số tin cậy mỏ neo $S_"trust"$ cho từng giao dịch dựa trên nguồn tiếp nhận và chứng từ kiểm chứng kèm theo:

$ S_"trust"(s, c) = cases(
  0.95 & "khi" s = upright("Tier 1A") " (Open API Ngân hàng)",
  0.90 & "khi" s = upright("Tier 1B") " (Hóa đơn điện tử XML)",
  0.75 & "khi" s = upright("Tier 2") " (POS / TMĐT có đối soát)",
  0.60 & "khi" s = upright("Tier 3") " và có chứng từ (" c = 1 ")",
  0.35 & "khi" s = upright("Tier 3") " và không có chứng từ (" c = 0 ")"
) $
trong đó $s$ là tầng nguồn dữ liệu, $c in {0, 1}$ là chỉ báo chứng từ đối chứng kèm theo ($c = 1$ nếu có chứng từ hợp lệ, $c = 0$ nếu không có).

*Bảng 4: Phân loại chi tiết các tầng dữ liệu theo mức độ tin cậy và mỏ neo đối soát* <tbl_4>

#table(
  columns: (1fr, 1.4fr, 2fr, 0.8fr, 1.8fr),
  table.header(
    [Tầng Dữ Liệu],
    [Nguồn Dữ Liệu],
    [Phương Thức Kỹ Thuật Xác Thực],
    [Hệ Số Gốc],
    [Phạm Vi Sử Dụng Trong Thẩm Định]
  ),
  [Tier 1A],
  [Open API Ngân hàng],
  [OAuth 2.0 / mTLS, PKCE, ký số HMAC-SHA256 theo Thông tư 64/2024/TT-NHNN],
  [0.95],
  [Mỏ neo pháp lý chính thức cho thẩm định cấp tín dụng ngân hàng],

  [Tier 1B],
  [Hóa đơn điện tử (e-Invoice)],
  [Chữ ký số XML X.509 RSA-SHA256, DigestValue C14N theo Thông tư 78/2021/TT-BTC],
  [0.90],
  [Mỏ neo đối soát doanh thu bán hàng hợp pháp và nghĩa vụ thuế thực tế],

  [Tier 2],
  [Phần mềm POS / Sàn TMĐT (KiotViet, Shopee)],
  [Webhook tích hợp ký số HMAC, đối chiếu chéo với dòng tiền ngân hàng],
  [0.75],
  [Sử dụng trong phân tích tín dụng khi tỷ lệ khớp dòng tiền ngân hàng $>= 70%$],

  [Tier 3],
  [Tệp sao kê CSV / Excel tự nạp],
  [Phân tích cú pháp Regex, chuẩn hóa tiếng Việt, kiểm định phân phối Benford và ngoại lai MAD],
  [0.35],
  [Chỉ dùng tham khảo; khi có hóa đơn hoặc chứng từ hợp lệ đính kèm nâng lên 0,60; cần đối chứng với mỏ neo Tier 1 hoặc Tier 2]
)

#tech-invariant[
  *Nguyên tắc chuyển tiếp khi chưa có Open API Ngân hàng:* Trong giai đoạn hiện nay, khi kết nối trực tiếp Core Banking theo OAuth 2.0 / mTLS (TT 64/2024/TT-NHNN) chưa được thiết lập chính thức với từng ngân hàng đối tác, tệp sao kê ngân hàng do hộ kinh doanh tự nạp *không được mặc nhiên hưởng* hệ số mỏ neo Tier 1A. Dữ liệu này chỉ được xét nâng hạng khi vượt qua cơ chế *mỏ neo đối soát độc lập*: khớp dòng tiền với ít nhất một nguồn dữ liệu thứ hai (POS hoặc hóa đơn điện tử) trong cửa sổ 3–7 ngày, đồng thời đạt kiểm định phân phối Benford và niêm phong toàn vẹn bằng mã băm Merkle. Hồ sơ nào thiếu mỏ neo đối soát sẽ giữ nguyên phân hạng Tier 3 với phạm vi sử dụng tham khảo nội bộ, đúng theo Nguyên lý Mỏ neo. Kết quả xếp hạng của từng hồ sơ luôn hiển thị rõ nguồn gốc dữ liệu và phương thức kiểm chứng tương ứng, bảo đảm bên thẩm định phân biệt được dữ liệu kết nối trực tiếp với dữ liệu tự khai có đối soát.
]

#tech-invariant[
  *Phạm vi xác thực hóa đơn điện tử giai đoạn hiện hành:* Quy trình kiểm tra hóa đơn điện tử XML mô tả tại mục Xác Thực Chữ Ký Số áp dụng đầy đủ bước 1 (chuẩn hóa C14N), bước 2 (đối soát DigestValue SHA-256) và bước 4 (mã trạng thái hóa đơn). Bước 3 — xác thực chứng thư số X.509 với hạ tầng khóa công khai của Tổng cục Thuế — được triển khai theo lộ trình khi hoàn tất thủ tục kết nối thử nghiệm với Cổng thông tin hóa đơn điện tử quốc gia; cho đến thời điểm đó, mọi kết quả kiểm tra hóa đơn đều được gắn nhãn trạng thái minh bạch về phạm vi đã xác thực, và hóa đơn chỉ được xếp Tier 1B khi kèm mã của cơ quan thuế (MCCQT) hợp lệ về cấu trúc — không có hóa đơn nào được công nhận "đã xác thực mật mã đầy đủ" trước khi bước 3 hoàn tất.
]

== Chuẩn Hóa Dữ Liệu, Khử Trùng Lặp Và Lưu Vết Nguồn Gốc
Quy trình chuẩn hóa dữ liệu gồm 4 bước:
+ *Chuẩn hóa cấu trúc dữ liệu giao dịch:* Mọi nguồn dữ liệu đầu vào (kết nối API, hóa đơn điện tử XML, tệp sao kê CSV/Excel) được quy chuẩn về một cấu trúc giao dịch thống nhất:
  $ T = (i, t, a, c, s, d_"gốc", d_"chuẩn", h) $
  trong đó $i$ là mã định danh giao dịch, $t$ là thời điểm phát sinh, $a$ là số tiền, $c$ là danh mục phân loại, $s$ là nguồn tiếp nhận dữ liệu, $d_"gốc"$ là chuỗi diễn giải ban đầu, $d_"chuẩn"$ là chuỗi đã chuẩn hóa nội dung, và $h$ là mã băm bảo đảm tính toàn vẹn.
+ *Khử trùng lặp giao dịch:* Tránh ghi nhận trùng doanh thu khi người dùng vừa kết nối API vừa tải tệp sao kê:
  $ h = upright("SHA-256")(u || d || a || m) $
  trong đó $u$ là mã định danh người dùng, $d$ là ngày giao dịch, $a$ là số tiền, và $m$ là chuỗi nội dung đã chuẩn hóa.
  Cơ sở dữ liệu áp dụng ràng buộc duy nhất trên cặp khóa định danh người dùng và mã băm giao dịch.
+ *Bảo toàn múi giờ kinh doanh chuẩn Việt Nam (ICT, UTC+7):* Mọi kỳ kế toán, mốc chốt doanh thu và chuỗi thời gian đều được chuẩn hóa thống nhất về múi giờ ICT (UTC+7). Quy chuẩn này tránh sai lệch thời điểm ghi nhận giao dịch phát sinh vào đầu ngày (00:00 đến 06:59 sáng), đảm bảo phân định chính xác ranh giới các kỳ tính thuế tháng và quý.
+ *Lưu trữ liên kết nguồn gốc chứng từ:* Mỗi bản ghi giao dịch kế toán được liên kết với mã định danh chứng từ gốc và chỉ mục lưu trữ tương ứng để phục vụ đối soát kiểm tra khi có yêu cầu.

== Chuẩn Hóa Nội Dung Chuyển Khoản Ngân Hàng
Chuỗi mô tả giao dịch ngân hàng tại Việt Nam thường chứa mã điều hướng và từ viết tắt. Hệ thống xử lý qua 3 bước:
- *Loại bỏ mã điều hướng hệ thống:* Loại bỏ các tiền tố kỹ thuật tự sinh bằng biểu thức chính quy (Regex): `FT\d{10,}`, `Trace\s*\d+`, `MBVCB\.\d+`, `NAPAS\s*\d+`, `CT DEN:\s*\d+`.
- *Khử dấu tiếng Việt:* Chuyển đổi các ký tự tiếng Việt có dấu sang dạng không dấu (chuẩn ASCII), duy trì tính nhất quán khi so khớp từ khóa nghiệp vụ.
- *Từ điển viết tắt chuyên biệt cho hộ kinh doanh Việt Nam:*
  - Doanh thu: `pos-kiotviet`, `shopeepay`, `tiktokshop`, `ck tien hang`, `tt don`, `bill ban`.
  - Chi phí vận hành: `evn`, `dien luc`, `sawaco`, `tien nuoc`, `nhap nvl`, `tt ncc`, `mua hang`.
  - Chi phí nhân sự: `tam ung luong`, `ung luong`, `tl thuong`, `tien thuong`, `ck luong`, `lh thang`.
  - Thuế & Nhà nước: `thue gtgt`, `thue tncn`, `thue mon bai`, `kbnn`, `bhxh`, `bhyt`.
  - Dòng tiền tài chính & phi doanh thu: `tat toan khoan vay`, `lai vay`, `giai ngan`, `rut von`, `chuyen tien noi bo`.

== Thuật Toán Đối Soát Tam Giác Tuyến Tính O(N)
Để tránh chi phí tính toán lớn khi duyệt lặp lồng nhau, hệ thống đối soát dữ liệu đa nguồn bằng bảng băm đảo 2 chiều với độ phức tạp $O(N)$:
+ *Phân vùng thời gian:* Gom nhóm giao dịch ngân hàng vào các cửa sổ thời gian $W$ (mặc định $W = 5$ ngày):
  $ b_t = floor(d / W) $
  trong đó $d$ là số thứ tự ngày theo lịch chuẩn (tính từ mốc mỏ neo). Khoảng thời gian này giúp bù trừ độ trễ quyết toán liên ngân hàng và chu kỳ chuyển tiền định kỳ.
+ *Phân dải số tiền theo thang logarit:* Sử dụng hàm băm logarit số tiền với cơ số 1.15:
  $ b_a = floor(log_(1.15) (max(a, 1.0))) $
  *Cơ sở phương pháp:* Cơ số 1.15 tương ứng mỗi ô đại diện cho mức biến thiên $+15%$. Khi tra cứu các ô liền kề $b_a - 1, b_a, b_a + 1$, không gian tìm kiếm bao phủ dải giá trị $[1.15^(-1), 1.15^1] approx [0.87, 1.15]$, bao quát khoảng khấu trừ phí quẹt POS (1.65%--2.2%) và phí dịch vụ sàn TMĐT (8%--15%).
+ *Không gian tìm kiếm 9 ô lân cận:* Với mỗi giao dịch bán hàng (POS, TMĐT, HĐĐT) tại tọa độ $(b'_t, b'_a)$, giải thuật chỉ cần quét 9 ô xung quanh:
  $ (b'_t + Delta b, b'_a + Delta a) quad "với" quad Delta b in {-1, 0, 1}, quad Delta a in {-1, 0, 1} $
  Điều kiện khớp: $|d_t - d_b| <= W$ và $|a_t - a_b| / max(a_t, a_b, 1.0) <= 0.05$.
+ *Cơ chế chống ghép lặp:* Hệ thống lưu vết các giao dịch ngân hàng đã khớp, tránh việc một khoản tiền ngân hàng bị dùng để đối soát trùng cho nhiều đơn hàng khác nhau.

#callout(title: "Thuật Toán 1: Đối Soát Tam Giác Tuyến Tính O(N) Bằng Bảng Băm Đảo 2 Chiều", stroke-color: rgb("#0284c7"), fill-color: rgb("#f8fafc"))[
#set text(size: 8.5pt)
*Đầu vào:* Tập giao dịch ngân hàng $B$, tập giao dịch bán lẻ/hóa đơn $T$, cửa sổ thời gian $W$ (ngày), sai số cho phép $epsilon = 0.05$.\
*Đầu ra:* Tập các cặp đối soát khớp $(t, b)$ và danh sách giao dịch chưa khớp.
1. Khởi tạo bảng băm hai chiều $I_("2D") arrow.l emptyset$, tập mã giao dịch ngân hàng đã khớp $M_"bank" arrow.l emptyset$.
2. *Lập chỉ mục cho tập giao dịch ngân hàng:*
   - Với mỗi giao dịch ngân hàng $b in B$ (ngày phát sinh $d_b$, số tiền $a_b$):
     - Chỉ mục thời gian: $b_t arrow.l floor(d_b / W)$
     - Chỉ mục số tiền logarit: $b_a arrow.l floor(log_(1.15) (max(a_b, 1.0)))$
     - Đưa $b$ vào danh sách tại ô $I_("2D")[b_t, b_a]$.
3. *Truy vấn đối soát cho từng giao dịch bán lẻ/hóa đơn:*
   - Với mỗi giao dịch $t in T$ (ngày phát sinh $d_t$, số tiền $a_t$):
     - Tọa độ ô mục tiêu: $(b'_t, b'_a) arrow.l (floor(d_t / W), floor(log_(1.15) (max(a_t, 1.0))))$.
     - Quét 9 ô lân cận $(b'_t + Delta b, b'_a + Delta a)$ với $Delta b, Delta a in {-1, 0, 1}$:
       - Với mỗi ứng viên ngân hàng $b_i$ trong ô chưa thuộc $M_"bank"$:
         - Nếu $|d_t - d_(b_i)| <= W$ và $|a_t - a_(b_i)| / max(a_t, a_(b_i), 1.0) <= epsilon$:
           + Ghi nhận cặp đối soát $(t, b_i)$.
           + Thêm mã của $b_i$ vào tập đã khớp $M_"bank"$.
           + Chuyển sang giao dịch bán lẻ tiếp theo.
4. *Trả về:* Tập các cặp đối soát thành công và danh sách giao dịch còn lệch đối soát.
]

+ *Độ phức tạp và kết quả đo kiểm:* Việc giới hạn tra cứu trong 9 ô lân cận giúp thuật toán đạt độ phức tạp trung bình $O(N)$. Kết quả đo kiểm: Với 1.000--5.000 giao dịch, thời gian xử lý dưới 15 ms; với 1.000.000 giao dịch, thời gian hoàn thành khoảng 4,5 phút, tránh hiện tượng nghẽn tài nguyên so với duyệt lặp $O(N times M)$.

== Gom Lô Quyết Toán POS Và Sàn TMĐT
Đơn vị POS và sàn TMĐT thường quyết toán gộp theo ca hoặc chu kỳ vài ngày sau khi trừ phí dịch vụ (8%--15%):
- *Hạn chế so khớp từng đơn:* So khớp từng đơn lẻ không khả thi vì dòng tiền ngân hàng là khoản tiền gộp đã trừ phí.
- *Quy trình xử lý 2 giai đoạn:*
  - *Giai đoạn 1 (Gom nhóm tổng hợp):* Hệ thống gom các đơn hàng phát sinh cùng kỳ quyết toán và cùng kênh bán hàng thành một giao dịch tổng hợp đại diện:
    $ A_"gộp" approx (sum_(j=1)^M a_j) times (1 - r_"phí") $
    trong đó $r_"phí"$ là tỷ lệ phí sàn hoặc đơn vị POS (8%--15%).
  - *Giai đoạn 2 (Đối soát với dòng tiền ngân hàng):* Đưa giá trị $A_"gộp"$ vào thuật toán đối soát 2 chiều để so khớp với khoản tiền thực nhận trong sao kê ngân hàng của hộ kinh doanh.
- Phương pháp này giúp xử lý khoản chênh lệch do phí sàn và độ trễ quyết toán so với sao kê ngân hàng.

#align(center)[
  #block(
    fill: rgb("#f8fafc"),
    stroke: 0.8pt + rgb("#cbd5e1"),
    inset: (x: 8pt, y: 7pt),
    radius: 4pt,
    width: 100%,
    breakable: false,
    [
      #set text(size: 7.5pt)
      #grid(
        columns: (66%, auto, 31%),
        gutter: 5pt,
        align: horizon,

        // Left: 2 Separate Ingestion Tracks
        grid(
          columns: (1fr),
          gutter: 5pt,

          // Track 1: POS / E-Commerce Batching
          rect(fill: rgb("#fff7ed"), stroke: 0.5pt + rgb("#ea580c"), radius: 3pt, width: 100%, inset: (x: 5pt, y: 4.5pt))[
            #grid(
              columns: (1fr, auto, 1.25fr),
              gutter: 4pt,
              align: horizon,
              rect(fill: rgb("#eff6ff"), stroke: 0.4pt + rgb("#2563eb"), radius: 2pt, inset: 3.5pt, width: 100%)[
                #align(center)[
                  #text(weight: "bold", size: 6.8pt, fill: rgb("#1d4ed8"))[Đơn Hàng POS / TMĐT]\
                  #text(size: 6.2pt)[$t_1, t_2, dots, t_M in T$ (Shopee, POS)]
                ]
              ],
              text(fill: rgb("#ea580c"), weight: "bold")[#sym.arrow.r],
              rect(fill: rgb("#ffffff"), stroke: 0.4pt + rgb("#ea580c"), radius: 2pt, inset: 3.5pt, width: 100%)[
                #align(center)[
                  #text(weight: "bold", size: 6.8pt, fill: rgb("#c2410c"))[Gom Lô & Trừ Phí Sàn]\
                  #text(size: 6.2pt)[$A_"gộp" = (sum a_j) times (1 - r_"phí")$\ Tiền về sau 1--3 ngày ($T+1 dots T+3$)]
                ]
              ]
            )
          ],

          // Track 2: Bank Statement Inverted Hash
          rect(fill: rgb("#faf5ff"), stroke: 0.5pt + rgb("#9333ea"), radius: 3pt, width: 100%, inset: (x: 5pt, y: 4.5pt))[
            #grid(
              columns: (1fr, auto, 1.25fr),
              gutter: 4pt,
              align: horizon,
              rect(fill: rgb("#f1f5f9"), stroke: 0.4pt + rgb("#475569"), radius: 2pt, inset: 3.5pt, width: 100%)[
                #align(center)[
                  #text(weight: "bold", size: 6.8pt, fill: rgb("#334155"))[Sao Kê Ngân Hàng]\
                  #text(size: 6.2pt)[$b_1, b_2, dots, b_K in B$ (Open Banking)]
                ]
              ],
              text(fill: rgb("#9333ea"), weight: "bold")[#sym.arrow.r],
              rect(fill: rgb("#ffffff"), stroke: 0.4pt + rgb("#9333ea"), radius: 2pt, inset: 3.5pt, width: 100%)[
                #align(center)[
                  #text(weight: "bold", size: 6.8pt, fill: rgb("#7e22ce"))[Bảng Băm Đảo 2D]\
                  #text(size: 6.2pt)[$b_t = floor(d_b / W)$, $b_a = floor(log_(1.15)(a_b))$]
                ]
              ]
            )
          ]
        ),

        // Arrow to Engine
        text(fill: rgb("#16a34a"), weight: "bold")[#sym.arrow.r],

        // Right: Reconciliation Engine
        rect(fill: rgb("#f0fdf4"), stroke: 0.7pt + rgb("#16a34a"), radius: 3pt, width: 100%, inset: (x: 5pt, y: 4.5pt))[
          #align(center)[
            #text(weight: "bold", size: 7.2pt, fill: rgb("#15803d"))[ĐỐI SOÁT TUYẾN TÍNH $O(N)$]\
            #v(2pt)
            #rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#86efac"), radius: 2pt, inset: 2pt, width: 100%)[
              #text(size: 6.2pt)[Quét 9 ô không gian lân cận]
            ]
            #v(2pt)
            #rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#86efac"), radius: 2pt, inset: 2pt, width: 100%)[
              #text(size: 6.2pt)[$|Delta d| <= W$ & $|Delta a|/a <= 0.05$]
            ]
            #v(2pt)
            #rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#86efac"), radius: 2pt, inset: 2pt, width: 100%)[
              #text(size: 6.2pt)[Khớp: Cập nhật cờ $M_"bank"$]
            ]
            #v(2pt)
            #rect(fill: rgb("#fef2f2"), stroke: 0.35pt + rgb("#fca5a5"), radius: 2pt, inset: 2pt, width: 100%)[
              #text(size: 6.2pt, fill: rgb("#991b1b"))[Lệch: Cảnh báo trôi nổi]
            ]
          ]
        ]
      )
      #v(2.5pt)
      #text(size: 7.2pt, fill: rgb("#64748b"), style: "italic")[
        Sơ đồ 3: Luồng dữ liệu đối soát tam giác và gom lô quyết toán POS/TMĐT (chu kỳ $T+1 dots T+3$, tiền về sau 1--3 ngày)
      ] <fig_3>
    ]
  )
]


== Chỉ Số Kỷ Luật Tiền Mặt (CCR)
Đối với doanh thu tiền mặt tại quầy, hệ thống đo lường Chỉ số Kỷ luật Tiền mặt (CCR):
$ upright("CCR") = (sum C_"bank") / (sum C_"POS") times 100% $
trong đó $sum C_"bank"$ là tổng dòng tiền mặt nộp vào tài khoản ngân hàng đã đối soát, và $sum C_"POS"$ là tổng doanh thu tiền mặt ghi nhận từ POS.

Hệ thống thiết lập 3 mức đánh giá dựa trên tỷ lệ tham chiếu ngành (khoảng 65%):
- *Mức Tốt ($upright("CCR") >= 75%$):* Tiền mặt bán hàng được nộp định kỳ vào tài khoản ngân hàng; tạo cơ sở thuận lợi khi thẩm định hồ sơ vay.
- *Mức Trung Bình ($50% <= upright("CCR") < 75%$):* Cán bộ thẩm định cần trao đổi thêm trong khảo sát thực địa và kiểm tra chứng từ chi tiền mặt.
- *Mức Cần Lưu Ý ($upright("CCR") < 50%$):* Doanh thu tiền mặt ít được chuyển vào tài khoản ngân hàng; hệ thống lưu ý để cán bộ tín dụng đối chiếu kỹ hơn.

*Cơ chế khấu trừ chứng từ chi tiền mặt:* Trường hợp hộ kinh doanh dùng tiền mặt bán hàng thanh toán trực tiếp tiền mua nguyên vật liệu cho nhà cung cấp, hệ thống cho phép nạp hóa đơn XML hoặc chứng từ hợp lệ để tính toán chỉ số hiệu chỉnh:
$ upright("CCR")_"hiệu chỉnh" = (sum C_"bank" + sum E_"NVL") / (sum C_"POS") times 100% $
trong đó $sum E_"NVL"$ là các khoản chi tiền mặt mua nguyên vật liệu có hóa đơn hoặc chứng từ hợp lệ được đối trừ.
Cơ chế này giúp phản ánh sát thực tế cho các hộ kinh doanh chi trả nguyên vật liệu trực tiếp bằng tiền mặt.

== Kiểm Định Phân Phối Chữ Số Benford
Kiểm định định luật Benford hỗ trợ rà soát dấu hiệu chỉnh sửa số liệu trong tệp sao kê tự nạp:
- Theo định luật Benford #link(<ref_27>)[\[27\]], xác suất xuất hiện của chữ số đầu tiên $d in {1, dots, 9}$ trong tập dữ liệu tài chính tự nhiên tuân theo:
  $ P(d) = log_10 (1 + 1/d) $
- *Sai lệch tuyệt đối trung bình (MAD):*
  $ "MAD"_"Benford" = 1/9 sum_(d=1)^9 |P_"thực tế"(d) - P_"lý thuyết"(d)| $
- *Hai cấp độ kiểm định thực thi:*
  + *Cấp sàng lọc tự động:*
    - Khi kích thước mẫu $N < 15$: Hệ thống ghi nhận trạng thái chưa đủ dữ liệu thống kê, không đưa ra kết luận.
    - Khi $N >= 25$:
      - $"MAD" <= 0.012$: Mức độ tuân thủ cao.
      - $0.012 < "MAD" <= 0.025$: Mức độ chấp nhận được.
      - $"MAD" > 0.025$: Kích hoạt cảnh báo bất thường về phân phối số học, dữ liệu cần được đối chiếu thêm với chứng từ gốc.
  + *Cấp chứng nhận kiểm toán pháp y theo Nigrini (2012)* #link(<ref_28>)[\[28\]]: Đòi hỏi cỡ mẫu $N >= 300$ bản ghi để kết luận gian lận đạt độ tin cậy kiểm định thống kê $99%$.
- *Miễn trừ tự động và Bộ 3 Chỉ báo Bán lẻ Thực tiễn:* Đặc thù kinh doanh F&B và bán lẻ thường có menu giá cố định (25.000 -- 55.000 đ/ly cà phê), phân bố giá tiền thường hẹp (không trải rộng qua nhiều bậc độ lớn), dễ khiến kiểm định Benford cảnh báo sai ($"MAD" > 0.025$). Hệ thống tự động chuyển sang trạng thái `RETAIL_EXEMPT` và áp dụng Bộ 3 chỉ báo bán lẻ thực tiễn:
  + *Kiểm định Phân bố Dải Giá Đơn hàng (TSR):* Dựa trên phân vị dải $Q_1, Q_2 ("median"), Q_3$ và khoảng biến thiên phân vị $"IQR" = Q_3 - Q_1$. Dải giới hạn chấp nhận được xác định theo phương pháp Tukey: $[max(10.000, Q_1 - 1.5 times "IQR"), quad Q_3 + 1.5 times "IQR"]$. Nếu tỷ lệ đơn ngoại lai vượt quá 5% trên tập mẫu $N >= 15$, hệ thống mới kích hoạt cờ cảnh báo dị biệt đơn hàng `RETAIL_TICKET_ANOMALY`.
  + *Đo lường Độ trễ Quyết toán:* Giám sát chu kỳ luân chuyển dòng tiền từ ngày phát sinh đơn hàng tại POS/sàn TMĐT ($T$) cho đến khi tiền thực tế vào tài khoản ngân hàng (thường mất từ 0 đến 3 ngày làm việc, tức chu kỳ $T+0 dots T+3$). Kích hoạt cờ cảnh báo nếu độ trễ bình quân vượt quá 3,5 ngày.
  + *Bóc tách Kênh Chuyển khoản và Tiền mặt:* Tách bạch tỷ trọng doanh thu thanh toán số (VietQR, thẻ ngân hàng) và tiền mặt, đối chiếu tỷ lệ dòng tiền số đã đối soát về tài khoản ngân hàng để phát hiện dòng tiền mặt rủi ro cao.

== Xác Thực Chữ Ký Số Hóa Đơn Điện Tử XML
Quy trình xác thực hóa đơn điện tử XML được thực hiện qua 4 bước kiểm tra tính hợp lệ và toàn vẹn:
+ *Chuẩn hóa Canonicalization C14N* #link(<ref_39>)[\[39\]]: Đưa cây cú pháp XML của hóa đơn về cấu trúc định dạng chuẩn để chuẩn hóa dữ liệu và loại bỏ sai lệch mã băm do khoảng trắng hay ký tự ngắt dòng.
+ *Đối soát DigestValue SHA-256:* Tính toán mã băm SHA-256 trên nội dung thẻ dữ liệu `<DLHDon>` và so khớp chính xác với giá trị trong thẻ `<DigestValue>`.
+ *Xác thực chữ ký số công khai RSA* #link(<ref_38>)[\[38\]]: Trích xuất chứng thư số công khai từ thẻ `<X509Certificate>` để kiểm tra tính toàn vẹn của chữ ký điện tử `<SignatureValue>`.
+ *Kiểm tra mã trạng thái hóa đơn `<Status>`:*
  - Mã 1: Hóa đơn gốc hợp lệ.
  - Mã 2: Hóa đơn thay thế.
  - Mã 3: Hóa đơn điều chỉnh.
  - Mã 4: Hóa đơn đã bị hủy.
  Hệ thống loại bỏ các hóa đơn đã bị hủy (mã trạng thái 4) hoặc hóa đơn có thông báo sai sót khỏi doanh thu hợp lệ của hộ kinh doanh.

== Bảng 5: Ma Trận Nhận Diện Rủi Ro Dữ Liệu Và Biện Pháp Xử Lý <tbl_5>
Hệ thống thiết lập cơ chế phát hiện đối với 5 rủi ro dữ liệu phổ biến:

#table(
  columns: (1.2fr, 1.8fr, 2.4fr, 1.6fr),
  table.header(
    [Dạng Rủi Ro],
    [Hành Vi Cụ Thể Của HKD],
    [Giải Pháp Kỹ Thuật Phát Hiện],
    [Biện Pháp Xử Lý Của Hệ Thống]
  ),
  [1. Chỉnh sửa tệp CSV tự nạp],
  [Chỉnh sửa thủ công cột số tiền hoặc thêm dòng giao dịch khống trong file Excel trước khi nạp.],
  [Kiểm định phân phối chữ số đầu Benford Law ($N >= 300$, ngưỡng MAD); đối soát mỏ neo ngân hàng/HĐĐT.],
  [Khóa trần điểm tin cậy Tier 3 ở mức 0.35--0.60; cắm cờ AR-05; không cấp hạn mức nếu thiếu mỏ neo Tier 1/2.],

  [2. Dòng tiền quay vòng],
  [Chuyển tiền qua lại giữa các tài khoản cá nhân, người thân trong thời gian ngắn để thổi phồng doanh thu.],
  [Thuật toán nhận diện chu kỳ dòng tiền ngắn ngày (cửa sổ $<= 48$ giờ); phân tích cặp tài khoản đối ứng và tên người gửi trùng lặp.],
  [Gắn nhãn chuyển tiền nội bộ, bóc tách hoàn toàn khỏi doanh thu tính thuế và dòng tiền thẩm định tín dụng.],

  [3. Lẫn lộn chi phí cá nhân & kinh doanh],
  [Dùng tài khoản kinh doanh thanh toán học phí, mua sắm giải trí, điện nước sinh hoạt của gia đình.],
  [Phân hệ chuẩn hóa nội dung bóc tách từ khóa sinh hoạt gia đình, tự động chuyển vào nhóm chi phí cá nhân.],
  [Khấu trừ khỏi chi phí hoạt động kinh doanh (OPEX), tránh làm sai lệch tỷ lệ $"OER"$ và năng lực trả nợ.],

  [4. Trùng lặp giao dịch đa nguồn],
  [Một giao dịch bán hàng vừa nạp qua sao kê ngân hàng, vừa xuất hiện trong báo cáo POS và hóa đơn XML.],
  [Ràng buộc mã băm duy nhất $h = "SHA-256"(u || t || a || d)$ cùng bảng chỉ mục giao dịch ngân hàng đã khớp.],
  [Loại bỏ giao dịch trùng lặp ngay tại cửa ngõ tiếp nhận; chỉ ghi nhận doanh thu duy nhất một lần.],

  [5. Thổi phồng doanh thu trước kỳ vay],
  [Doanh thu đột ngột tăng vọt gấp 3--5 lần trong 1--2 tháng sát thời điểm nộp hồ sơ xin cấp tín dụng.],
  [Thuật toán Robust MAD Z-Score thích ứng phát hiện ngoại lai; đo lường Hệ số biến thiên doanh thu đa tháng ($"CV"$).],
  [Kích hoạt mã cảnh báo AR-06; loại bỏ giá trị đột biến khi tính công suất trả nợ.]
)

#pagebreak()
= Quy Trình Phối Hợp Người - Máy (HITL)

== Bảng 6: Phân Định Trách Nhiệm Xử Lý Dữ Liệu Giữa Hệ Thống Và Người Dùng <tbl_6>
Quyền hạn và trách nhiệm xử lý dữ liệu được phân định theo Nghị định số 13/2023/NĐ-CP:

#table(
  columns: (1.4fr, 2.3fr, 2.3fr),
  table.header(
    [Nghiệp Vụ Kỹ Thuật],
    [Vai Trò Của Hệ Thống Phần Mềm],
    [Vai Trò Của Người Dùng]
  ),
  [Phân loại giao dịch thu chi],
  [Tiền xử lý chuỗi ngôn ngữ ngân hàng, gợi ý danh mục và tính điểm xác suất tin cậy $p$.],
  [Chủ hộ kinh doanh: Xác nhận hoặc chỉnh sửa danh mục cho các giao dịch có độ tự tin thấp ($p < 0.80$).],

  [Giám sát biến động bất thường],
  [Phát hiện giao dịch vượt ngưỡng $3 times "MAD"$ thích ứng, kiểm tra phân phối Benford, gắn cờ lưu ý.],
  [Cán bộ thẩm định ngân hàng: Rà soát nguyên nhân biến động dòng tiền trong hồ sơ tín dụng.],

  [Lập sổ kế toán S1a-HKD và S2a-HKD],
  [Tự động phân luồng sổ S1a-HKD (<= 1 tỷ) hoặc S2a-HKD (> 1 tỷ) và tổng hợp doanh thu phân bổ theo 4 nhóm ngành nghề thuế quy định tại Thông tư 152/2025/TT-BTC & Thông tư 40/2021/TT-BTC.],
  [Chủ hộ kinh doanh / Kế toán viên: Khai báo nhóm ngành nghề kinh doanh, kiểm tra số liệu trước khi xuất báo cáo.],

  [Chia sẻ hồ sơ tín dụng],
  [Thực thi kiểm tra thời hạn consent ($<= 180$ ngày), che dữ liệu máy chủ theo phạm vi được chọn.],
  [Chủ hộ kinh doanh: Quyết định phạm vi trường chia sẻ và chủ động thu hồi quyền bất kỳ lúc nào.]
)

== Quy Trình Phân Loại Giao Dịch Đa Tầng
Hệ thống phân loại giao dịch theo 4 tầng, từ quy tắc cá nhân đến học máy:
+ *Tầng 0 - Quy tắc cá nhân hóa của hộ kinh doanh:*
  Khi người dùng chỉnh sửa danh mục của một giao dịch, hệ thống ghi nhớ mẫu từ khóa tương ứng vào danh mục quy tắc riêng của người dùng đó. Trong các lần nạp dữ liệu tiếp theo, nếu giao dịch khớp mẫu này, hệ thống ưu tiên gán nhãn với độ tin cậy $p = 1.0$ và không yêu cầu rà soát lại.
+ *Tầng 1 - Bộ quy tắc chuẩn ngành:*
  Nếu Tầng 0 không khớp, giao dịch được đối chiếu với danh mục từ khóa nghiệp vụ chuẩn định sẵn của ngành ngân hàng và kế toán. Khi khớp từ khóa chuẩn, hệ thống phân loại với điểm tin cậy cao ($p = 0.85$).
+ *Tầng 2 - Mô hình học máy nhẹ:*
  Áp dụng khi hai tầng trên không tìm thấy mẫu khớp. Mô hình trích xuất vector đặc trưng chuỗi n-gram ký tự và từ vựng kết hợp bộ phân loại tuyến tính hiệu chuẩn xác suất #link(<ref_34>)[\[34\]]:
  - Mô hình dự báo phân phối xác suất danh mục, hỗ trợ bóc tách dòng tiền kinh doanh và chi tiêu cá nhân.
  - *Cổng kiểm soát độ tự tin:* Nếu xác suất dự báo cao nhất $p >= 0.80$, hệ thống tự động gán nhãn. Nếu $p < 0.80$, giao dịch được đưa vào danh sách cần rà soát để người dùng kiểm tra lại.
+ *Tầng 3 - Dự phòng suy diễn theo chiều dòng tiền:*
  Khi nội dung giao dịch hoàn toàn mới và mô hình chưa đủ tự tin, hệ thống suy diễn sơ bộ theo chiều dòng tiền: số tiền dương $a > 0$ gán tạm là doanh thu, số tiền âm $a < 0$ gán tạm là chi phí ($p = 0.50$). Hệ thống không tự ý chốt số liệu mà đưa vào hàng đợi để người dùng trực tiếp kiểm tra.

#callout(title: "Thuật Toán 2: Phân Loại Giao Dịch Đa Tầng", stroke-color: rgb("#0284c7"), fill-color: rgb("#f8fafc"))[
#set text(size: 8.5pt)
*Đầu vào:* Chuỗi nội dung $"text"$, số tiền $a$, tập quy tắc cá nhân $R_"người dùng"$, tập từ khóa chuẩn $R_"chuẩn"$, mô hình học máy $M_"ML"$, ngưỡng tự tin $theta = 0.80$.\
*Đầu ra:* Danh mục phân loại $c$, độ tự tin $p$, cờ cần rà soát $"cần_rà_soát" in {"Có", "Không"}$.
1. *Kiểm tra Tầng 0 (Quy tắc người dùng):*
   - Nếu $"text"$ khớp mẫu quy tắc $r in R_"người dùng"$:
     - Trả về: danh mục $r."danh_mục"$, độ tự tin $p = 1.0$, $"cần_rà_soát" = "Không"$.
2. *Kiểm tra Tầng 1 (Quy tắc chuẩn ngành):*
   - Nếu $"text"$ khớp từ khóa chuẩn $k in R_"chuẩn"$:
     - Trả về: danh mục $k."danh_mục"$, độ tự tin $p = 0.85$, $"cần_rà_soát" = "Không"$.
3. *Kiểm tra Tầng 2 (Mô hình học máy):*
   - Trích xuất vector đặc trưng $bold(x)$ từ chuỗi nội dung $"text"$.
   - Tính phân phối xác suất danh mục: $P(y = c mid bold(x))$.
   - Chọn danh mục có xác suất lớn nhất: $c^* = "argmax"_c P(y = c mid bold(x))$, đặt $p = P(y = c^* mid bold(x))$.
   - Nếu $p >= theta$:
     - Trả về: danh mục $c^*$, độ tự tin $p$, $"cần_rà_soát" = "Không"$.
   - Ngược lại ($p < theta$):
     - Trả về: danh mục $c^*$, độ tự tin $p$, $"cần_rà_soát" = "Có"$ (chuyển sang hàng đợi rà soát).
4. *Tầng 3 (Dự phòng theo chiều dòng tiền):*
   - Nếu $a > 0$: Trả về danh mục tạm "Doanh thu chờ phân loại", $p = 0.50$, $"cần_rà_soát" = "Có"$.
   - Nếu $a < 0$: Trả về danh mục tạm "Chi phí chờ phân loại", $p = 0.50$, $"cần_rà_soát" = "Có"$.
]

== Vùng Đệm Cách Ly Và Cổng Kiểm Thử Mô Hình
Để ngăn dữ liệu nhiễu hoặc hành vi cố ý thao túng nhãn, hệ thống áp dụng cơ chế kiểm thử trước khi cập nhật mô hình:
- *Vùng đệm cách ly:* Các phản hồi điều chỉnh nhãn của người dùng được lưu tạm trong vùng đệm cách ly ở trạng thái chưa xác thực, không tự động cập nhật ngay vào mô hình đang vận hành.
- *Cổng kiểm thử kích hoạt mô hình mới:* Mô hình mới được huấn luyện lại theo chu kỳ và phải vượt qua bài kiểm tra trên tập dữ liệu chuẩn. Điều kiện kích hoạt:
  $ "F1"_"ML mới" >= "F1"_"Rule Engine" + 0.05 quad "và" quad "Accuracy"_"mới" >= "Accuracy"_"hiện tại" $
  Nếu không thỏa mãn điều kiện, hệ thống duy trì mô hình hiện hành và ghi nhận nhật ký cảnh báo cho quản trị viên kỹ thuật.

#pagebreak()
= Phân Tích Tài Chính Và Hỗ Trợ Đánh Giá Tín Dụng

== Phân Loại Dòng Tiền Và Lập Sổ Kế Toán Theo Thông Tư 152/2025/TT-BTC (Kế Thừa Thông Tư 88/2021/TT-BTC)
- *Phân lập dòng tiền phi kinh doanh:* Các giao dịch vay vốn, thanh toán nợ gốc, chi tiêu sinh hoạt gia đình và chuyển tiền nội bộ giữa các tài khoản của chủ hộ được bóc tách khỏi doanh thu và chi phí hoạt động kinh doanh bằng quy tắc từ khóa và mô hình phân loại (HITL).
- *Loại trừ chiết khấu và phí sàn thương mại điện tử:* Các khoản chiết khấu thương mại và phí dịch vụ sàn được khấu trừ khỏi doanh thu tính thuế để phản ánh trung thực dòng tiền thực thu.
- *Lập biểu mẫu sổ kế toán pháp định:*
  - *Mẫu số S1a-HKD (Sổ chi tiết doanh thu bán hàng hóa, dịch vụ đối với hộ kinh doanh thuộc diện miễn thuế hoặc kê khai):* Tự động tổng hợp và ghi nhận doanh thu cho các hộ có quy mô doanh thu <= 1 tỷ đồng/năm theo Nghị định số 141/2026/NĐ-CP (thuộc diện miễn thuế GTGT và thuế TNCN).
  - *Mẫu số S2a-HKD (Sổ doanh thu và tính thuế GTGT, TNCN đối với hộ kinh doanh nộp thuế theo tỷ lệ % trên doanh thu):* Tự động phân loại và tính toán số thuế phát sinh cho hộ kinh doanh có doanh thu > 1 tỷ đồng/năm theo đúng 4 nhóm ngành nghề quy định tại Phụ lục I Thông tư số 40/2021/TT-BTC:
    1. Nhóm 1 - Phân phối, cung cấp hàng hóa: Tỷ lệ thuế 1.5% (GTGT 1.0%, TNCN 0.5%).
    2. Nhóm 2 - Dịch vụ, xây dựng không bao thầu NVL, lưu trú, làm đẹp: Tỷ lệ thuế 7.0% (GTGT 5.0%, TNCN 2.0%).
    3. Nhóm 3 - Sản xuất, vận tải, dịch vụ ăn uống (F&B), xây dựng có bao thầu: Tỷ lệ thuế 4.5% (GTGT 3.0%, TNCN 1.5%).
    4. Nhóm 4 - Hoạt động kinh doanh khác: Tỷ lệ thuế 3.0% (GTGT 2.0%, TNCN 1.0%).

#pagebreak()
== Mô Hình Chấm Điểm Sức Khỏe Tài Chính 5 Trụ Cột (FHS)
Điểm Sức Khỏe Tài Chính FHS (thang điểm 0--100) tổng hợp 5 trụ cột tài chính [26]:
$ "FHS" = 0.25 S_"rev" + 0.25 S_"liq" + 0.20 S_"eff" + 0.15 S_"disc" + 0.15 S_"data" $

Chi tiết nguyên tắc tính toán 5 trụ cột:
+ *Trụ cột 1 - Độ ổn định doanh thu ($S_"rev"$, trọng số 25%):* Đo lường mức độ phân tán của doanh thu theo tháng qua Hệ số biến thiên ($"CV"$):
  $ "CV" = sigma_"rev" / mu_"rev" $
  $ S_"rev" = cases(
    75.0 & "khi" M = 1 "và" R > 0,
    f_("rev")("CV") & "khi" M >= 2,
    0.0 & "khi" R = 0
  ) $
  trong đó $M$ là số tháng quan sát, $R$ là tổng doanh thu, và:
  $ f_("rev")("CV") = max(0.0, min(100.0, 100.0 times (1.0 - min("CV", 1.0)))) $
+ *Trụ cột 2 - Khả năng thanh khoản ($S_"liq"$, trọng số 25%):* Đánh giá dựa trên tương quan giữa Số ngày đệm tiền mặt ($"CBD"$ - Cash Buffer Days) và Tỷ suất dòng tiền thuần ($upright("NFR") = upright("Net") / upright("Revenue")$):
  $ "CBD" = frac("Số dư tiền mặt khả dụng", "Chi phí hoạt động bình quân ngày") $
  $ S_"liq" = cases(
    f_("liq")("CBD", upright("NFR")) & "khi" upright("Revenue") > 0,
    0.0 & "khi" upright("Revenue") = 0 "và" upright("Net") < 0,
    50.0 & "khi" upright("Revenue") = 0 "và" upright("Net") >= 0
  ) $
  trong đó hàm kết hợp giữa điểm đệm tiền mặt và điểm biên dòng tiền thuần:
  $ f_("liq")("CBD", upright("NFR")) = min(100.0, max(0.0, 40.0 times min("CBD"/30.0, 1.0) + 60.0 times f_("nfr")(upright("NFR")))) $
  với $f_("nfr")(upright("NFR")) = max(0.0, min(1.0, 0.5 + 2.0 times upright("NFR")))$.
+ *Trụ cột 3 - Hiệu quả chi phí vận hành ($S_"eff"$, trọng số 20%):* Tính toán từ Tỷ lệ chi phí hoạt động ($upright("OER") = (upright("Expense") / upright("Revenue")) times 100%$):
  $ S_"eff" = max(0.0, min(100.0, 110.0 - upright("OER") times 1.1)) $
+ *Trụ cột 4 - Mức độ kỷ luật tài chính ($S_"disc"$, trọng số 15%):* Tính từ mức trần 100 điểm và trừ điểm theo các chỉ báo rủi ro:
  $ S_"disc" = 100.0 - 15.0 times N_"anomalies" - 20.0 times bb(1)_(upright("Net") < 0) - 10.0 times bb(1)_(upright("OER") > 85%) - 10.0 times bb(1)_(N_"tx" < 10) $
  $ S_"disc" = max(0.0, min(100.0, S_"disc")) $
  trong đó $N_"anomalies"$ là số giao dịch bất thường được phát hiện bằng thuật toán độ lệch tuyệt đối trung vị thích ứng (Robust MAD):
  $ "MAD" = "median"(|X_i - "median"(X)|) $
  $ "Threshold"_"Adaptive" = max(3 times "median"(X), quad "median"(X) + 3.5 times 1.4826 times "MAD") $
+ *Trụ cột 5 - Chất lượng dữ liệu xác thực ($S_"data"$, trọng số 15%):* Thang điểm từ 0 đến 100 phản ánh tỷ trọng doanh thu có dữ liệu đối soát xác thực từ ngân hàng (Tier 1A), hóa đơn điện tử XML (Tier 1B) và hệ thống POS (Tier 2).

#pagebreak()
== Các Chỉ Số Hỗ Trợ Thẩm Định Tín Dụng Và Tuân Thủ Thuế
Các chỉ số tài chính phục vụ thẩm định tín dụng và tuân thủ thuế:
- *Khả năng trả nợ hàng tháng ước tính (RC):*
  Xác định từ Dòng tiền tự do phục vụ nghĩa vụ nợ (FCFDS) sau khi trừ chi phí sinh hoạt gia đình tối thiểu:
  $ "NCF"_"tháng" = frac(sum upright("Revenue")_"thực" - sum upright("Expense")_"vận hành", M) $
  $ "FCFDS" = max(0.0, "NCF"_"tháng" - "ChiPhí"_"sinh hoạt gia đình"), quad upright("RC") = "FCFDS" times (1.0 - "Haircut"_"mùa vụ") $
  trong đó $"ChiPhí"_"sinh hoạt gia đình"$ chuẩn hóa theo mức sinh hoạt tối thiểu vùng (khoảng 5,5 triệu VNĐ/tháng), $"Haircut"_"mùa vụ" = max(0.15, min(0.40, "CV"))$. Nếu $"NCF"_"tháng" <= 0$ (hộ kinh doanh đang thâm hụt dòng tiền), hệ thống gán $upright("RC") = 0.0$ và tự động khóa hạn mức tín dụng.
- *Hạn mức tín dụng an toàn tham khảo 12 tháng:*
  $ L_"vay" = upright("RC") times 12 times 0.70 $
  trong đó hệ số 0.70 là hệ số an toàn vốn lưu động theo thông lệ thẩm định tín dụng.
- *Hệ số phủ nghĩa vụ nợ (DSCR):*
  $ upright("DSCR") = "CF"_"thuần" / "Nợ"_"tháng" $
  trong đó $"CF"_"thuần"$ là dòng tiền thuần hoạt động kinh doanh bình quân tháng, $"Nợ"_"tháng"$ là nghĩa vụ trả nợ gốc và lãi ước tính hàng tháng. Ngưỡng an toàn khuyến nghị cho ngân hàng: $upright("DSCR") >= 1.25$ trong điều kiện bình thường và $upright("DSCR") >= 1.0$ trong kịch bản suy thoái.
- *Điểm Sẵn Sàng Tuân Thủ Thuế:*
  Đánh giá mức độ hoàn thiện sổ sách theo Thông tư 152/2025/TT-BTC và Thông tư 40/2021/TT-BTC:
  $ S_"tax" = 0.40 times S_"trust" + 0.40 times upright("FHS") + B_"đa nguồn" $
  trong đó $B_"đa nguồn" = 20.0$ điểm nếu hộ kinh doanh kết nối từ 2 kênh dữ liệu mỏ neo xác thực trở lên ($N_"xác thực" >= 2$). Điểm số được giới hạn trong thang $[0.0, 100.0]$.
- *Tỷ lệ hoàn thiện kênh dữ liệu mỏ neo:*
  $ C_"data" = min(100.0, frac(N_"kênh", N_"tổng") times 100%) $

#align(center)[
  #block(
    fill: rgb("#f8fafc"),
    stroke: 0.8pt + rgb("#cbd5e1"),
    inset: (x: 8pt, y: 7pt),
    radius: 4pt,
    width: 100%,
    breakable: false,
    [
      #set text(size: 7.5pt)
      #grid(
        columns: (22%, 78%),
        gutter: 8pt,
        align: horizon,

        // Left Box: Net Cash Flow Ingestion & Gate
        rect(fill: rgb("#eff6ff"), stroke: 0.6pt + rgb("#2563eb"), radius: 3pt, width: 100%, inset: (x: 5pt, y: 6pt))[
          #align(center)[
            #text(weight: "bold", fill: rgb("#1e40af"))[DÒNG TIỀN THỰC]\
            #v(2pt)
            #text(size: 7pt)[$"NCF" = sum "Rev" - sum "Exp"$]\
            #v(3pt)
            #rect(fill: rgb("#ffffff"), stroke: 0.4pt + rgb("#93c5fd"), radius: 2pt, inset: 2.5pt)[
              #text(size: 6.8pt, weight: "bold", fill: rgb("#1d4ed8"))[Cổng Kiểm Tra $"NCF"$]
            ]
          ]
        ],

        // Right Box: 2 Independent Decision Branches
        grid(
          columns: (1fr),
          gutter: 6pt,

          // Upper Branch: Red Hard-Lock (Dead End / Stop Here)
          rect(fill: rgb("#fef2f2"), stroke: 0.7pt + rgb("#dc2626"), radius: 3pt, width: 100%, inset: (x: 6pt, y: 4.5pt))[
            #grid(
              columns: (auto, auto, 1fr, auto, 1.25fr),
              gutter: 4pt,
              align: horizon,
              text(size: 7.2pt, weight: "bold", fill: rgb("#dc2626"))[$"NCF" <= 0$],
              text(fill: rgb("#dc2626"), weight: "bold")[#sym.arrow.r],
              rect(fill: rgb("#ffffff"), stroke: 0.45pt + rgb("#ef4444"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[
                  #text(weight: "bold", size: 6.8pt, fill: rgb("#b91c1c"))[MẠCH NGẮT HARD-LOCK]\
                  #text(size: 6.2pt, fill: rgb("#7f1d1d"))[Gán cờ rủi ro AR-01 / PR-06]
                ]
              ],
              text(fill: rgb("#b91c1c"), weight: "bold")[#sym.arrow.r],
              rect(fill: rgb("#fee2e2"), stroke: (paint: rgb("#b91c1c"), thickness: 0.8pt, dash: "dashed"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[
                  #text(weight: "bold", size: 6.8pt, fill: rgb("#991b1b"))[ĐIỂM DỪNG: TỪ CHỐI]\
                  #text(size: 6.2pt, fill: rgb("#991b1b"))[$"FCFDS" = 0$, Hạn mức $L_"vay" = 0$]
                ]
              ]
            )
          ],

          // Lower Branch: Green FCFDS & Underwriting Progression
          rect(fill: rgb("#f0fdf4"), stroke: 0.7pt + rgb("#16a34a"), radius: 3pt, width: 100%, inset: (x: 6pt, y: 4.5pt))[
            #grid(
              columns: (auto, auto, 1fr, auto, 1.15fr, auto, 1.25fr),
              gutter: 3.5pt,
              align: horizon,
              text(size: 7.2pt, weight: "bold", fill: rgb("#16a34a"))[$"NCF" > 0$],
              text(fill: rgb("#16a34a"), weight: "bold")[#sym.arrow.r],
              rect(fill: rgb("#ffffff"), stroke: 0.4pt + rgb("#86efac"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[
                  #text(weight: "bold", size: 6.8pt)[Trừ Sinh Hoạt]\
                  #text(size: 6.2pt)[4 Vùng: 3,8 - 5,5 tr]
                ]
              ],
              text(fill: rgb("#16a34a"), weight: "bold")[#sym.arrow.r],
              rect(fill: rgb("#ffffff"), stroke: 0.4pt + rgb("#86efac"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[
                  #text(weight: "bold", size: 6.8pt)[FCFDS & Haircut]\
                  #text(size: 6.2pt)[$"RC" = "FCFDS" times (1 - "HC")$]
                ]
              ],
              text(fill: rgb("#16a34a"), weight: "bold")[#sym.arrow.r],
              rect(fill: rgb("#dcfce7"), stroke: 0.6pt + rgb("#15803d"), radius: 2pt, inset: 3pt, width: 100%)[
                #align(center)[
                  #text(weight: "bold", size: 6.8pt, fill: rgb("#166534"))[HẠN MỨC VAY]\
                  #text(size: 6.2pt, fill: rgb("#166534"))[$L_"vay" = "RC" times 12 times 0.70$]
                ]
              ]
            )
          ]
        )
      )
      #v(2.5pt)
      #text(size: 7.2pt, fill: rgb("#64748b"), style: "italic")[
        Sơ đồ 4: Sơ đồ quyết định chốt an toàn mạch ngắt dòng tiền FCFDS và xác định hạn mức tín dụng
      ] <fig_4>
    ]
  )
]

== Báo Cáo Tóm Tắt Thẩm Định Tín Dụng
Giao diện tóm tắt hỗ trợ cán bộ tín dụng nắm bắt nhanh tình trạng hồ sơ:
- *Hệ thống Đèn Giao Thông 3 Trạng Thái:*
  - *Trạng thái Xanh (Chấp thuận sơ duyệt):* Dòng tiền thuần dương liên tục, tỷ trọng dữ liệu mỏ neo Tier 1 đạt $>= 70%$, chỉ số CCR $>= 75%$, hệ số $"DSCR" >= 1.30$.
  - *Trạng thái Vàng (Cần thẩm tra bổ sung):* Có tháng thâm hụt dòng tiền nhẹ do tính mùa vụ, tỷ trọng Tier 1 trong khoảng 40%--70%, hoặc có cảnh báo dị biệt MAD cần giải trình chứng từ.
  - *Trạng thái Đỏ (Từ chối sơ duyệt):* Dòng tiền thuần âm liên tục $> 2$ tháng, tỷ trọng Tier 3 tự nạp $> 80%$, phát hiện dấu hiệu rủi ro doanh thu qua kiểm tra bộ 3 chỉ báo bán lẻ hoặc nghi vấn dòng tiền quay vòng.
- *Ngăn kéo kiểm toán dữ liệu:* Cho phép cán bộ hậu kiểm tra cứu chuỗi mã băm SHA-256 cấu thành từng chỉ số khi cần đối soát chi tiết.

== Dự Báo Dòng Tiền Bằng Phương Pháp Lưới Điền Khuyết
Hộ kinh doanh thường có những ngày nghỉ không phát sinh giao dịch. Nếu chỉ tính trung bình trên những ngày có bán hàng, dòng tiền dự báo sẽ bị lệch so với thực tế.

Quy trình dự báo dòng tiền ngắn hạn theo phương pháp lưới thời gian điền khuyết:
+ *Tạo lưới ngày liên tục:* Thiết lập chuỗi thời gian liên tục $D = [d_"min", d_"max"]$. Những ngày không phát sinh giao dịch được điền khuyết giá trị dòng tiền vào $I_d = 0.0$ và dòng tiền ra $O_d = 0.0$.
+ *Phân rã độc lập chuỗi thu và chi:* Dự báo chuỗi dòng tiền vào $hat(I)_t$ và dòng tiền ra $hat(O)_t$ độc lập thay vì tính số ròng.
+ *Hiệu chỉnh tính chu kỳ theo thứ trong tuần:*
  $ W_"dow"(k) = (sum_(d in "DOW"_k) I_d / N_k) / bar(I) $
+ *Ước tính số dư tiền mặt lũy kế từ số dư đầu kỳ:*
  $ hat(B)_t = hat(B)_(t-1) + hat(I)_t - hat(O)_t $
  với $hat(B)_0$ là số dư thực tế tại ngày chốt dữ liệu, $hat(I)_t$ là dòng tiền vào dự báo và $hat(O)_t$ là dòng tiền ra dự báo tại ngày $t$.
+ *Phát sinh cảnh báo tự động:* Nếu số dư dự báo $hat(B)_t$ trong vòng 30 ngày tới giảm xuống dưới ngưỡng an toàn (5 triệu đồng hoặc 1 tháng chi phí vận hành), hệ thống tự động khởi tạo thông báo cảnh báo nguy cơ thâm hụt dòng tiền gửi tới chủ hộ.

== Bảng 7: Mô Phỏng Dòng Tiền Theo 3 Kịch Bản Biến Động Chuẩn Basel III <tbl_7>
Mô phỏng áp lực dòng tiền trong 3 kịch bản biến động theo chuẩn Basel III và hệ số bao phủ trả nợ (DSCR):

#table(
  columns: (1.3fr, 1.9fr, 1.1fr, 1.1fr, 2.0fr),
  table.header(
    [Kịch Bản],
    [Giả Định Áp Lực],
    [Doanh Thu],
    [Chi Phí],
    [Chỉ Số Đánh Giá Rủi Ro (Basel III & DSCR)]
  ),
  [1. Kịch bản cơ sở],
  [Kinh doanh ổn định theo xu hướng thực tế],
  [100% hiện tại],
  [100% hiện tại],
  [$"DSCR" >= 1.50x$, Đệm tiền mặt >= 3.0 tháng (Vùng An Toàn - Đèn Xanh)],

  [2. Sức mua suy giảm (-25%)],
  [Nhu cầu thị trường sụt giảm chu kỳ],
  [Giảm -25%],
  [Giảm -10% biến phí],
  [$1.00x <= "DSCR" < 1.50x$, Đệm tiền mặt >= 1.0 tháng (Vùng Theo Dõi - Đèn Vàng)],

  [3. Sốc nghiêm trọng (-40%)],
  [Chi phí tăng cao và doanh thu sụt giảm mạnh],
  [Giảm -40%],
  [Tăng +10% định phí],
  [$"DSCR" < 1.00x$ hoặc Đệm < 1.0 tháng (Vùng Cảnh Báo Thâm Hụt - Đèn Đỏ)]
)

== Bảng 8: Danh Mục Mã Giải Thích Kết Quả Đánh Giá Hai Chiều <tbl_8>
Nhằm đáp ứng quyền được giải trình theo Điều 9 Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 & Nghị định 356/2025/NĐ-CP, hệ thống chuẩn hóa danh mục mã giải thích hai chiều:

#table(
  columns: (0.9fr, 0.9fr, 1.8fr, 0.6fr, 2.8fr),
  table.header(
    [Mã Code],
    [Loại],
    [Tiêu Đề Giải Thích],
    [Trọng Số],
    [Khuyến Nghị Hành Động]
  ),
  [PR-01],
  [Tích cực],
  [Dòng tiền thuần dương bền vững],
  [8],
  [Duy trì cơ cấu thu chi hiện tại để bảo đảm khả năng thanh toán.],

  [PR-02],
  [Tích cực],
  [Doanh thu ổn định cao ($"CV" < 0.25$)],
  [7],
  [Cơ sở thuận lợi để ngân hàng xem xét nâng hạn mức tín dụng.],

  [PR-03],
  [Tích cực],
  [Biên chi phí tối ưu ($"OER" < 75%$)],
  [5],
  [Hiệu quả quản lý giá vốn và chi phí mặt bằng tốt.],

  [PR-04],
  [Tích cực],
  [Dữ liệu Tier 1+2 đạt $>= 70%$],
  [10],
  [Độ tin cậy dữ liệu cao, đủ điều kiện phê duyệt hồ sơ vay nhanh.],

  [PR-05],
  [Tích cực],
  [Kỷ luật tài chính tốt, không dị biệt],
  [5],
  [Không phát hiện giao dịch bất thường trong kỳ quan sát.],

  [AR-01],
  [Lưu ý],
  [Dòng tiền thuần thâm hụt $> 2$ tháng],
  [12],
  [Cần cắt giảm chi phí biến đổi và đẩy nhanh thu hồi công nợ tồn đọng.],

  [AR-02],
  [Lưu ý],
  [Doanh thu biến động lớn ($"CV" > 0.40$)],
  [10],
  [Cần xây dựng quỹ dự phòng tiền mặt tối thiểu bằng 2 tháng chi phí vận hành.],

  [AR-03],
  [Lưu ý],
  [Chi phí vận hành cao ($"OER" > 85%$)],
  [8],
  [Rà soát lại giá vốn hàng bán và thương lượng lại chi phí nhà cung cấp.],

  [AR-04],
  [Lưu ý],
  [Đệm tiền mặt mỏng ($< 1$ tháng chi phí)],
  [10],
  [Hạn chế rút vốn cá nhân, ưu tiên giữ số dư thanh khoản cho kinh doanh.],

  [AR-05],
  [Lưu ý],
  [100% dữ liệu từ tệp tự nạp Tier 3],
  [15],
  [Kết nối Open API Ngân hàng hoặc Hóa đơn điện tử để nâng bậc tin cậy.],

  [AR-06],
  [Lưu ý],
  [Phát hiện giao dịch dị biệt bất thường],
  [8],
  [Rà soát các giao dịch chuyển tiền lớn đột biến hoặc tách biệt tài khoản cá nhân.]
)

#tech-invariant[
  Mã giải thích là siêu dữ liệu hiển thị phục vụ việc giải trình kết quả. Các mã này không tác động ngược vào công thức tính điểm FHS.
]

== Đặc Tả Giao Diện Tích Hợp Đa Bên

=== Giao Diện Cổng Hộ Kinh Doanh
Cung cấp giao diện ứng dụng Web và Mobile RESTful API phục vụ chủ hộ:
- *Đồng bộ dữ liệu đa kênh:* Tiếp nhận dữ liệu sao kê qua file CSV/XLSX hoặc Open Banking API; tiếp nhận hóa đơn điện tử XML; và nhật ký bán hàng POS/sàn TMĐT.
- *Trung tâm Quản lý Ủy quyền:* Cho phép chủ hộ chủ động cấp quyền, gia hạn hoặc thu hồi quyền truy cập hồ sơ của từng ngân hàng theo Luật 91/2025/QH15 & Nghị định 356/2025/NĐ-CP.

=== Giao Diện Cổng Ngân Hàng Thẩm Định
Giao diện kết nối an toàn dành cho Cán bộ thẩm định và Hệ thống phê duyệt tín dụng của TCTD:
- *Xác thực hai chiều mTLS & OAuth 2.0:* Mọi truy vấn từ TCTD bắt buộc phải có chứng chỉ số X.509 Client Certificate và Bearer Token có hiệu lực (RFC 8705, RFC 6749) [#link(<ref_35>)[35], #link(<ref_37>)[37]].
- *Truy xuất Hồ sơ Thẩm định:* Cung cấp các chỉ số FHS, CCR, DSCR, dòng tiền FCFDS và lịch sử đối soát mà không để lộ chi tiêu cá nhân nằm ngoài phạm vi ủy quyền.

=== Giao Diện Kết Xuất Báo Cáo Kế Toán Thuế
Cung cấp phân hệ trích xuất báo cáo kế toán điện tử:
- *Kết xuất Mẫu số S1a-HKD & S2a-HKD:* Định dạng chuẩn Excel và PDF có chữ ký số theo đúng quy định tại Thông tư 152/2025/TT-BTC (thay thế Thông tư 88/2021/TT-BTC) & Thông tư 40/2021/TT-BTC, hỗ trợ nộp kèm hồ sơ khai thuế định kỳ khi bãi bỏ thuế khoán.

#pagebreak()
= Bảo Mật, Phân Quyền Chia Sẻ Và Quyền Riêng Tư

== Cơ Chế Phân Quyền Chia Sẻ Dữ Liệu Theo Phạm Vi
Quy trình chia sẻ hồ sơ tín dụng tuân thủ Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định số 13/2023/NĐ-CP:
- *Phân quyền theo từng trường thông tin:* Người dùng có quyền lựa chọn các nhóm dữ liệu đồng ý chia sẻ: tóm tắt doanh thu, dòng tiền hàng tháng, tình trạng tuân thủ thuế, kết quả kịch bản áp lực dòng tiền, hoặc chuỗi chứng thực kiểm toán.
- *Kiểm soát thời hạn hiệu lực tối đa 180 ngày:* Cơ chế khởi tạo ủy quyền kiểm tra giới hạn thời gian chia sẻ tối đa không quá 180 ngày theo chính sách ủy quyền an toàn; các yêu cầu vượt quá thời hạn này đều bị từ chối tiếp nhận.
- *Phân tách độc lập theo tổ chức tín dụng:* Mỗi bản ghi ủy quyền được gắn cố định với mã định danh của tổ chức tín dụng được chỉ định. Cán bộ thẩm định thuộc một ngân hàng không thể truy cập hồ sơ được chia sẻ cho ngân hàng khác.
- *Tự động rà soát hết hạn ủy quyền:* Tiến trình nền định kỳ kiểm tra và chuyển trạng thái hết hiệu lực đối với các ủy quyền đã quá thời hạn cho phép.

== Thu Hồi Quyền Chia Sẻ Tức Thì
Chủ hộ kinh doanh có quyền hủy bỏ ủy quyền bất kỳ lúc nào trên giao diện quản lý:
+ Khi nhận yêu cầu thu hồi quyền từ chủ hộ, hệ thống cập nhật trạng thái bản ghi thành đã thu hồi và lưu vết thời điểm hủy bỏ.
+ Quyền truy vấn của phía ngân hàng lập tức bị chấm dứt; các truy vấn tiếp theo đối với hồ sơ này sẽ bị từ chối (mã lỗi HTTP 403).
+ Hệ thống phát sinh thông báo thu hồi quyền truy cập, yêu cầu hệ thống đối tác thực hiện hủy dữ liệu tạm theo quy định tại Luật 91/2025/QH15 và Điều 9 & Điều 17 Nghị định số 13/2023/NĐ-CP.

== Lọc Và Che Dữ Liệu Tại Tầng Máy Chủ
Để ngăn ngừa nguy cơ can thiệp phía client, việc lọc và che dữ liệu được thực hiện trực tiếp tại máy chủ:

Thành phần `DataMaskingMiddleware` thực thi cơ chế kiểm soát tại máy chủ:
1. Middleware trích xuất mã ủy quyền (`consent_id`) từ HTTP Request Header và kiểm tra hiệu lực trên cơ sở dữ liệu.
2. Nếu ủy quyền bị thu hồi (`REVOKED`) hoặc hết hạn (`EXPIRED`), middleware phản hồi mã lỗi `403 Forbidden` và ngắt kết nối.
3. Nếu ủy quyền đang hoạt động (`ACTIVE`), middleware truy vấn danh mục trường dữ liệu được phép chia sẻ ($F_"chia sẻ"$).
4. Áp dụng phép lọc chiếu trường trực tiếp trên bản ghi kết quả: loại bỏ hoàn toàn các thuộc tính nằm ngoài phạm vi ủy quyền trước khi tuần tự hóa JSON và gửi qua mạng.

#align(center)[
  #block(
    fill: rgb("#f8fafc"),
    stroke: 0.8pt + rgb("#cbd5e1"),
    inset: (x: 8pt, y: 7pt),
    radius: 4pt,
    width: 100%,
    breakable: false,
    [
      #set text(size: 7.5pt)
      #grid(
        columns: (1.3fr, auto, 1.35fr, auto, 1.35fr),
        align: center + horizon,
        gutter: 5pt,

        // Col 1: State Machine
        rect(fill: rgb("#eff6ff"), stroke: 0.6pt + rgb("#2563eb"), radius: 3pt, width: 100%, inset: (x: 5pt, y: 4.5pt))[
          #align(center)[
            #text(weight: "bold", fill: rgb("#1d4ed8"))[VÒNG ĐỜI CONSENT]\
            #v(2pt)
            #rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#93c5fd"), radius: 2pt, inset: 2.5pt, width: 100%)[
              #text(size: 6.5pt)[`DRAFT` #sym.arrow.r `ACTIVE` ($<= 180$ ngày)]
            ]
            #v(2pt)
            #rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#93c5fd"), radius: 2pt, inset: 2.5pt, width: 100%)[
              #text(size: 6.5pt)[Thu hồi 1-click #sym.arrow.r `REVOKED`]
            ]
            #v(2pt)
            #rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#93c5fd"), radius: 2pt, inset: 2.5pt, width: 100%)[
              #text(size: 6.5pt)[Hết hạn thời gian #sym.arrow.r `EXPIRED`]
            ]
          ]
        ],

        // Arrow 1 with Label
        [
          #text(size: 6.2pt, weight: "bold", fill: rgb("#2563eb"))[`Header:`\ `consent_id`]\
          #v(1pt)
          #text(fill: rgb("#2563eb"), weight: "bold")[#sym.arrow.r]
        ],

        // Col 2: Middleware Gate
        rect(fill: rgb("#fff7ed"), stroke: 0.6pt + rgb("#ea580c"), radius: 3pt, width: 100%, inset: (x: 5pt, y: 4.5pt))[
          #align(center)[
            #text(weight: "bold", fill: rgb("#c2410c"))[DataMaskingMiddleware]\
            #v(2pt)
            #rect(fill: rgb("#fef2f2"), stroke: 0.35pt + rgb("#fca5a5"), radius: 2pt, inset: 2.5pt, width: 100%)[
              #text(size: 6.5pt, fill: rgb("#991b1b"))[`REVOKED` / `EXPIRED`:\ Chặn ngay *HTTP 403*]
            ]
            #v(2pt)
            #rect(fill: rgb("#f0fdf4"), stroke: 0.35pt + rgb("#86efac"), radius: 2pt, inset: 2.5pt, width: 100%)[
              #text(size: 6.5pt, fill: rgb("#166534"))[`ACTIVE`: Đọc Scopes\ danh mục $[F_"chia sẻ"]$]
            ]
          ]
        ],

        // Arrow 2 with Label
        [
          #text(size: 6.2pt, weight: "bold", fill: rgb("#16a34a"))[`Scope:`\ $[F_"chia sẻ"]$]\
          #v(1pt)
          #text(fill: rgb("#16a34a"), weight: "bold")[#sym.arrow.r]
        ],

        // Col 3: Server Masking
        rect(fill: rgb("#f0fdf4"), stroke: 0.6pt + rgb("#16a34a"), radius: 3pt, width: 100%, inset: (x: 5pt, y: 4.5pt))[
          #align(center)[
            #text(weight: "bold", fill: rgb("#15803d"))[SERVER MASKING]\
            #v(2pt)
            #rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#86efac"), radius: 2pt, inset: 2.5pt, width: 100%)[
              #text(size: 6.5pt)[Chiếu trường: Lọc ngoài scope]
            ]
            #v(2pt)
            #rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#86efac"), radius: 2pt, inset: 2.5pt, width: 100%)[
              #text(size: 6.5pt)[Khử PII: Ẩn CCCD, chi tiêu riêng]
            ]
            #v(2pt)
            #rect(fill: rgb("#ffffff"), stroke: 0.35pt + rgb("#86efac"), radius: 2pt, inset: 2.5pt, width: 100%)[
              #text(size: 6.5pt)[Thiếu `cash_flow`: `fcfds_masked`]
            ]
          ]
        ]
      )
      #v(2.5pt)
      #text(size: 7.2pt, fill: rgb("#64748b"), style: "italic")[
        Sơ đồ 5: Vòng đời Scoped Consent và cơ chế che dữ liệu tầng máy chủ theo Luật 91/2025/QH15 & Nghị định 13/2023/NĐ-CP
      ] <fig_5>
    ]
  )
]

== Chính Sách Lưu Trữ Và Lưu Vết Nhật Ký Kiểm Toán
Chính sách lưu trữ nhật ký đáp ứng yêu cầu lập Hồ sơ Đánh giá tác động xử lý dữ liệu cá nhân (DPIA) theo Luật 91/2025/QH15 và Điều 38 Nghị định 13/2023/NĐ-CP:
- *Tầng lưu trữ trực tuyến:* Lưu trữ toàn bộ nhật ký truy vấn trong vòng 90 ngày với chỉ mục theo thời gian, bảo đảm tốc độ tra cứu và kiểm tra nhanh chóng.
- *Tầng lưu trữ sao lưu dài hạn:* Tiến trình định kỳ nén các bản ghi nhật ký trên 90 ngày thành các gói dữ liệu có mã băm bảo vệ toàn vẹn và chuyển sang kho lưu trữ dài hạn với thời hạn lưu trữ tối thiểu từ 1 đến 5 năm phục vụ công tác thanh tra, giám sát.
- *Nguyên tắc bảo toàn dữ liệu:* Hệ thống chỉ xóa bản ghi trên tầng trực tuyến sau khi đã kiểm tra xác nhận việc lưu trữ sao lưu thành công trên tầng lưu trữ dài hạn.

== Kỹ Thuật Bảo Vệ Quyền Riêng Tư Trong Báo Cáo Thống Kê Vĩ Mô
Đối với các báo cáo tổng hợp phục vụ cơ quan quản lý nhà nước:
- *Nguyên tắc $K$-Anonymity ($K >= 5$)* #link(<ref_34>)[\[34\]]: Dữ liệu được nhóm theo cụm địa bàn hành chính và nhóm ngành nghề kinh doanh theo nguyên lý $K$-Anonymity. Các cụm có số lượng hộ kinh doanh nhỏ hơn 5 ($N < 5$) bắt buộc bị làm mờ hoặc gộp vào nhóm tổng hợp "Khác".
- *Nguyên tắc $L$-Diversity ($L >= 2$)* #link(<ref_35>)[\[35\]]: Mỗi nhóm phân tích phải có tối thiểu 2 phân khúc doanh thu khác biệt để ngăn chặn việc suy luận ngược thông tin tài chính của một cơ sở kinh doanh cụ thể.
- *Bảo vệ quyền riêng tư vi phân* #link(<ref_31>)[\[31\]]: Cơ chế nhúng nhiễu ngẫu nhiên Laplace ($epsilon = 0.5$) khi trích xuất số liệu thống kê doanh thu bình quân vùng.

#pagebreak()
== Truy Xuất Nguồn Gốc Số Liệu Bằng Cấu Trúc Merkle Tree
Để bảo đảm tính toàn vẹn dữ liệu và tối ưu chi phí đối soát, hệ thống lưu nhật ký theo cấu trúc cây Merkle:
- Mỗi giao dịch $T_i$ được băm bằng thuật toán SHA-256 để tạo thành nút lá: $h_i = upright("SHA-256")(T_i)$.
- Các cặp nút lá được băm kết hợp theo từng tầng để tạo thành Mã băm gốc Merkle ($H_"root"$):
  $ H_"root" = upright("MerkleRoot")(h_1, h_2, dots, h_N) $
- Khi cần kiểm tra một giao dịch, hệ thống cung cấp đường dẫn chứng minh Merkle Proof với độ phức tạp $O(log N)$, không cần truyền tải toàn bộ dữ liệu lịch sử.

#align(center)[
  #block(
    fill: rgb("#f8fafc"),
    stroke: 0.8pt + rgb("#cbd5e1"),
    inset: (x: 8pt, y: 7pt),
    radius: 4pt,
    width: 100%,
    breakable: false,
    [
      #set text(size: 7.5pt)
      #grid(
        columns: (1fr),
        gutter: 4pt,

        // Step 3: Root Hash (Top of Verification)
        rect(fill: rgb("#fef2f2"), stroke: 0.8pt + rgb("#dc2626"), radius: 3pt, width: 100%, inset: (x: 8pt, y: 4.5pt))[
          #align(center)[
            #text(weight: "bold", size: 7.8pt, fill: rgb("#991b1b"))[MỎ NEO TOÀN VẸN: MERKLE ROOT HASH ($H_"root"$)]\
            #v(1pt)
            #text(size: 6.8pt)[$H_"root" = upright("SHA-256")("0x01" || N_(12) || N_(34))$ #h(6pt) #text(fill: rgb("#16a34a"), weight: "bold")[(KHỚP 100% MỎ NEO BẢO CHỨNG)]]
          ]
        ],

        // Step 2 Connector (Hash Step 2)
        rect(fill: rgb("#eff6ff"), stroke: 0.45pt + rgb("#93c5fd"), radius: 2pt, width: 100%, inset: 2.5pt)[
          #align(center)[
            #text(size: 6.8pt, fill: rgb("#1d4ed8"), weight: "bold")[
              #sym.arrow.t Chặng 2: Băm nút vừa tính $N_(12)$ với Sibling 2 ($N_(34)$ bên phải) $arrow.r$ Tái tạo $H_"root"$
            ]
          ]
        ],

        // Step 2 Nodes (Level 1)
        grid(
          columns: (1fr, 1fr),
          gutter: 8pt,
          rect(fill: rgb("#f0fdf4"), stroke: 0.6pt + rgb("#16a34a"), radius: 2.5pt, inset: 4pt, width: 100%)[
            #align(center)[
              #text(weight: "bold", size: 7.2pt, fill: rgb("#166534"))[Nút Nội Bộ $N_(12)$ (Tự Tính Lại)]\
              #v(1pt)
              #text(size: 6.5pt)[`SHA-256(0x01 || h_1 || h_2)`]
            ]
          ],
          rect(fill: rgb("#eff6ff"), stroke: 0.8pt + rgb("#2563eb"), radius: 2.5pt, inset: 4pt, width: 100%)[
            #align(center)[
              #text(weight: "bold", size: 7.2pt, fill: rgb("#1d4ed8"))[Sibling 2: $N_(34)$ (Bằng Chứng)]\
              #v(1pt)
              #text(size: 6.5pt, fill: rgb("#1e40af"))[`SHA-256(0x01 || h_3 || h_4)`]
            ]
          ]
        ),

        // Step 1 Connector (Hash Step 1)
        rect(fill: rgb("#f0fdf4"), stroke: 0.45pt + rgb("#86efac"), radius: 2pt, width: 100%, inset: 2.5pt)[
          #align(center)[
            #text(size: 6.8pt, fill: rgb("#166534"), weight: "bold")[
              #sym.arrow.t Chặng 1: Băm lá cần kiểm tra $h_2$ với Sibling 1 ($h_1$ bên trái) $arrow.r$ Tái tạo $N_(12)$
            ]
          ]
        ],

        // Step 1 Leaves (Level 0)
        grid(
          columns: (1.1fr, 1.3fr, 0.8fr, 0.8fr),
          gutter: 4pt,
          rect(fill: rgb("#eff6ff"), stroke: 0.8pt + rgb("#2563eb"), radius: 2.5pt, inset: 3.5pt, width: 100%)[
            #align(center)[
              #text(weight: "bold", size: 7pt, fill: rgb("#1d4ed8"))[Sibling 1: $h_1$]\
              #text(size: 6.2pt, fill: rgb("#1e40af"))[`0x00 || T_1`]
            ]
          ],
          rect(fill: rgb("#dcfce7"), stroke: 1pt + rgb("#16a34a"), radius: 2.5pt, inset: 3.5pt, width: 100%)[
            #align(center)[
              #text(weight: "bold", size: 7pt, fill: rgb("#15803d"))[Lá $T_2$ (Cần Thẩm Tra)]\
              #text(size: 6.2pt, fill: rgb("#15803d"), weight: "bold")[$h_2 = "SHA-256"("0x00" || T_2)$]
            ]
          ],
          rect(fill: rgb("#f8fafc"), stroke: 0.4pt + rgb("#cbd5e1"), radius: 2.5pt, inset: 3.5pt, width: 100%)[
            #align(center)[
              #text(size: 7pt, fill: rgb("#64748b"))[Lá $h_3$]\
              #text(size: 6.2pt, fill: rgb("#94a3b8"))[`0x00 || T_3`]
            ]
          ],
          rect(fill: rgb("#f8fafc"), stroke: 0.4pt + rgb("#cbd5e1"), radius: 2.5pt, inset: 3.5pt, width: 100%)[
            #align(center)[
              #text(size: 7pt, fill: rgb("#64748b"))[Lá $h_4$]\
              #text(size: 6.2pt, fill: rgb("#94a3b8"))[`0x00 || T_4`]
            ]
          ]
        )
      )
      #v(3pt)
      #rect(fill: rgb("#fffbeb"), stroke: 0.5pt + rgb("#d97706"), radius: 2pt, width: 100%, inset: 3.5pt)[
        #text(size: 7pt)[
          *Cơ chế thẩm tra Merkle Proof cho giao dịch $T_2$:* Ngân hàng nhận danh sách Sibling $[(h_1, upright("left")), (N_(34), upright("right"))]$. Chỉ cần đúng $log_2(4) = 2$ phép băm SHA-256 từ dưới lên để tái tạo $H_"root"$. Tách biệt miền: tiền tố byte `0x00` cho lá và `0x01` cho nút (RFC 6962) ngăn ngừa tấn công tiền ảnh thứ hai.
        ]
      ]
      #v(2.5pt)
      #text(size: 7.2pt, fill: rgb("#64748b"), style: "italic")[
        Sơ đồ 6: Cấu trúc cây Merkle RFC 6962 và đường dẫn thẩm tra kiểm toán $O(log N)$ từ lá lên gốc
      ] <fig_6>
    ]
  )
]


#pagebreak()
= Ma Trận Phân Tích Dạng Hỏng Kỹ Thuật & Cơ Chế Dự Phòng (FMEA)

Phân tích dạng hỏng và tác động (FMEA) đối với 8 rủi ro kỹ thuật chính:

#v(2pt)
*Bảng 9: Ma trận phân tích dạng hỏng kỹ thuật và cơ chế dự phòng FMEA* <tbl_9>
#v(2pt)

#table(
  columns: (0.7fr, 1.4fr, 0.7fr, 0.7fr, 2.5fr),
  table.header(
    [Mã FM],
    [Dạng Hỏng Kỹ Thuật],
    [Nghiêm Trọng (S)],
    [Khả Năng Phát Hiện (D)],
    [Cơ Chế Dự Phòng & Xử Lý]
  ),
  [FM-01],
  [Can thiệp số liệu sao kê CSV tự nạp],
  [Cao (4/5)],
  [Rất cao (5/5)],
  [Khóa trần điểm tin cậy mỏ neo Tier 3 ở mức 0.35--0.60; kiểm định chữ số đầu Benford ($N >= 300$, MAD); đối soát mỏ neo ngân hàng/HĐĐT; không phê duyệt hạn mức nếu thiếu dữ liệu Tier 1/2.],

  [FM-02],
  [Truy cập trái phép khi ủy quyền hết hạn hoặc bị thu hồi],
  [Rất cao (5/5)],
  [Rất cao (5/5)],
  [Kiểm tra thời gian thực tại DataMaskingMiddleware; ngắt kết nối tức thì (HTTP 403); tiến trình định kỳ tự động chuyển trạng thái EXPIRED; tuân thủ Luật 91/2025/QH15 và Điều 9 & 17 Nghị định 13/2023/NĐ-CP.],

  [FM-03],
  [Gián đoạn kết nối Open Banking REST API đối tác],
  [Trung bình (3/5)],
  [Rất cao (5/5)],
  [Chuyển chế độ dự phòng đồng bộ sao kê CSV có gắn cờ nguồn Tier 3; kích hoạt cơ chế retry số mũ lùi ($N <= 3$); ghi nhật ký cảnh báo quản trị.],

  [FM-04],
  [Hóa đơn điện tử XML bị giả mạo chữ ký số hoặc sai trạng thái],
  [Rất cao (5/5)],
  [Rất cao (5/5)],
  [Chuẩn hóa C14N XML; kiểm tra DigestValue SHA-256; xác thực chữ ký X.509 RSA; loại trừ hóa đơn trạng thái hủy Status=4 khỏi doanh thu hợp lệ.],

  [FM-05],
  [Phân bố menu giá F&B cố định gây cảnh báo sai lệch Benford],
  [Thấp (2/5)],
  [Cao (4/5)],
  [Tự động chuyển trạng thái Benford sang `RETAIL_EXEMPT`; kích hoạt Bộ 3 chỉ báo bán lẻ thực tiễn (kiểm định dải giá TSR, độ trễ quyết toán, bóc tách dòng tiền chuyển khoản); tránh báo động giả.],

  [FM-06],
  [Thâm hụt dòng tiền thuần hoạt động kinh doanh ($"NCF" <= 0$)],
  [Rất cao (5/5)],
  [Rất cao (5/5)],
  [Mạch ngắt an toàn FCFDS: Tự động gán $"FCFDS" = 0$, $"RC" = 0$, hạn mức $L_"vay" = 0$; gán mã lỗi rủi ro AR-01/PR-06 cảnh báo Hội đồng tín dụng.],

  [FM-07],
  [Độ trễ quyết toán TMĐT kéo dài vượt ngưỡng bình thường],
  [Trung bình (3/5)],
  [Trung bình (3/5)],
  [Mở rộng cửa sổ gom lô đối soát theo chu kỳ tiền về trễ 1--3 ngày ($T+1 dots T+3$); tự động đối trừ tỷ lệ phí sàn $r_"phí" in [8%, 15%]$; kích hoạt cảnh báo dòng tiền trôi nổi nếu quá 5 ngày chưa khớp ngân hàng.],

  [FM-08],
  [Tấn công tiền ảnh thứ hai trên chuỗi kiểm toán Merkle],
  [Rất cao (5/5)],
  [Rất cao (5/5)],
  [Triển khai chuẩn phân tách miền RFC 6962: Tiền tố byte `0x00` cho lá và `0x01` cho nút nội bộ; ngăn ngừa rủi ro giả mạo nút nội bộ thành lá.]
)


= Kết Quả Đo Kiểm Thực Nghiệm Và Kiểm Chuẩn Kỹ Thuật

== Chiến Lược Kiểm Chuẩn Đa Tầng
Theo khuyến nghị của tiêu chuẩn IEEE Std 1012-2016 #link(<ref_18>)[\[18\]], hệ thống được kiểm chuẩn qua 4 cấp độ:
+ *Kiểm chuẩn Đơn vị & Bất biến Dữ liệu:* Kiểm chứng tính bất biến của cấu trúc dữ liệu giao dịch chuẩn hóa, tính duy nhất của hàm băm khử trùng lặp và tính toàn vẹn của chữ ký số XML theo Thông tư 78/2021/TT-BTC.
+ *Kiểm chuẩn Tích hợp & Luồng Nghiệp vụ:* Mô phỏng chu trình dữ liệu khép kín từ khâu tiếp nhận đa nguồn, đối soát chéo 3 bên, phân loại giao dịch đa tầng (Rule + ML + HITL) đến kết xuất Hộ chiếu tín dụng và Sổ kế toán S1a/S2a.
+ *Kiểm thử Xâm nhập & An ninh Đối kháng:* Mô phỏng các cuộc tấn công leo thang đặc quyền BOLA/IDOR, nạp tệp sao kê CSV giả mạo, can thiệp thời hạn ủy quyền chia sẻ dữ liệu và tấn công đầu độc nhãn học máy.
+ *Kiểm chuẩn Độ bền & Thử tải:* Đánh giá độ phức tạp tính toán, độ trễ phản hồi (Latency) và thông lượng xử lý (Throughput) khi mở rộng quy mô dữ liệu lên hàng triệu giao dịch.

== Môi Trường Thực Nghiệm & Phương Pháp Tạo Sinh Dữ Liệu Hiệu Chuẩn

=== Đặc Thù Dữ Liệu Và Quy Định Bảo Mật
Trong lĩnh vực tài chính hộ kinh doanh tại Việt Nam, dữ liệu sao kê ngân hàng, hóa đơn và nhật ký bán hàng thuộc phạm vi bảo vệ thông tin theo quy định:
+ *Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 & Nghị định số 13/2023/NĐ-CP*: Quy định quyền bảo vệ dữ liệu cá nhân và bí mật kinh doanh của chủ hộ.
+ *Luật Các tổ chức tín dụng số 32/2024/QH15*: Quy định nghĩa vụ bảo mật thông tin tài khoản và giao dịch tiền gửi tại ngân hàng.
+ *Luật Quản lý thuế số 38/2019/QH14*: Bảo vệ bí mật thông tin người nộp thuế.

Do dữ liệu thực tế của hộ kinh doanh không được phép chia sẻ công khai, hệ thống áp dụng phương pháp *Tạo sinh dữ liệu tổng hợp có hiệu chuẩn*. Mọi tham số kinh tế, hình dạng phân phối và mức chi phí đều được tham chiếu từ các tập dữ liệu mở và khảo sát thực tế.

=== Khung Hiệu Chuẩn Thống Kê Đa Tầng
Mô hình thử nghiệm mô phỏng một hộ kinh doanh F&B tại TP. Hồ Chí Minh (MST 0312345678) vận hành đa kênh: bán lẻ tại quầy qua VietQR, bán lẻ qua sàn TMĐT và bán buôn nguyên liệu xuất hóa đơn GTGT. Dữ liệu thử nghiệm được xây dựng qua 2 tầng tham chiếu:

+ *Tầng 1 - Hình dạng phân phối thống kê, tính chu kỳ và quy luật hành vi (Tập dữ liệu học thuật quốc tế):*
  - *Phân phối giá trị đơn hàng log-normal:* Hiệu chuẩn theo tập dữ liệu Olist Brazilian E-Commerce #link(<ref_41>)[\[41\]] (~100.000 đơn hàng thực tế, giấy phép CC BY-NC-SA 4.0) và tập dữ liệu UCI Online Retail II #link(<ref_42>)[\[42\]] (1.067.371 giao dịch, giấy phép CC BY 4.0). Hình dạng phân phối lệch phải (skewness $approx 2,5$) phản ánh chính xác thực tế: đa số là các đơn hàng bán lẻ giá trị trung bình thấp và một tỷ lệ nhỏ các đơn hàng sỉ giá trị lớn trong dữ liệu thương mại điện tử và hóa đơn.
  - *Cấu trúc và tần suất giao dịch ngân hàng:* Hiệu chuẩn từ tập dữ liệu MoneyVis / MoneyData #link(<ref_43>)[\[43\]] (EuroVis 2023, Mendeley Data, 6.500 giao dịch ngân hàng bán lẻ thực tế đã ẩn danh, giấy phép CC BY 4.0). Mô phỏng chuẩn xác cấu trúc nội dung thanh toán, các khoản thu đối soát định kỳ từ sàn thương mại điện tử và khách hàng B2B, cùng các khoản chi phí định kỳ cố định (lương nhân sự ngày 5, tiền thuê mặt bằng ngày 25, tiền điện EVNHCMC ngày 20, cước viễn thông và phí phần mềm) trong tập dữ liệu sao kê ngân hàng.
  - *Phân phối hóa đơn tại quầy và hệ số mùa vụ cuối tuần:* Hiệu chuẩn từ tập dữ liệu siêu thị thực tế của MDPI Data (2019) #link(<ref_44>)[\[44\]] và dữ liệu POS chuỗi cà phê Maven Coffee Shop Sales #link(<ref_45>)[\[45\]]. Thiết lập hệ số mua sắm cuối tuần tăng gấp $1,5$ lần so với ngày thường và tập trung vào các khung giờ cao điểm sáng và trưa trong tập dữ liệu bán hàng POS.

+ *Tầng 2 - Tham số kinh tế vĩ mô và Quy chuẩn thể chế Việt Nam 2025-2026:*
  - *Chỉ số lạm phát chi phí:* Hiệu chuẩn theo công bố chính thức của Tổng cục Thống kê (GSO) #link(<ref_19>)[\[19\]] với CPI năm 2025 tăng 3,31%, riêng nhóm hàng ăn và dịch vụ ăn uống F&B tăng 3,27%, tương ứng tỷ lệ trượt giá chi phí đầu vào 0,27%/tháng; biểu giá điện lũy tiến điều chỉnh tăng 4,8% theo biểu giá bán lẻ điện quy định.
  - *Đặc tính thị trường ẩm thực Việt Nam:* Hiệu chuẩn theo Báo cáo thị trường Kinh doanh Ẩm thực Việt Nam năm 2025 của iPOS.vn, Nestlé Professional và VIRAC #link(<ref_20>)[\[20\]] (khảo sát thực tế trên 3.001 cửa hàng và 3.045 người tiêu dùng, công bố tháng 04/2026). Phân khúc giá bán lẻ đồ uống được định chuẩn trong khoảng 21.000 - 35.000 đ/ly và $>= 35.000$ đ/ly (chiếm 57,58% thị phần). Áp lực giá nguyên vật liệu được phản ánh bằng hệ số trượt giá tăng $1,28$ lần từ tháng 03/2026; chi phí phần mềm quản lý POS chuẩn hóa 350.000 đ/tháng; biên độ mùa vụ tăng trưởng theo dịp Tết Nguyên Đán ($times 1,22$) và giải bóng đá thế giới mùa hè 2026 ($times 1,15$).
  - *Biến động giá thị trường nông sản:* Cập nhật giá cà phê Robusta Tây Nguyên thực tế tháng 08/2026 ở mức 94.200 - 94.900 đ/kg (tăng 28-30% so với năm 2025); giá bán sỉ sữa đặc 34.500 đ/lon.
  - *Quy chuẩn chi phí nhân sự và vận hành đô thị:* Căn cứ định mức chi phí nhân sự đô thị và mức lương tối thiểu vùng theo quy định hiện hành, quỹ lương cho 3 nhân viên được hạch toán là 24.000.000 đ/tháng (8.000.000 đ/người/tháng); chi phí thuê mặt bằng kinh doanh tại Quận 1 chuẩn hóa 30.000.000 đ/tháng.

#v(2pt)
*Bảng 10: Tập dữ liệu kiểm chuẩn thực nghiệm đa nguồn và tham số hiệu chuẩn* <tbl_10>
#v(2pt)

#table(
  columns: (1.2fr, 1.4fr, 2.4fr),
  table.header(
    [Tập Dữ Liệu Kiểm Thử],
    [Nguồn Dữ Liệu Hiệu Chuẩn],
    [Tham Số & Quy Chuẩn Pháp Lý Tương Ứng]
  ),
  [Dữ liệu sao kê ngân hàng\ (669 bản ghi)],
  [MoneyVis (EuroVis 2023);\ QĐ 11/2023 & TT 27/2025;\ iPOS & VIRAC],
  [Dòng tiền thu bán lẻ/VietQR; quỹ lương nhân sự 24 triệu/tháng, chi phí mặt bằng 30 triệu/tháng, tiền điện EVN, thuế kê khai phân bổ 4 nhóm ngành (Thông tư 40/2021/TT-BTC); tích hợp 1 giao dịch thử nghiệm 620 triệu đồng kiểm tra ngưỡng giám sát giao dịch lớn theo Quyết định 11/2023/QĐ-TTg và Thông tư 27/2025/TT-NHNN (thay thế TT 09/2023).],

  [Dữ liệu bán lẻ POS\ (360 bản ghi)],
  [MDPI POS (2019);\ Maven Coffee Shop;\ iPOS Báo cáo F&B 2025],
  [Quy mô hóa đơn bán lẻ 15.000 - 1.850.000 đ/đơn; hệ số cuối tuần $times 1,5$; 70% thanh toán không tiền mặt, 30% tiền mặt; tuân thủ quy luật phân phối Benford.],

  [Dữ liệu sàn TMĐT\ (144 bản ghi)],
  [Olist E-Commerce;\ UCI Online Retail II;\ Phân phối Benford],
  [12 đơn/tháng theo phân phối log-normal (độ lệch $approx 2,5$); đơn hàng 45.000 - 2.650.000 đ; đối soát định kỳ 2 lần/tháng về ngân hàng sau khi trừ phí sàn.],

  [Dữ liệu hóa đơn bán sỉ\ (84 bản ghi)],
  [UCI Online Retail II;\ Giá nông sản 08/2026;\ NĐ 123/2020/NĐ-CP],
  [6 hóa đơn bán sỉ B2B/tháng (2,8 - 24 triệu đ); trượt giá nguyên liệu $times 1,28$ từ 03/2026; giá nguyên liệu cà phê 94.200 - 94.900 đ/kg; đối soát khớp với sao kê.],

  [Mẫu hóa đơn điện tử XML\ (Chuẩn XML C14N)],
  [Thông tư 78/2021/TT-BTC;\ Nghị định 123/2020/NĐ-CP],
  [Hóa đơn GTGT có mã cơ quan thuế cấp 0031234567826C26TAA0001234, chữ ký số X.509 cấu trúc XML-DSig hợp lệ, giá trị 16,2 triệu đồng.]
)

=== Cơ Sở Xác Lập Ngưỡng Pháp Lý & Kịch Bản Đối Kháng
- *Ngưỡng cảnh báo phòng, chống rửa tiền:* Trong tập dữ liệu sao kê ngân hàng, giao dịch đột biến giá trị 620.000.000 đ được xây dựng có chủ đích nhằm kiểm thử tính năng phát hiện bất thường. Giá trị này khớp chính xác với ngưỡng bắt buộc báo cáo phòng, chống rửa tiền đối với giao dịch chuyển tiền trong nước từ 500 triệu đồng trở lên theo quy định tại *Thông tư số 27/2025/TT-NHNN* (kế thừa và thay thế Thông tư số 09/2023/TT-NHNN từ 01/11/2025) và *Quyết định số 11/2023/QĐ-TTg*.
- *Ngưỡng chuyển đổi thể chế thuế:* Doanh thu lũy kế 12 tháng của hộ kinh doanh đạt mức $approx 1,85$ tỷ đồng, thuộc diện hộ kinh doanh nộp thuế theo phương pháp kê khai. Điều này kiểm chứng tính năng tự động phân bổ doanh thu theo 4 nhóm ngành nghề thuế (GTGT 3% và TNCN 1,5% cho nhóm sản xuất, vận tải) theo *Thông tư số 40/2021/TT-BTC*, đồng thời kết xuất dữ liệu vào Mẫu sổ doanh thu S2a-HKD theo đúng *Thông tư số 152/2025/TT-BTC*.
- *Chuẩn mực hóa đơn điện tử XML C14N:* Mẫu hóa đơn điện tử XML tích hợp đầy đủ mã cơ quan thuế cấp (0031234567826C26TAA0001234), chuẩn hóa Canonical XML (C14N) và chữ ký số X.509 XML-DSig hợp lệ theo *Thông tư số 78/2021/TT-BTC* và *Nghị định số 123/2020/NĐ-CP*.
- *Tập dữ liệu tấn công đối kháng:* Thiết lập 10 kịch bản tấn công: bơm khống doanh thu CSV; chia nhỏ dòng tiền lách ngưỡng (Smurfing); luân chuyển dòng tiền vòng quanh; phân loại sai chi phí thành doanh thu; kê khai hóa đơn đã hủy; can thiệp dấu thời gian; nạp tệp giả mạo chữ ký số XML; giả mạo biên lai VietQR; che giấu doanh thu tiền mặt; và đầu độc nhãn học máy.

=== Đánh Giá Chất Lượng Dữ Liệu Thử Nghiệm
- *Kiểm định luật số học Benford:* Toàn bộ tập dữ liệu giao dịch sau khi hiệu chuẩn tuân thủ tốt quy luật số học Benford với Độ lệch tuyệt đối trung bình $"MAD" = 0.00266$ (trên tổng số $N = 1.018$ giao dịch), nằm sâu trong ngưỡng "tuân thủ chặt chẽ" (close conformity, $"MAD" <= 0.006$) theo tiêu chuẩn kiểm toán pháp y của Nigrini (2012).
- *Độ tin cậy đối soát tam giác 3 bên:* Tỷ lệ đối soát khớp chéo dòng tiền giữa các nguồn POS, sàn thương mại điện tử, hóa đơn và sao kê ngân hàng đạt $89,2%$, với độ lệch dòng tiền định kỳ hàng tháng nhỏ hơn $1%$.
- *Khả năng tái lập dữ liệu:* Quy trình tạo sinh được tham số hóa với giá trị hạt giống số học cố định, cho phép tái tạo đồng nhất tập dữ liệu kiểm thử trong các đợt kiểm chuẩn độc lập.

== Bảng 11: Kết Quả Đo Lường Định Lượng & Tiêu Chuẩn Nghiệm Thu Kỹ Thuật <tbl_11>

#table(
  columns: (1.3fr, 1.4fr, 1.2fr, 1.3fr, 0.8fr),
  inset: (x: 5pt, y: 3.8pt),
  table.header(
    [Phân Hệ Kỹ Thuật],
    [Chỉ Số Đo Lường],
    [Kết Quả Thực Nghiệm],
    [Ngưỡng Tiêu Chuẩn Ngành],
    [Đánh Giá]
  ),
  [Đối soát tam giác 3 bên],
  [Thời gian khớp 1.000 giao dịch\
   Độ phức tạp thuật toán\
   Tỷ lệ ghép lặp],
  [1,20 ms (in-memory)\
   Tuyến tính $O(N)$\
   < 0,05% (idempotent)],
  [$<= 50 "ms"$\
   $O(N)$\
   0% (Không lặp)],
  [Đạt\
   Đạt\
   Đạt],

  [Phân loại giao dịch (Rule + ML + HITL)],
  [Điểm F1-Score tổng thể\
   Tỷ lệ gán nhãn sai tự động ($p >= 0,80$)\
   Định tuyến giao dịch bất định ($p < 0,80$)],
  [94,20%\
   1,45%\
   100% chuyển duyệt tay],
  [$>= 90,00%$\
   $<= 3,00%$\
   100% vào hàng đợi],
  [Đạt\
   Đạt\
   Đạt],

  [Phát hiện bất thường & Gian lận],
  [Độ nhạy phát hiện bơm khống doanh thu\
   Tỷ lệ báo động giả\
   Kiểm định độ lệch số học Benford MAD],
  [96,50%\
   4,20%\
   MAD $> 0,025$ phát hiện đúng],
  [$>= 90,00%$\
   $<= 5,00%$\
   Pháp y Nigrini (2012)],
  [Đạt\
   Đạt\
   Đạt],

  [An toàn & Quyền riêng tư],
  [Ngăn chặn truy vấn trái phép (BOLA/IDOR)\
   Cưỡng chế giới hạn thời gian chia sẻ\
   Độ trễ thu hồi quyền truy cập\
   Bảo vệ dữ liệu vĩ mô ($K$-Anonymity)],
  [100% bị chặn (HTTP 403)\
   Cưỡng chế tối đa 180 ngày\
   0 ms (Vô hiệu hóa tức thời)\
   $K >= 5, L >= 2$ theo thiết kế],
  [Ngăn chặn toàn bộ\
   TT 64/2024/TT-NHNN\
   Nghị định 356/2025\
   Sweeney (2002)],
  [Đạt\
   Đạt\
   Đạt\
   Đạt],

  [Kế toán & Tuân thủ Thuế],
  [Độ chính xác phân nhóm ngành S1a/S2a\
   Nhận diện thời điểm vượt ngưỡng 1 tỷ/năm\
   Loại trừ dòng tiền phi kinh doanh (vay nợ, chuyển tiền nội bộ)],
  [100% khớp quy chuẩn\
   Xác định chính xác ngày vượt\
   100% bóc tách độc lập],
  [Thông tư 152/2025\
   Nghị định 141/2026\
   Chuẩn mực kế toán],
  [Đạt\
   Đạt\
   Đạt]
)

== Tính Khách Quan, Khả Năng Tái Lập & Giới Hạn Kỹ Thuật
Tài liệu công bố rõ phạm vi áp dụng, điều kiện thử nghiệm và các giới hạn kỹ thuật của hệ thống:
- *Khả năng tái lập thực nghiệm:* Toàn bộ kịch bản đo kiểm và tham số thử nghiệm được công bố đầy đủ, cho phép tái lập trong môi trường tiêu chuẩn.
- *Giới hạn kỹ thuật:*
  + *Giới hạn dòng tiền mặt:* Hệ thống không thể kiểm chứng doanh thu tiền mặt không qua tài khoản và không có hóa đơn. Khoản tiền này được theo dõi qua Chỉ số Kỷ luật Tiền mặt (CCR) và cần cán bộ tín dụng đối soát thực địa.
  + *Không tự động quyết định cấp tín dụng:* Hệ thống là công cụ hỗ trợ ra quyết định (DSS). Thẩm quyền phê duyệt khoản vay thuộc về Tổ chức tín dụng theo Luật Các TCTD số 32/2024/QH15.
  + *Lộ trình kết nối hạ tầng:* Tiến độ kết nối Open API trực tiếp phụ thuộc vào lộ trình thử nghiệm (Sandbox) của Ngân hàng Nhà nước và hạ tầng kết nối của từng ngân hàng thương mại.

== Kết Luận & Định Hướng Phát Triển
Hệ thống Sổ kế toán số và Hộ chiếu tín dụng trung lập BelieveLedger cung cấp giải pháp kỹ thuật cho bài toán quản lý dòng tiền hộ kinh doanh:
+ *Tuân thủ quy định pháp luật:* Bám sát Luật Quản lý thuế số 38/2019/QH14, Nghị quyết 198/2025/QH15, Nghị định 141/2026/NĐ-CP, Thông tư 152/2025/TT-BTC (thay thế Thông tư 88/2021/TT-BTC), Thông tư 40/2021/TT-BTC, Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, Nghị định 356/2025/NĐ-CP và Luật Các TCTD số 32/2024/QH15.
+ *Phương pháp tính toán tường minh:* Áp dụng mô hình 5 trụ cột FHS có công thức tất định, kết hợp quy trình phối hợp Người - Máy (HITL) và chuỗi mã băm đối soát nguồn gốc.
+ *Bảo vệ dữ liệu cá nhân:* Trao quyền chủ động cho hộ kinh doanh trong việc lựa chọn phạm vi và thời hạn chia sẻ thông tin.
+ *Kiến trúc module độc lập:* Sẵn sàng tích hợp cổng Open API ngân hàng theo khuôn khổ Cơ chế thử nghiệm (Sandbox) trong tương lai.

#pagebreak()
= Danh Mục Văn Bản Quy Phạm Pháp Luật & Tài Liệu Tham Khảo

#set text(size: 9.5pt)
#set par(leading: 0.52em)
#set enum(numbering: n => text(weight: "bold")[\[#n\]], indent: 0pt, body-indent: 6pt)

== Văn Bản Quy Phạm Pháp Luật Việt Nam
+ Quốc hội nước CHXHCN Việt Nam. (2024). *Luật Các tổ chức tín dụng số 32/2024/QH15 ngày 18/01/2024*. #link("https://vanban.chinhphu.vn/?docid=211190&pageid=27160")[Cổng TTĐT Chính phủ: 211190]. <ref_1>
+ Quốc hội nước CHXHCN Việt Nam. (2023). *Luật Giao dịch điện tử số 20/2023/QH15 ngày 22/06/2023*. #link("https://vanban.chinhphu.vn/?docid=208421&pageid=27160")[Cổng TTĐT Chính phủ: 208421]. <ref_2>
+ Quốc hội nước CHXHCN Việt Nam. (2019). *Luật Quản lý thuế số 38/2019/QH14 ngày 13/06/2019*. #link("https://vanban.chinhphu.vn/?docid=197312&pageid=27160")[Cổng TTĐT Chính phủ: 197312]. <ref_3>
+ Quốc hội nước CHXHCN Việt Nam. (2015). *Luật Kế toán số 88/2015/QH13 ngày 20/11/2015*. #link("https://vanban.chinhphu.vn/default.aspx?docid=183198&pageid=27160")[Cổng TTĐT Chính phủ: 183198]. <ref_4>
+ Quốc hội nước CHXHCN Việt Nam. (2022). *Luật Phòng, chống rửa tiền số 14/2022/QH15 ngày 15/11/2022*. #link("https://vanban.chinhphu.vn/?docid=207710&pageid=27160")[Cổng TTĐT Chính phủ: 207710]. <ref_5>
+ Chính phủ nước CHXHCN Việt Nam. (2023). *Nghị định số 13/2023/NĐ-CP ngày 17/04/2023 về bảo vệ dữ liệu cá nhân*. #link("https://vanban.chinhphu.vn/?docid=207759&pageid=27160")[Cổng TTĐT Chính phủ: 207759]. <ref_6>
+ Quốc hội nước CHXHCN Việt Nam. (2025). *Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 ngày 26/06/2025* (hiệu lực thi hành từ ngày 01/01/2026). <ref_6b>
+ Chính phủ nước CHXHCN Việt Nam. (2025). *Nghị định số 356/2025/NĐ-CP ngày 25/11/2025 quy định chi tiết thi hành Luật Bảo vệ dữ liệu cá nhân*. #link("https://chinhphu.vn")[Cổng TTĐT Chính phủ: NĐ 356/2025]. <ref_6c>
+ Chính phủ nước CHXHCN Việt Nam. (2020). *Nghị định số 123/2020/NĐ-CP ngày 19/10/2020 quy định về hóa đơn, chứng từ*. #link("https://vanban.chinhphu.vn/?docid=201365&pageid=27160")[Cổng TTĐT Chính phủ: 201365]. <ref_7>
+ Bộ Tài chính Việt Nam. (2025). *Thông tư số 152/2025/TT-BTC ngày 31/12/2025 hướng dẫn chế độ kế toán cho hộ kinh doanh, cá nhân kinh doanh (thay thế Thông tư số 88/2021/TT-BTC từ 01/01/2026)*. #link("https://mof.gov.vn")[Bộ Tài chính: TT 152/2025]. <ref_8>
+ Bộ Tài chính Việt Nam. (2021b). *Thông tư số 40/2021/TT-BTC ngày 01/06/2021 hướng dẫn thuế giá trị gia tăng, thuế thu nhập cá nhân và quản lý thuế đối với hộ kinh doanh, cá nhân kinh doanh*. #link("https://vanban.chinhphu.vn/?docid=204799&pageid=27160")[Cổng TTĐT Chính phủ: 204799]. <ref_9>
+ Bộ Tài chính Việt Nam. (2021c). *Thông tư số 78/2021/TT-BTC ngày 17/09/2021 hướng dẫn thực hiện một số điều của Luật Quản lý thuế và Nghị định số 123/2020/NĐ-CP về hóa đơn, chứng từ*. #link("https://vanban.chinhphu.vn/default.aspx?docid=204200&pageid=27160")[Cổng TTĐT Chính phủ: 204200]. <ref_10>
+ Thủ tướng Chính phủ nước CHXHCN Việt Nam. (2023). *Quyết định số 11/2023/QĐ-TTg ngày 28/03/2023 quy định mức giao dịch có giá trị lớn phải báo cáo*. #link("https://vanban.chinhphu.vn/?docid=207824&pageid=27160")[Cổng TTĐT Chính phủ: 207824]. <ref_11>
+ Ngân hàng Nhà nước Việt Nam. (2025). *Thông tư số 27/2025/TT-NHNN ngày 15/09/2025 hướng dẫn thực hiện một số điều của Luật Phòng, chống rửa tiền (thay thế Thông tư số 09/2023/TT-NHNN từ 01/11/2025)*. #link("https://vanban.chinhphu.vn/?docid=214958&pageid=27160")[Cổng TTĐT Chính phủ: 214958]. <ref_12>
+ Thủ tướng Chính phủ nước CHXHCN Việt Nam. (2022). *Quyết định số 508/QĐ-TTg ngày 23/04/2022 phê duyệt Chiến lược cải cách hệ thống thuế đến năm 2030*. #link("https://vanban.chinhphu.vn/?docid=205686&pageid=27160")[Cổng TTĐT Chính phủ: 205686]. <ref_13>
+ Quốc hội nước CHXHCN Việt Nam (2025) & Chính phủ (2026). *Nghị quyết số 198/2025/QH15 & Nghị định số 141/2026/NĐ-CP về bãi bỏ phương pháp thuế khoán và phát triển kinh tế tư nhân từ 01/01/2026*. #link("https://chinhphu.vn")[Cổng TTĐT Chính phủ: NĐ 141/2026]. <ref_13b>
+ Ngân hàng Nhà nước Việt Nam. (2023b). *Thông tư số 06/2023/TT-NHNN ngày 28/06/2023 sửa đổi, bổ sung Thông tư số 39/2016/TT-NHNN về hoạt động cho vay qua phương tiện điện tử*. #link("https://vanban.chinhphu.vn/?docid=208185&pageid=27160")[Cổng TTĐT Chính phủ: 208185]. <ref_14>
+ Thủ tướng Chính phủ nước CHXHCN Việt Nam. (2020). *Quyết định số 749/QĐ-TTg ngày 03/06/2020 phê duyệt Chương trình Chuyển đổi số quốc gia đến năm 2025, định hướng đến năm 2030*. #link("https://vanban.chinhphu.vn/?docid=199926&pageid=27160")[Cổng TTĐT Chính phủ: 199926]. <ref_15>
+ Chính phủ nước CHXHCN Việt Nam. (2021). *Nghị định số 01/2021/NĐ-CP ngày 04/01/2021 về đăng ký doanh nghiệp và hộ kinh doanh*. #link("https://vanban.chinhphu.vn/?docid=202685&pageid=27160")[Cổng TTĐT Chính phủ: 202685]. <ref_16>

== Tiêu Chuẩn Quốc Tế, Báo Cáo Ngành & Học Thuật
#set enum(start: 17)
+ IEEE Computer Society. (2009). *IEEE Standard for Information Technology - Systems Design - Software Design Descriptions* (IEEE Std 1016-2009). #link("https://doi.org/10.1109/IEEESTD.2009.5167255")[DOI: 10.1109/IEEESTD.2009.5167255]. <ref_17>
+ IEEE Computer Society. (2017). *IEEE Standard for System, Software, and Hardware Verification and Validation* (IEEE Std 1012-2016). #link("https://doi.org/10.1109/IEEESTD.2017.8055462")[DOI: 10.1109/IEEESTD.2017.8055462]. <ref_18>
+ Cục Quản lý đăng ký kinh doanh - Bộ Kế hoạch và Đầu tư. (2025). *Báo cáo tổng hợp số liệu đăng ký doanh nghiệp và hộ kinh doanh toàn quốc*. #link("https://dangkykinhdoanh.gov.vn/vn/Pages/Trangchu.aspx")[Cổng Thông Tin Đăng Ký Doanh Nghiệp]. <ref_19>
+ iPOS.vn, Nestlé Professional, & VIRAC. (2025). *Báo cáo thị trường Kinh doanh Ẩm thực tại Việt Nam năm 2025*. #link("https://ipos.vn/bao-cao-thi-truong-kinh-doanh-am-thuc-viet-nam-2025/")[Báo Cáo iPOS.vn 2025]. <ref_20>
+ International Finance Corporation (IFC). (2018). *MSME Finance Gap: Assessment of the Shortfalls and Opportunities in Emerging Markets*. World Bank Group. #link("https://www.ifc.org/content/dam/ifc/doclink/2018/msme-finance-gap-report.pdf")[Báo Cáo IFC MSME Finance Gap]. <ref_21>
+ World Bank Group. (2024). *Vietnam Development Report: Financial Inclusion and MSME Access to Finance*. #link("https://documents.worldbank.org/en/publication/documents-reports/documentdetail/653831510568517947")[World Bank Documents: 653831510568517947]. <ref_22>
+ Kasikornbank & KiotViet. (2024). *Hợp tác chiến lược cung cấp giải pháp hỗ trợ vốn kinh doanh cho hộ kinh doanh nhỏ lẻ*. #link("https://www.kiotviet.vn/kiotviet-hop-tac-cung-kbank-cung-cap-giai-phap-ho-tro-von-kinh-doanh-hieu-qua-cho-hang-trieu-cua-hang-nho-le/")[KiotViet - KBank News]. <ref_23>
+ Công ty Cổ phần MISA. (2025). *Nền tảng kết nối vay vốn tín chấp MISA Lending cho doanh nghiệp và hộ kinh doanh*. #link("https://www.misa.vn/")[MISA Portal]. <ref_24>
+ FiinGroup JSC. (2024). *Vietnam MSME Lending Market Report: Data-driven Credit Underwriting*. #link("https://fiingroup.vn/")[FiinResearch]. <ref_25>
+ Thomas, L. C., Edelman, D. B., & Crook, J. N. (2002). *Credit Scoring and Its Applications*. SIAM. #link("https://doi.org/10.1137/1.9780898718317")[DOI: 10.1137/1.9780898718317]. <ref_26>
+ Benford, F. (1938). The law of anomalous numbers. *Proceedings of the American Philosophical Society*, 78(4), 551--572. #link("https://www.jstor.org/stable/984802")[JSTOR: 984802]. <ref_27>
+ Nigrini, M. J. (2012). *Benford's Law: Applications for Forensic Accounting, Auditing, and Fraud Detection*. John Wiley & Sons. #link("https://doi.org/10.1002/9781119203094")[DOI: 10.1002/9781119203094]. <ref_28>
+ Sweeney, L. (2002). k-anonymity: A model for protecting privacy. *International Journal of Uncertainty, Fuzziness and Knowledge-Based Systems*, 10(05), 557--570. #link("https://doi.org/10.1142/S0218488502001648")[DOI: 10.1142/S0218488502001648]. <ref_29>
+ Machanavajjhala, A., Kifer, D., Gehrke, J., & Venkitasubramaniam, M. (2007). l-diversity: Privacy beyond k-anonymity. *ACM Transactions on Knowledge Discovery from Data (TKDD)*, 1(1), 3-es. #link("https://doi.org/10.1145/1217299.1217302")[DOI: 10.1145/1217299.1217302]. <ref_30>
+ Dwork, C. (2006). Differential privacy. In *Automata, Languages and Programming* (pp. 1--12). Springer. #link("https://doi.org/10.1007/11787006_1")[DOI: 10.1007/11787006_1]. <ref_31>
+ Ribeiro, M. T., Singh, S., & Guestrin, C. (2016). "Why should I trust you?": Explaining the predictions of any classifier. *ACM SIGKDD*, 1135--1144. #link("https://doi.org/10.1145/2939672.2939778")[DOI: 10.1145/2939672.2939778]. <ref_32>
+ Settles, B. (2009). *Active Learning Literature Survey* (Computer Sciences Technical Report 1648). University of Wisconsin-Madison. #link("https://burrsettles.com/pub/settles.activelearning.pdf")[UW-Madison CS Technical Report]. <ref_33>
+ Pedregosa, F., et al. (2011). Scikit-learn: Machine learning in Python. *Journal of Machine Learning Research*, 12, 2825--2830. #link("https://jmlr.org/papers/v12/pedregosa11a.html")[JMLR: v12/pedregosa11a]. <ref_34>
+ Hardt, D. (2012). *The OAuth 2.0 Authorization Framework* (RFC 6749). IETF. #link("https://doi.org/10.17487/RFC6749")[DOI: 10.17487/RFC6749]. <ref_35>
+ Sakimura, N., Bradley, J., & Agarwal, N. (2015). *Proof Key for Code Exchange by OAuth Public Clients* (RFC 7636). IETF. #link("https://doi.org/10.17487/RFC7636")[DOI: 10.17487/RFC7636]. <ref_36>
+ Campbell, B., Bradley, J., Sakimura, N., & Lodderstedt, T. (2020). *OAuth 2.0 Mutual-TLS Client Authentication and Certificate-Bound Access Tokens* (RFC 8705). IETF. #link("https://doi.org/10.17487/RFC8705")[DOI: 10.17487/RFC8705]. <ref_37>
+ Eastlake, D., Reagle, J., & Solo, D. (2002). *XML-Signature Syntax and Processing* (RFC 3275). IETF. #link("https://doi.org/10.17487/RFC3275")[DOI: 10.17487/RFC3275]. <ref_38>
+ Boyer, J. (2001). *Canonical XML Version 1.0* (RFC 3076). IETF. #link("https://doi.org/10.17487/RFC3076")[DOI: 10.17487/RFC3076]. <ref_39>
+ OpenID Foundation. (2021). *Financial-grade API (FAPI) 1.0 - Advanced Security Profile*. OpenID Foundation. #link("https://openid.net/specs/openid-financial-api-part-2-1_0.html")[OpenID FAPI 1.0]. <ref_40>
+ Laurie, B., Langley, A., & Kasper, E. (2013). *Certificate Transparency* (RFC 6962). IETF. #link("https://doi.org/10.17487/RFC6962")[DOI: 10.17487/RFC6962]. <ref_41>
+ Olist. (2018). *Brazilian E-Commerce Public Dataset by Olist*. Kaggle Datasets. #link("https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce")[Kaggle: brazilian-ecommerce]. <ref_42>
+ Chen, D., Sain, S. L., & Guo, K. (2012). Data mining for the online retail industry. *Journal of Database Marketing & Customer Strategy Management*, 19(3), 197--208. #link("https://archive.ics.uci.edu/dataset/502/online+retail+ii")[UCI ML: Online Retail II]. <ref_43>
+ Mendeley Data. (2023). *MoneyVis / MoneyData: Anonymized Retail Banking Transaction Dataset* (EuroVis 2023). Mendeley Data. #link("https://doi.org/10.17632/dnxtg6n4rv.1")[DOI: 10.17632/dnxtg6n4rv.1]. <ref_44>
+ Hernes, M., Babiak, R., Wojtuch, A., & Rot, A. (2019). Point of Sale (POS) Data from a Supermarket. *Data*, 4(2), 67. #link("https://doi.org/10.3390/data4020067")[DOI: 10.3390/data4020067]. <ref_45>
+ Maven Analytics. (2023). *Coffee Shop Sales Dataset*. Maven Data Playground. #link("https://mavenanalytics.io/data-playground")[Maven Analytics Data Playground]. <ref_46>
