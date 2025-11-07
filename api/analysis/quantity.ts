import { NextApiRequest, NextApiResponse } from 'next';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { AnalysisEngine } from '@tradewiz/analysis-engine';
import { ComtradeClient } from '@tradewiz/comtrade-client';
import { z } from 'zod';

const quantityAnalysisSchema = z.object({
  tradeData: z.array(z.object({
    reporterCode: z.string(),
    partnerCode: z.string(),
    commodityCode: z.string(),
    year: z.number(),
    period: z.number(),
    tradeFlow: z.enum(['import', 'export']),
    quantity: z.number(),
    value: z.number(),
    weightKg: z.number().optional(),
    supplementaryQuantity: z.number().optional(),
    supplementaryUnit: z.string().optional(),
  })),
  analysisOptions: z.object({
    confidenceLevel: z.number().min(0).max(1).default(0.95),
    outlierThreshold: z.number().positive().default(2),
    useSupplementaryQuantity: z.boolean().default(false),
    considerSeasonality: z.boolean().default(true),
  }).optional(),
});

export async function quantityAnalysis(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Parse and validate request body
    const validatedData = quantityAnalysisSchema.parse(req.body);

    // Initialize clients
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    // Check authentication
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const comtradeClient = new ComtradeClient({
      primaryKey: process.env.COMTRADE_PRIMARY_KEY!,
      secondaryKey: process.env.COMTRADE_SECONDARY_KEY!,
    });

    const analysisEngine = new AnalysisEngine({
      comtradeClient,
      cacheProvider: {
        type: 'redis',
        connection: process.env.UPSTASH_REDIS_URL!,
      },
    });

    // Run quantity analysis
    const results = await analysisEngine.analyzeQuantities({
      tradeData: validatedData.tradeData,
      options: validatedData.analysisOptions,
    });

    // Store analysis results
    const { error: dbError } = await supabase
      .from('analysis_results')
      .insert({
        user_id: session.user.id,
        type: 'quantity',
        data: results,
        metadata: {
          options: validatedData.analysisOptions,
          timestamp: new Date().toISOString(),
        },
      });

    if (dbError) {
      console.error('Error storing analysis results:', dbError);
      // Continue anyway as this shouldn't block returning results
    }

    return res.status(200).json(results);
  } catch (error: any) {
    console.error('Quantity analysis error:', error);
    return res.status(400).json({ error: error.message });
  }
}