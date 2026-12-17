import type { User } from "firebase/auth";
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { INITIAL_TENANTS } from "../data/mockSeed";
import type {
  AuditRunResult,
  Campaign,
  ClientPlan,
  ClientTenant,
  GeoGeneratorResult,
  WorkspaceProfile,
} from "../types";
import { OperationType, db, handleFirestoreError } from "./firebase";

const BOOTSTRAPPED_ADMIN_EMAIL = "alan@satsails.com";

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

export function isBootstrappedAdmin(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
  );
}

export async function checkIsAdmin(user: User): Promise<boolean> {
  if (isBootstrappedAdmin(user)) return true;
  const adminPath = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, "admins", user.uid));
    return snap.exists();
  } catch (error) {
    // Non-admins receive permission-denied only if rules reject; treat as non-admin if get fails cleanly,
    // or propagate unexpected errors via handleFirestoreError if needed.
    if (
      error instanceof Error &&
      error.message.toLowerCase().includes("permission")
    ) {
      return false;
    }
    handleFirestoreError(error, OperationType.GET, adminPath);
  }
}

function toIsoString(val: unknown, fallback?: string): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === "string") return val;
  return fallback ?? new Date().toISOString();
}

export async function ensureUserDocuments(
  user: User,
  preferredTenantId: string
): Promise<string> {
  const uid = sanitizeId(user.uid);
  const userPath = `users/${uid}`;
  let resolvedActiveTenantId = sanitizeId(preferredTenantId);

  try {
    const userRef = doc(db, "users", uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid,
        activeTenantId: resolvedActiveTenantId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingActive = snap.data()?.activeTenantId;
      if (typeof existingActive === "string" && existingActive.length > 0) {
        resolvedActiveTenantId = existingActive;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  const privatePath = `users/${uid}/private/info`;
  try {
    const privateRef = doc(db, "users", uid, "private", "info");
    const privateSnap = await getDoc(privateRef);
    const email = (user.email || "usuario@aurageo.app").slice(0, 254);
    const displayName = (user.displayName || "").slice(0, 120);
    const photoUrl = (user.photoURL || "").slice(0, 500);

    if (!privateSnap.exists()) {
      await setDoc(privateRef, {
        uid,
        email,
        displayName,
        photoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(privateRef, {
        email,
        displayName,
        photoUrl,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  return resolvedActiveTenantId;
}

export async function updateUserActiveTenant(
  userUid: string,
  tenantId: string
): Promise<void> {
  const uid = sanitizeId(userUid);
  const cleanTenantId = sanitizeId(tenantId);
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      activeTenantId: cleanTenantId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function buildTenantPayload(
  profile: WorkspaceProfile,
  ownerUid: string,
  isCreate: boolean
) {
  const base = {
    id: sanitizeId(profile.id),
    ownerUid: sanitizeId(ownerUid),
    brandName: profile.brandName.trim().slice(0, 120),
    brandDomain: profile.brandDomain.trim().slice(0, 160),
    sector: (profile.sector || "SaaS B2B").trim().slice(0, 120),
    competitors: profile.competitors.slice(0, 20).map((c) => c.slice(0, 80)),
    plan: profile.plan,
    accountStatus: profile.accountStatus,
    mcpApiKey: profile.mcpApiKey.slice(0, 120),
    monthlyAuditLimit: Math.max(0, Math.min(10000, profile.monthlyAuditLimit)),
    auditsUsed: Math.max(0, Math.min(10000, profile.auditsUsed)),
    updatedAt: serverTimestamp(),
  };
  return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

function buildCampaignPayload(
  tenantId: string,
  ownerUid: string,
  c: Campaign,
  isCreate: boolean
) {
  const base = {
    id: sanitizeId(c.id),
    tenantId: sanitizeId(tenantId),
    ownerUid: sanitizeId(ownerUid),
    name: c.name.trim().slice(0, 160),
    targetUrl: c.targetUrl.trim().slice(0, 500),
    targetAudience: (c.targetAudience || "").slice(0, 240),
    purchaseIntents: (c.purchaseIntents || []).slice(0, 20),
    contextHints: (c.contextHints || []).slice(0, 20),
    guardrail: (c.guardrail || "").slice(0, 200),
    keyDifferentials: (c.keyDifferentials || "").slice(0, 1000),
    maxCpc: Number(c.maxCpc) || 0,
    dailyBudget: Number(c.dailyBudget) || 0,
    status: c.status,
    utmLink: (c.utmLink || "").slice(0, 800),
    aiCoupon: (c.aiCoupon || "").slice(0, 40),
    llmImpressions: Number(c.llmImpressions) || 0,
    mcpClicks: Number(c.mcpClicks) || 0,
    conversionRate: Math.min(100, Math.max(0, Number(c.conversionRate) || 0)),
    attributedRevenue: Number(c.attributedRevenue) || 0,
    spend: Number(c.spend) || 0,
    roas: Number(c.roas) || 0,
    channels: (c.channels && c.channels.length > 0 ? c.channels : ["Gemini"]).slice(0, 5),
    updatedAt: serverTimestamp(),
  };
  return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

async function seedAdminDemoTenants(adminUid: string): Promise<void> {
  const uid = sanitizeId(adminUid);
  const batch = writeBatch(db);

  for (const tenant of INITIAL_TENANTS) {
    const tid = sanitizeId(tenant.profile.id);
    const tenantRef = doc(db, "tenants", tid);
    batch.set(tenantRef, buildTenantPayload(tenant.profile, uid, true));

    for (const cmp of tenant.campaigns.slice(0, 10)) {
      const cid = sanitizeId(cmp.id);
      const cmpRef = doc(db, "tenants", tid, "campaigns", cid);
      batch.set(cmpRef, buildCampaignPayload(tid, uid, cmp, true));
    }

    if (tenant.geoResult) {
      const geoRef = doc(db, "tenants", tid, "geoConfigs", "current");
      batch.set(geoRef, {
        id: "current",
        tenantId: tid,
        ownerUid: uid,
        llmsTxt: tenant.geoResult.llmsTxt.slice(0, 30000),
        webMcpSnippet: tenant.geoResult.webMcpSnippet.slice(0, 30000),
        webMcpManifestJson: tenant.geoResult.webMcpManifestJson.slice(0, 30000),
        agentToolName: (tenant.geoResult.agentToolName || "").slice(0, 120),
        readinessTips: (tenant.geoResult.readinessTips || []).slice(0, 10),
        ...(tenant.geoResult.recommendationReasoning
          ? { recommendationReasoning: tenant.geoResult.recommendationReasoning }
          : {}),
        generatedAt: tenant.geoResult.generatedAt.slice(0, 64),
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "tenants (seed)");
  }
}

function parseLeadBrandInput(rawInput: string): {
  brandName?: string;
  brandDomain?: string;
} {
  const cleaned = rawInput
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/.*$/, "");
  if (!cleaned) return {};
  if (cleaned.includes(".")) {
    const base = cleaned.split(".")[0].replace(/[-_]+/g, " ").trim();
    const titled = base
      ? base.replace(/\b\w/g, (ch) => ch.toUpperCase())
      : "Minha Marca";
    return {
      brandName: titled.slice(0, 120),
      brandDomain: cleaned.toLowerCase().slice(0, 120),
    };
  }
  const slug = cleaned
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 24);
  return {
    brandName: cleaned.slice(0, 120),
    brandDomain: `${slug || "minhaempresa"}.com.br`,
  };
}

async function createStarterWorkspaceForUser(user: User): Promise<void> {
  const uid = sanitizeId(user.uid);
  const tenantId = sanitizeId(`tenant_${uid}`);

  let draftBrandInput = "";
  try {
    const rawDraft = window.localStorage.getItem("aurageo_lead_draft");
    if (rawDraft) {
      const parsed = JSON.parse(rawDraft) as { brandInput?: string };
      if (typeof parsed?.brandInput === "string") {
        draftBrandInput = parsed.brandInput;
      }
    }
  } catch {
    // Ignore storage read error
  }

  const parsedBrand = parseLeadBrandInput(draftBrandInput);
  const displayBrand =
    parsedBrand.brandName ||
    (user.displayName
      ? `${user.displayName.split(" ")[0]} Workspace`
      : "Minha Marca");
  const slug = displayBrand
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 12);

  const profile: WorkspaceProfile = {
    id: tenantId,
    ownerUid: uid,
    brandName: displayBrand.slice(0, 120),
    brandDomain: parsedBrand.brandDomain || `${slug || "minhaempresa"}.com.br`,
    sector: "SaaS B2B",
    competitors: ["Concorrente A", "Concorrente B"],
    plan: "Starter",
    accountStatus: "Onboarding",
    mcpApiKey: `ag_live_${slug || "user"}_${uid.slice(0, 8)}`,
    monthlyAuditLimit: 40,
    auditsUsed: 0,
  };

  try {
    await setDoc(
      doc(db, "tenants", tenantId),
      buildTenantPayload(profile, uid, true)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tenants/${tenantId}`);
  }
}

async function loadTenantSubcollections(
  tenantProfile: WorkspaceProfile,
  currentUid: string,
  isAdmin: boolean
): Promise<ClientTenant> {
  const tid = sanitizeId(tenantProfile.id);

  // Campaigns
  let campaigns: Campaign[] = [];
  const cmpPath = `tenants/${tid}/campaigns`;
  try {
    const cmpQ = isAdmin
      ? query(collection(db, cmpPath), limit(50))
      : query(
          collection(db, cmpPath),
          where("ownerUid", "==", currentUid),
          limit(50)
        );
    const cmpSnap = await getDocs(cmpQ);
    campaigns = cmpSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ""),
        targetUrl: String(data.targetUrl || ""),
        targetAudience: String(data.targetAudience || ""),
        purchaseIntents: Array.isArray(data.purchaseIntents)
          ? data.purchaseIntents
          : [],
        contextHints: Array.isArray(data.contextHints) ? data.contextHints : [],
        guardrail: String(data.guardrail || ""),
        keyDifferentials: String(data.keyDifferentials || ""),
        maxCpc: Number(data.maxCpc) || 0,
        dailyBudget: Number(data.dailyBudget) || 0,
        status: data.status === "Pausada" ? "Pausada" : "Ativa",
        utmLink: String(data.utmLink || ""),
        aiCoupon: String(data.aiCoupon || ""),
        llmImpressions: Number(data.llmImpressions) || 0,
        mcpClicks: Number(data.mcpClicks) || 0,
        conversionRate: Number(data.conversionRate) || 0,
        attributedRevenue: Number(data.attributedRevenue) || 0,
        spend: Number(data.spend) || 0,
        roas: Number(data.roas) || 0,
        channels: Array.isArray(data.channels) ? data.channels : ["Gemini"],
        createdAt: toIsoString(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, cmpPath);
  }

  // GEO Config
  let geoResult: GeoGeneratorResult | null = null;
  const geoPath = `tenants/${tid}/geoConfigs/current`;
  try {
    const geoSnap = await getDoc(doc(db, "tenants", tid, "geoConfigs", "current"));
    if (geoSnap.exists()) {
      const g = geoSnap.data();
      geoResult = {
        llmsTxt: String(g.llmsTxt || ""),
        webMcpSnippet: String(g.webMcpSnippet || ""),
        webMcpManifestJson: String(g.webMcpManifestJson || ""),
        agentToolName: g.agentToolName ? String(g.agentToolName) : undefined,
        readinessTips: Array.isArray(g.readinessTips) ? g.readinessTips : [],
        recommendationReasoning: g.recommendationReasoning ?? undefined,
        generatedAt: String(g.generatedAt || new Date().toISOString()),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, geoPath);
  }

  // Audit History
  let auditHistory: AuditRunResult[] = [];
  const auditPath = `tenants/${tid}/audits`;
  try {
    const auditQ = isAdmin
      ? query(collection(db, auditPath), limit(15))
      : query(
          collection(db, auditPath),
          where("ownerUid", "==", currentUid),
          limit(15)
        );
    const auditSnap = await getDocs(auditQ);
    auditHistory = auditSnap.docs
      .map((d) => {
        const a = d.data();
        return {
          id: d.id,
          prompt: String(a.prompt || ""),
          brandName: String(a.brandName || ""),
          brandDomain: String(a.brandDomain || ""),
          competitors: Array.isArray(a.competitors) ? a.competitors : [],
          overallSummary: String(a.overallSummary || ""),
          models: Array.isArray(a.models) ? a.models : [],
          createdAt: toIsoString(a.createdAt),
        };
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, auditPath);
  }

  return {
    profile: tenantProfile,
    campaigns,
    geoResult,
    auditHistory,
  };
}

export async function loadAuthorizedTenants(
  user: User,
  isAdmin: boolean
): Promise<ClientTenant[]> {
  const uid = sanitizeId(user.uid);
  const tenantsPath = "tenants";

  let docs;
  try {
    const q = isAdmin
      ? query(collection(db, tenantsPath), limit(50))
      : query(
          collection(db, tenantsPath),
          where("ownerUid", "==", uid),
          limit(25)
        );
    const snap = await getDocs(q);
    docs = snap.docs;

    if (docs.length === 0) {
      if (isAdmin) {
        await seedAdminDemoTenants(uid);
      } else {
        await createStarterWorkspaceForUser(user);
      }
      const retrySnap = await getDocs(q);
      docs = retrySnap.docs;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, tenantsPath);
  }

  const profiles: WorkspaceProfile[] = docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      ownerUid: String(data.ownerUid || uid),
      brandName: String(data.brandName || "Workspace"),
      brandDomain: String(data.brandDomain || "empresa.com.br"),
      sector: String(data.sector || "SaaS B2B"),
      competitors: Array.isArray(data.competitors) ? data.competitors : [],
      plan: (data.plan as ClientPlan) || "Starter",
      accountStatus: data.accountStatus || "Ativa",
      mcpApiKey: String(data.mcpApiKey || ""),
      monthlyAuditLimit: Number(data.monthlyAuditLimit) || 40,
      auditsUsed: Number(data.auditsUsed) || 0,
    };
  });

  return Promise.all(
    profiles.map((p) => loadTenantSubcollections(p, uid, isAdmin))
  );
}

export async function createTenantInFirestore(
  profile: WorkspaceProfile,
  ownerUid: string
): Promise<void> {
  const tid = sanitizeId(profile.id);
  const path = `tenants/${tid}`;
  try {
    await setDoc(doc(db, "tenants", tid), buildTenantPayload(profile, ownerUid, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTenantInFirestore(
  tenantId: string,
  patch: Partial<WorkspaceProfile>
): Promise<void> {
  const tid = sanitizeId(tenantId);
  const path = `tenants/${tid}`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.brandName !== undefined) {
    cleanPatch.brandName = patch.brandName.trim().slice(0, 120);
  }
  if (patch.brandDomain !== undefined) {
    cleanPatch.brandDomain = patch.brandDomain.trim().slice(0, 160);
  }
  if (patch.sector !== undefined) {
    cleanPatch.sector = patch.sector.trim().slice(0, 120);
  }
  if (patch.competitors !== undefined) {
    cleanPatch.competitors = patch.competitors
      .slice(0, 20)
      .map((c) => c.slice(0, 80));
  }
  if (patch.plan !== undefined) {
    cleanPatch.plan = patch.plan;
  }
  if (patch.accountStatus !== undefined) {
    cleanPatch.accountStatus = patch.accountStatus;
  }
  if (patch.mcpApiKey !== undefined) {
    cleanPatch.mcpApiKey = patch.mcpApiKey.slice(0, 120);
  }
  if (patch.monthlyAuditLimit !== undefined) {
    cleanPatch.monthlyAuditLimit = Math.max(
      0,
      Math.min(10000, patch.monthlyAuditLimit)
    );
  }
  if (patch.auditsUsed !== undefined) {
    cleanPatch.auditsUsed = Math.max(0, Math.min(10000, patch.auditsUsed));
  }

  try {
    await updateDoc(doc(db, "tenants", tid), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCampaignInFirestore(
  tenantId: string,
  ownerUid: string,
  campaign: Campaign
): Promise<void> {
  const tid = sanitizeId(tenantId);
  const cid = sanitizeId(campaign.id);
  const path = `tenants/${tid}/campaigns/${cid}`;
  try {
    await setDoc(
      doc(db, "tenants", tid, "campaigns", cid),
      buildCampaignPayload(tid, ownerUid, campaign, true)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCampaignInFirestore(
  tenantId: string,
  campaignId: string,
  patch: Partial<Campaign>
): Promise<void> {
  const tid = sanitizeId(tenantId);
  const cid = sanitizeId(campaignId);
  const path = `tenants/${tid}/campaigns/${cid}`;
  const cleanPatch: Record<string, unknown> = {
    ...patch,
    updatedAt: serverTimestamp(),
  };
  delete cleanPatch.id;
  delete cleanPatch.createdAt;

  try {
    await updateDoc(doc(db, "tenants", tid, "campaigns", cid), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveGeoConfigInFirestore(
  tenantId: string,
  ownerUid: string,
  geoResult: GeoGeneratorResult
): Promise<void> {
  const tid = sanitizeId(tenantId);
  const path = `tenants/${tid}/geoConfigs/current`;
  const payload = {
    id: "current",
    tenantId: tid,
    ownerUid: sanitizeId(ownerUid),
    llmsTxt: geoResult.llmsTxt.slice(0, 30000),
    webMcpSnippet: geoResult.webMcpSnippet.slice(0, 30000),
    webMcpManifestJson: geoResult.webMcpManifestJson.slice(0, 30000),
    agentToolName: (geoResult.agentToolName || "").slice(0, 120),
    readinessTips: (geoResult.readinessTips || []).slice(0, 10),
    ...(geoResult.recommendationReasoning
      ? { recommendationReasoning: geoResult.recommendationReasoning }
      : {}),
    generatedAt: geoResult.generatedAt.slice(0, 64),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "tenants", tid, "geoConfigs", "current"), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAuditRunInFirestore(
  tenantId: string,
  ownerUid: string,
  auditRun: AuditRunResult,
  nextAuditsUsed: number
): Promise<void> {
  const tid = sanitizeId(tenantId);
  const aid = sanitizeId(auditRun.id);
  const path = `tenants/${tid}/audits/${aid}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, "tenants", tid, "audits", aid), {
      id: aid,
      tenantId: tid,
      ownerUid: sanitizeId(ownerUid),
      prompt: auditRun.prompt.slice(0, 500),
      brandName: auditRun.brandName.slice(0, 120),
      brandDomain: (auditRun.brandDomain || "").slice(0, 160),
      competitors: (auditRun.competitors || []).slice(0, 20),
      overallSummary: auditRun.overallSummary.slice(0, 2000),
      models: (auditRun.models || []).slice(0, 5),
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, "tenants", tid), {
      auditsUsed: Math.max(0, Math.min(10000, nextAuditsUsed)),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
