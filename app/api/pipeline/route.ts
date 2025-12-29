import { NextResponse } from 'next/server';
import { runVideoAutomationPipeline } from '@/lib/workflows/pipeline';
import type { VoiceId } from '@/lib/services/audioSynthesizer';

type Body = {
  topic?: { title?: string; snippet?: string };
  tone?: string;
  generationPrompt?: string;
  voice?: string;
  hashtags?: string;
  platforms?: {
    youtube?: boolean;
    facebook?: boolean;
    tiktok?: boolean;
  };
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;

    if (!body.topic?.title) {
      return NextResponse.json({ error: 'Missing topic title' }, { status: 400 });
    }

    const allowedVoices: VoiceId[] = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];
    const requestedVoice = body.voice ?? 'alloy';
    const voice = allowedVoices.includes(requestedVoice as VoiceId) ? (requestedVoice as VoiceId) : 'alloy';

    const result = await runVideoAutomationPipeline({
      topic: {
        title: body.topic.title,
        snippet: body.topic.snippet ?? ''
      },
      tone: body.tone ?? 'Energetic',
      generationPrompt: body.generationPrompt ?? 'Create a viral short-form script.',
      voice,
      hashtags: body.hashtags ?? '',
      platforms: {
        youtube: Boolean(body.platforms?.youtube),
        facebook: Boolean(body.platforms?.facebook),
        tiktok: Boolean(body.platforms?.tiktok)
      }
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Pipeline failure', error);
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ error: 'Unexpected pipeline error' }, { status: 500 });
  }
}
