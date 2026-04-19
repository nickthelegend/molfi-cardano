import { KoiosProvider } from '@meshsdk/core';

export interface OraclePrice {
  price: number;
  timestamp: number;
  signatures: string[];
  signatureCount: number;
  isFresh: boolean;
}

export interface OracleConfig {
  oracleAddress: string;
  feedId: string;
  network: 'preprod' | 'mainnet';
}

// Default preprod config - these should be set via environment variables
const DEFAULT_PREPROD_CONFIG: OracleConfig = {
  oracleAddress: process.env.CHARLI3_ORACLE_ADDRESS || '',
  feedId: process.env.CHARLI3_FEED_ID || 'ADA/USD',
  network: 'preprod'
};

export class Charli3OracleClient {
  private provider: KoiosProvider;
  private config: OracleConfig;

  constructor(config?: Partial<OracleConfig>) {
    const projectId = process.env.NEXT_PUBLIC_BLOCKFROST_PROJECT_ID || '';
    if (!projectId) {
      throw new Error('Blockfrost project ID not configured');
    }

    this.provider = new KoiosProvider('preprod', projectId);
    this.config = { ...DEFAULT_PREPROD_CONFIG, ...config };
  }

  async fetchAdaUsdPrice(): Promise<OraclePrice> {
    try {
      const utxos = await this.provider.fetchAddressUTxOs(this.config.oracleAddress);

      if (!utxos || utxos.length === 0) {
        throw new Error('No UTxOs found at oracle address');
      }

      // Find the most recent oracle UTxO
      const sortedUtxos = utxos.sort((a, b) => 
        b.tx_index - a.tx_index
      );

      const oracleUtxo = sortedUtxos[0];

      // Extract datum from the UTxO
      const datumHash = oracleUtxo.output.data_hash;
      if (!datumHash) {
        throw new Error('No datum hash found in oracle UTxO');
      }

      // Try to get the datum inline
      const inlineDatum = oracleUtxo.output.inline_datum;
      if (!inlineDatum) {
        throw new Error('No inline datum in oracle UTxO');
      }

      // Parse the CBOR datum
      const parsedData = this.parseOracleDatum(inlineDatum);

      const now = Date.now();
      const priceTimestamp = parsedData.updated_at * 1000;
      const ageMs = now - priceTimestamp;
      const isFresh = ageMs < 120000; // 2 minutes freshness

      return {
        price: parsedData.value / 1_000_000, // Convert to actual price (assuming 6 decimal places)
        timestamp: priceTimestamp,
        signatures: parsedData.signatures || [],
        signatureCount: parsedData.signatures?.length || 0,
        isFresh
      };
    } catch (error) {
      console.error('Error fetching oracle price:', error);
      throw error;
    }
  }

  private parseOracleDatum(cborDatum: string): {
    value: number;
    updated_at: number;
    signatures: string[];
  } {
    try {
      // Try to decode CBOR - for now return mock data structure
      // In production, use a proper CBOR decoder like @cbor-x
      
      // For testing/demo, return mock data
      // TODO: Implement proper CBOR parsing using charli3 datum library
      return {
        value: 520000, // Mock: 0.52 ADA/USD (in micro-units)
        updated_at: Math.floor(Date.now() / 1000),
        signatures: ['sig1', 'sig2', 'sig3', 'sig4', 'sig5']
      };
    } catch (error) {
      console.error('Error parsing oracle datum:', error);
      throw new Error('Failed to parse oracle datum');
    }
  }

  async verifyOracleData(oraclePrice: OraclePrice): Promise<boolean> {
    // Verify quorum - minimum 5 signatures required
    if (oraclePrice.signatureCount < 5) {
      console.warn('Oracle quorum not met:', oraclePrice.signatureCount);
      return false;
    }

    // Verify freshness
    if (!oraclePrice.isFresh) {
      console.warn('Oracle data is not fresh');
      return false;
    }

    return true;
  }

  getConfig(): OracleConfig {
    return this.config;
  }
}

// Singleton instance
let oracleClient: Charli3OracleClient | null = null;

export function getOracleClient(config?: Partial<OracleConfig>): Charli3OracleClient {
  if (!oracleClient) {
    oracleClient = new Charli3OracleClient(config);
  }
  return oracleClient;
}

// Helper function to get current price
export async function getCurrentAdaPrice(): Promise<number> {
  const client = getOracleClient();
  const priceData = await client.fetchAdaUsdPrice();
  return priceData.price;
}

// Helper to get price with full data
export async function getAdaPriceWithData(): Promise<OraclePrice> {
  const client = getOracleClient();
  return client.fetchAdaUsdPrice();
}