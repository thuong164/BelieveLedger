import type { Page, Route } from '@playwright/test';
import fixture from '../fixtures/caphexanh-state.json' with { type: 'json' };
import {
  initialReviewState,
  matchPortalRoute,
  portalSessionByEmail,
  portalSessionByToken,
  type DemoUser,
  type PortalReviewState,
} from './portal-mocks';

const ARTIFICIAL_DELAY_MS = 150;

type MutableState = {
  transactions: Array<Record<string, unknown>>;
  consents: Array<Record<string, unknown>>;
  /** Persona selected by the last /auth/login call. */
  currentUser: DemoUser;
  /** 4-Eyes review state mutated by PATCH /bank/profiles/:id/review. */
  bankReview: PortalReviewState;
};

function json(route: Route, body: unknown, status = 200): Promise<void> {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
}

function pathOf(url: string): string {
  try {
    return new URL(url).pathname.replace(/\/+$/, '') || '/';
  } catch {
    return url;
  }
}

function queryOf(url: string): Record<string, string> {
  try {
    return Object.fromEntries(new URL(url).searchParams.entries());
  } catch {
    return {};
  }
}

function tokenOf(headerValue: string | undefined): string {
  return (headerValue ?? '').replace(/^Bearer\s+/i, '').trim();
}

async function delay(): Promise<void> {
  await new Promise((r) => setTimeout(r, ARTIFICIAL_DELAY_MS));
}

const XAI_9001 = {
  transactionId: 9001,
  amount: -5000000,
  transactionDate: '2026-09-18',
  description: '5.000.000 đ - tra tien com me gui - Momo',
  source: 'bank_statement',
  category: 'expense',
  anomalyType: 'CASH_CAPTURE_ANOMALY',
  anomalyScore: 0.942,
  severity: 'high',
  rootCauseDiagnosis:
    'Giao dịch nội bộ cá nhân - Phát hiện từ khóa sinh hoạt gia đình, không đính kèm mã hóa đơn thuế GTGT',
  evidenceSummary: 'Confidence 94.2% · Keyword FAMILY + thiếu mã CQT',
  recommendedAction: 'Phân loại vào Vốn chủ sở hữu / Chi phí cá nhân',
  featureWeights: [
    {
      feature: 'family_keyword',
      label: 'Từ khóa sinh hoạt gia đình',
      contribution: 0.42,
      direction: 'risk_increasing',
      baselineValue: 'không',
      observedValue: 'com me gui',
    },
    {
      feature: 'tax_invoice',
      label: 'Mã hóa đơn GTGT',
      contribution: 0.28,
      direction: 'risk_increasing',
      baselineValue: 'có',
      observedValue: 'không',
    },
  ],
  regulatoryReference: 'Thông tư 152/2025/TT-BTC',
};

/**
 * In-memory stateful interceptor for all /api/v1 routes.
 */
export async function installMockServer(page: Page): Promise<MutableState> {
  const state: MutableState = {
    transactions: structuredClone(fixture.transactions) as Array<Record<string, unknown>>,
    consents: structuredClone(fixture.consents) as Array<Record<string, unknown>>,
    currentUser: fixture.user as DemoUser,
    bankReview: initialReviewState(),
  };

  await page.route('**/api/v1/**', async (route) => {
    const req = route.request();
    const method = req.method().toUpperCase();
    const pathname = pathOf(req.url());
    const apiPath = pathname.replace(/^\/api\/v1/, '') || '/';
    const query = queryOf(req.url());
    const postBody = (req.postDataJSON?.() ?? {}) as Record<string, unknown>;

    await delay();

    if (method === 'POST' && apiPath.endsWith('/auth/login')) {
      const email = String(postBody.email ?? '');
      const portal = portalSessionByEmail(email);
      if (portal) {
        state.currentUser = portal.user;
        return json(route, {
          access_token: portal.token,
          token_type: 'bearer',
          user: portal.user,
        });
      }
      state.currentUser = fixture.user as DemoUser;
      return json(route, {
        access_token: fixture.token,
        token_type: 'bearer',
        user: fixture.user,
      });
    }
    if (method === 'GET' && apiPath.endsWith('/auth/me')) {
      const bearer = tokenOf(req.headers()['authorization']);
      const portal = portalSessionByToken(bearer);
      if (portal) {
        state.currentUser = portal.user;
        return json(route, portal.user);
      }
      if (bearer === fixture.token) {
        state.currentUser = fixture.user as DemoUser;
        return json(route, fixture.user);
      }
      return json(route, state.currentUser);
    }

    const portalMatch = matchPortalRoute({
      method,
      apiPath,
      query,
      body: postBody,
      actorId: state.currentUser.id,
      review: state.bankReview,
    });
    if (portalMatch) {
      return json(route, portalMatch.body, portalMatch.status ?? 200);
    }

    if (method === 'GET' && /\/transactions$/.test(apiPath)) {
      return json(route, state.transactions);
    }
    if (method === 'GET' && apiPath.includes('/classification-rules')) {
      return json(route, []);
    }
    const xaiMatch = apiPath.match(/\/transactions\/(\d+)\/xai$/);
    if (method === 'GET' && xaiMatch) {
      return json(route, XAI_9001);
    }
    const resolveMatch = apiPath.match(/\/transactions\/(\d+)\/resolve-anomaly$/);
    if (method === 'POST' && resolveMatch) {
      const id = Number(resolveMatch[1]);
      state.transactions = state.transactions.map((tx) =>
        Number(tx.id) === id
          ? {
              ...tx,
              is_anomaly: false,
              trust_score: 0.98,
              category: 'personal_transfer',
              auto_classified: false,
            }
          : tx,
      );
      return json(route, {
        success: true,
        message: 'Đã chuyển giao dịch sang Tiền Riêng Chủ Hộ',
      });
    }
    const patchTx = apiPath.match(/\/transactions\/(\d+)$/);
    if (method === 'PATCH' && patchTx) {
      const id = Number(patchTx[1]);
      const body = (req.postDataJSON?.() ?? {}) as Record<string, unknown>;
      let updated: Record<string, unknown> = { id };
      state.transactions = state.transactions.map((tx) => {
        if (Number(tx.id) !== id) return tx;
        updated = { ...tx, ...body };
        return updated;
      });
      return json(route, updated);
    }

    if (method === 'GET' && apiPath.includes('/analytics/cash-flow')) {
      return json(route, {
        total_revenue: fixture.cashFlow.total_revenue,
        total_expense: fixture.cashFlow.total_expense,
        net_cash_flow: fixture.cashFlow.net_cash_flow,
        transaction_count: fixture.cashFlow.transaction_count,
      });
    }
    if (method === 'GET' && apiPath.includes('/analytics/per-metric-trust')) {
      return json(route, {
        overall_trust_score: 88,
        overall_trust_tier: '1A',
        metrics: {
          total_revenue: {
            score: 90,
            tier: '1A',
            status: 'verified',
            amount: fixture.cashFlow.total_revenue,
          },
          revenue: {
            score: 90,
            tier: '1A',
            status: 'verified',
            amount: fixture.cashFlow.total_revenue,
          },
          total_expense: {
            score: 85,
            tier: '1B',
            status: 'partial',
            amount: fixture.cashFlow.total_expense,
          },
          expense: {
            score: 85,
            tier: '1B',
            status: 'partial',
            amount: fixture.cashFlow.total_expense,
          },
          net_cash_flow: {
            score: 88,
            tier: '1A',
            status: 'verified',
            amount: fixture.cashFlow.net_cash_flow,
          },
        },
        audit_trail: {
          rules_executed: ['TRIANGULATION_3WAY', 'BENFORD_RETAIL_EXEMPT'],
          timestamp: '2026-09-25T10:00:00+07:00',
        },
      });
    }
    if (method === 'GET' && apiPath.includes('/analytics/audit-trail/')) {
      return json(route, {
        metric_label: 'Doanh thu',
        score: 88,
        tier: 'Tier 1A',
        value: fixture.cashFlow.total_revenue,
        formatted_value: '1.956.000.000 đ',
        timestamp: '2026-09-25T10:00:00+07:00',
        sha256_hash: fixture.trust.sha256,
        merkle_root_hash: fixture.s2a.merkle_root,
        merkle_algorithm: 'RFC6962-SHA256',
        tree_size: fixture.cashFlow.transaction_count,
        sources: [
          {
            source_name: 'Ngân hàng Tier 1A',
            tier: '1A',
            score: 90,
            amount: 900000000,
            pct: 46,
            ref: 'VCB-SOA',
            verified_by: 'Open Banking',
          },
          {
            source_name: 'Hóa đơn XML Tier 1B',
            tier: '1B',
            score: 100,
            amount: 600000000,
            pct: 31,
            ref: 'CQT-XML',
            verified_by: 'C14N',
          },
          {
            source_name: 'POS Tier 2',
            tier: '2',
            score: 85,
            amount: 456000000,
            pct: 23,
            ref: 'KIOTVIET',
            verified_by: 'Hash chain',
          },
        ],
        rules_executed: [
          {
            rule_id: 'BENFORD',
            rule_name: "Benford's Law",
            description: 'Kiểm định phân phối chữ số bán lẻ',
            status: 'passed',
            details: 'RETAIL_EXEMPT',
          },
        ],
        formula: {
          expression: 'TrustScore = Σ(Weight_i × Score_i) - Penalties',
          components: [
            { name: 'Bank', weight: 0.46, score: 90 },
            { name: 'Invoice', weight: 0.31, score: 100 },
            { name: 'POS', weight: 0.23, score: 85 },
          ],
          penalties_applied: [],
          final_score: 88,
        },
      });
    }
    if (method === 'GET' && apiPath.includes('/analytics/health')) {
      return json(route, fixture.health);
    }
    if (method === 'GET' && apiPath.includes('/analytics/stress-test')) {
      const baseRev = fixture.stress.baselineRevenue;
      const baseNet = fixture.stress.baselineNetCashFlow;
      return json(route, {
        baselineRevenue: baseRev,
        baselineNetCashFlow: baseNet,
        monthlyDebtService: 12000000,
        scenarios: {
          '-10': {
            key: '-10',
            name: 'Sốc nhẹ (-10%)',
            dropPct: 10,
            stressedRevenue: baseRev * 0.9,
            monthlyRepaymentCapacity: 11000000,
            dscr: 1.05,
            cashBufferMonths: 2.1,
            status: 'watch',
            notes: 'Sức chịu đựng còn biên an toàn mỏng',
            liquidityRunwayDays: 45,
            creditAssessment: 'watch',
          },
          '-25': {
            key: '-25',
            name: 'Sốc vừa (-25%)',
            dropPct: 25,
            stressedRevenue: baseRev * 0.75,
            monthlyRepaymentCapacity: 8500000,
            dscr: 0.78,
            cashBufferMonths: 1.2,
            status: 'caution',
            notes: fixture.stress.scenarios['-25'].recommendation,
            liquidityRunwayDays: 28,
            creditAssessment: 'caution',
          },
          '-40': {
            key: '-40',
            name: 'Sốc nặng (-40%)',
            dropPct: 40,
            stressedRevenue: baseRev * 0.6,
            monthlyRepaymentCapacity: 5200000,
            dscr: 0.55,
            cashBufferMonths: 0.6,
            status: 'caution',
            notes: 'Cần tái cấu trúc hạn mức',
            liquidityRunwayDays: 14,
            creditAssessment: 'high_risk',
          },
        },
      });
    }
    if (method === 'GET' && apiPath.includes('/analytics/trust')) {
      return json(route, { score: 0.88, tier: '1A' });
    }
    if (method === 'GET' && apiPath.includes('/analytics/alerts')) {
      return json(route, []);
    }
    if (method === 'GET' && apiPath.includes('/analytics/forecast')) {
      return json(route, { forecast: [], method: 'mock' });
    }

    if (method === 'GET' && apiPath.includes('/s1a/export')) {
      return json(route, {
        form: 'S1a-HKD',
        business_name: fixture.user.business_name,
        tax_code: fixture.user.tax_code,
        period: '2026-Q2',
        total_revenue: fixture.s1a.annual_revenue,
        total_expense: fixture.cashFlow.total_expense,
        annual_revenue: fixture.s1a.annual_revenue,
        exceeds_threshold: true,
        monthly_breakdown: fixture.cashFlow.monthly_breakdown,
        transactions: [],
      });
    }
    if (method === 'GET' && apiPath.includes('/s2a/export')) {
      return json(route, {
        form: 'S2a-HKD',
        business_name: fixture.user.business_name,
        tax_code: fixture.user.tax_code,
        period: '2026-Q2',
        industry_group: '3',
        industry_group_label: 'Nhóm 3 - F&B',
        tax_rates: { label: 'F&B 4.5%', gtgt: 3, tncn: 1.5 },
        total_revenue: fixture.s2a.annual_revenue,
        period_revenue: 560000000,
        period_expense: 720000000,
        annual_revenue: fixture.s2a.annual_revenue,
        exceeds_threshold: true,
        estimated_tax: fixture.s2a.estimated_tax,
        annual_estimated_tax: fixture.s2a.estimated_tax,
        monthly_breakdown: fixture.cashFlow.monthly_breakdown,
        transactions: [],
      });
    }

    if (method === 'GET' && apiPath.includes('/passport/latest')) {
      return json(route, fixture.passport);
    }
    if (method === 'POST' && apiPath.includes('/passport/generate')) {
      return json(route, fixture.passport);
    }
    if (method === 'GET' && apiPath.includes('/passport/repayment-estimate')) {
      return json(route, {
        loan_amount: 100000000,
        monthly_payment: 9500000,
        dscr: 0.78,
        recommendation: fixture.stress.scenarios['-25'].recommendation,
      });
    }

    if (method === 'GET' && apiPath.includes('/consent/partners')) {
      return json(route, fixture.partners);
    }
    if (method === 'GET' && apiPath.includes('/consent/list')) {
      return json(route, state.consents);
    }
    if (method === 'POST' && apiPath.includes('/consent/share')) {
      const body = (req.postDataJSON?.() ?? {}) as Record<string, unknown>;
      const created = {
        id: 7001 + state.consents.length,
        recipient_id: 11,
        recipient_email: 'sme@vietcombank.com.vn',
        recipient_name: 'Vietcombank - Khối KHDN Vừa & Nhỏ',
        bank_org_id: 11,
        bank_org_name: 'Vietcombank - Khối KHDN Vừa & Nhỏ',
        bank_org_code: 'VCB',
        shared_fields: body.shared_fields ?? {
          passport: true,
          health_score: true,
          trust_score: true,
          cash_flow: true,
          tax_readiness: true,
          s1a: false,
          s2a: false,
        },
        status: 'active',
        created_at: '2026-09-25T10:00:00+07:00',
        expires_at: '2026-12-24T10:00:00+07:00',
        consent_code: '#CNS-2026-VCB-0925',
      };
      state.consents = [created, ...state.consents];
      return json(route, created);
    }
    const revokeMatch = apiPath.match(/\/consent\/(\d+)\/revoke$/);
    if (method === 'POST' && revokeMatch) {
      const id = Number(revokeMatch[1]);
      state.consents = state.consents.map((c) =>
        Number(c.id) === id ? { ...c, status: 'revoked' } : c,
      );
      return json(route, { ok: true, id });
    }

    if (method === 'GET' && apiPath.includes('/ingestion/documents')) {
      return json(route, []);
    }
    if (method === 'GET') {
      return json(route, Array.isArray([]) ? [] : {});
    }
    return json(route, { ok: true });
  });

  return state;
}
