import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";

// The shape we expect back from Gemini. The AI SDK checks the reply against
// it, so the page always gets a quote and an author (never free-form text).
const QuoteSchema = z.object({
  quote: z.string().min(1).describe("The quote itself, without quote marks"),
  author: z
    .string()
    .min(1)
    .describe('Who said or wrote it, or "Unknown" if not sure'),
});

/**
 * POST /api/quote
 *
 * Asks Gemini for one well-known travel quote: a friendly way to check the
 * connection from the landing page. POST, so it only runs when someone
 * clicks the button (never on prefetch or at build time).
 */
export async function POST() {
  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  try {
    const { output } = await generateText({
      model: google(GEMINI_MODEL),
      output: Output.object({ schema: QuoteSchema }),
      system:
        'You share inspiring quotes about travel, journeys and exploring the world. Pick a real, well-known quote and attribute it correctly. If you are not sure who said it, use "Unknown" as the author. Pick a different quote each time.',
      prompt: "Share one travel quote.",
      maxOutputTokens: 200,
    });
    return Response.json({ ...output, model: GEMINI_MODEL });
  } catch (error) {
    return Response.json(
      { error: describeGeminiError(error) },
      { status: 502 },
    );
  }
}
