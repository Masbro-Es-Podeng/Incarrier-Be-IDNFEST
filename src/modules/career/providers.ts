export type OccupationProviderStatus = {
  name: string;
  configured: boolean;
  status: "configured" | "not_configured";
  reason: string;
  license_note: string;
};

export interface OccupationProvider {
  readonly name: string;
  getStatus(): OccupationProviderStatus;
  search(query: string): Promise<{ provider: string; items: unknown[]; status: string }>;
}

function envValue(key: string): string | undefined {
  const value = process.env[key];
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

export class EscoProvider implements OccupationProvider {
  readonly name = "esco";

  getStatus(): OccupationProviderStatus {
    const configured = Boolean(envValue("ESCO_API_URL") && envValue("ESCO_API_KEY"));
    return {
      name: this.name,
      configured,
      status: configured ? "configured" : "not_configured",
      reason: configured
        ? "ESCO credentials detected; live ingestion is not enabled in this build."
        : "ESCO_API_URL/ESCO_API_KEY are not configured. No ESCO data is fabricated or bundled.",
      license_note: "ESCO taxonomy licensing must be reviewed before importing official data."
    };
  }

  async search(): Promise<{ provider: string; items: unknown[]; status: string }> {
    return { provider: this.name, items: [], status: "not_configured" };
  }
}

export class OnetProvider implements OccupationProvider {
  readonly name = "onet";

  getStatus(): OccupationProviderStatus {
    const configured = Boolean(envValue("ONET_API_URL") && envValue("ONET_API_KEY"));
    return {
      name: this.name,
      configured,
      status: configured ? "configured" : "not_configured",
      reason: configured
        ? "O*NET credentials detected; live ingestion is not enabled in this build."
        : "ONET_API_URL/ONET_API_KEY are not configured. No O*NET data is fabricated or bundled.",
      license_note: "O*NET data requires attribution and terms review before import."
    };
  }

  async search(): Promise<{ provider: string; items: unknown[]; status: string }> {
    return { provider: this.name, items: [], status: "not_configured" };
  }
}

export const occupationProviders: OccupationProvider[] = [new EscoProvider(), new OnetProvider()];

export function getOccupationProviderStatuses(): OccupationProviderStatus[] {
  return occupationProviders.map((provider) => provider.getStatus());
}
