'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import classNames from 'classnames';

type TrendingTopic = {
  title: string;
  snippet: string;
};

type UploadResult = {
  platform: 'youtube' | 'facebook' | 'tiktok';
  success: boolean;
  url?: string;
  error?: string;
};

type PipelineResponse = {
  script: string;
  visualBrief: string;
  audio: {
    mimeType: string;
    base64: string;
  } | null;
  video: {
    mimeType: string;
    base64: string;
    fileName: string;
  } | null;
  uploads: UploadResult[];
};

type PlatformSelection = {
  youtube: boolean;
  facebook: boolean;
  tiktok: boolean;
};

const defaultPlatforms: PlatformSelection = {
  youtube: true,
  facebook: false,
  tiktok: false
};

const defaultPrompt = `You are a sharp social video copywriter.
Craft a 90-second script on the selected trend.
- Use an attention-grabbing hook in the first 8 seconds.
- Keep sentences punchy and natural for voice narration.
- Suggest b-roll ideas per paragraph.
- End with a clear CTA for more engagement.`;

export default function HomePage() {
  const [topics, setTopics] = useState<TrendingTopic[]>([]);
  const [topicLoading, setTopicLoading] = useState(false);
  const [trendError, setTrendError] = useState<string | null>(null);

  const [customTopic, setCustomTopic] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<TrendingTopic | null>(null);
  const [prompt, setPrompt] = useState(defaultPrompt);
  const [tone, setTone] = useState('Energetic');
  const [voice, setVoice] = useState('alloy');
  const [hashtags, setHashtags] = useState('#trend #viral');
  const [platforms, setPlatforms] = useState<PlatformSelection>(defaultPlatforms);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<PipelineResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTrendingTopics();
  }, []);

  const fetchTrendingTopics = async () => {
    try {
      setTopicLoading(true);
      setTrendError(null);
      const res = await fetch('/api/trending');
      if (!res.ok) {
        throw new Error(`Failed to load trends (${res.status})`);
      }
      const data = await res.json();
      setTopics(data.items as TrendingTopic[]);
    } catch (err) {
      console.error(err);
      setTrendError('Unable to fetch live trends. You can still enter a custom topic.');
    } finally {
      setTopicLoading(false);
    }
  };

  const activeTopic = useMemo(() => {
    if (selectedTopic) return selectedTopic;
    if (customTopic.trim()) {
      return {
        title: customTopic.trim(),
        snippet: 'Custom topic'
      };
    }
    return topics[0] ?? null;
  }, [selectedTopic, customTopic, topics]);

  const togglePlatform = (key: keyof PlatformSelection) => {
    setPlatforms((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const runPipeline = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsRunning(true);
    setError(null);
    setResult(null);

    try {
      if (!activeTopic) {
        throw new Error('Please pick or enter a topic.');
      }

      const payload = {
        topic: activeTopic,
        generationPrompt: prompt,
        tone,
        voice,
        hashtags,
        platforms
      };

      const res = await fetch('/api/pipeline', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Pipeline failed');
      }

      const data = (await res.json()) as PipelineResponse;
      setResult(data);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Pipeline error');
    } finally {
      setIsRunning(false);
    }
  };

  const downloadBlob = (mimeType: string, base64: string, fileName: string) => {
    const link = document.createElement('a');
    link.href = `data:${mimeType};base64,${base64}`;
    link.download = fileName;
    link.click();
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-8 px-6 py-10">
      <header className="rounded-3xl border border-white/10 bg-slate-900/60 p-8 shadow-2xl backdrop-blur">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-white">Agentic Creator Studio</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Generate a social video from trending conversations, synthesize narration and visuals, then deploy it to YouTube, Facebook, and TikTok automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchTrendingTopics}
            className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/80 disabled:cursor-progress disabled:opacity-60"
            disabled={topicLoading}
          >
            {topicLoading ? 'Refreshing trends...' : 'Refresh trends'}
          </button>
        </div>
        {trendError && <p className="mt-4 text-xs text-amber-300">{trendError}</p>}
      </header>

      <form
        className="grid gap-8 md:grid-cols-[1.2fr_1fr]"
        onSubmit={runPipeline}
      >
        <section className="space-y-6 rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-xl">
          <h2 className="text-lg font-semibold text-white">1. Trending Inputs</h2>

          <div className="space-y-3">
            <label className="text-xs uppercase tracking-wide text-slate-400">
              Pick a trend
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              {topics.map((topic) => {
                const active = activeTopic?.title === topic.title;
                return (
                  <button
                    key={topic.title}
                    type="button"
                    onClick={() => setSelectedTopic(topic)}
                    className={classNames(
                      'rounded-2xl border px-4 py-3 text-left transition',
                      active ? 'border-primary bg-primary/10 text-white' : 'border-white/10 bg-slate-950/40 text-slate-300 hover:border-white/20'
                    )}
                  >
                    <p className="text-sm font-medium">{topic.title}</p>
                    <p className="mt-1 text-xs text-slate-400 line-clamp-3">{topic.snippet}</p>
                  </button>
                );
              })}
            </div>
            {!topics.length && !topicLoading && (
              <p className="rounded-xl border border-dashed border-white/10 bg-slate-950/40 p-6 text-center text-sm text-slate-300">
                No live trends yet. Enter your own below.
              </p>
            )}
          </div>

          <div className="space-y-3">
            <label className="text-xs uppercase tracking-wide text-slate-400">
              Or craft a custom angle
            </label>
            <input
              type="text"
              value={customTopic}
              onChange={(event) => {
                setCustomTopic(event.target.value);
                setSelectedTopic(null);
              }}
              placeholder="Example: AI agents reshaping e-commerce marketing"
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs uppercase tracking-wide text-slate-400">Prompt refinement</label>
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows={6}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="text-xs uppercase tracking-wide text-slate-400">Narration tone</span>
              <select
                value={tone}
                onChange={(event) => setTone(event.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="Energetic">Energetic</option>
                <option value="Inspiring">Inspiring</option>
                <option value="Educational">Educational</option>
                <option value="Dramatic">Dramatic</option>
              </select>
            </label>
            <label className="space-y-2">
              <span className="text-xs uppercase tracking-wide text-slate-400">Voice model</span>
              <select
                value={voice}
                onChange={(event) => setVoice(event.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="alloy">Alloy</option>
                <option value="echo">Echo</option>
                <option value="fable">Fable</option>
                <option value="onyx">Onyx</option>
                <option value="nova">Nova</option>
                <option value="shimmer">Shimmer</option>
              </select>
            </label>
          </div>

          <div className="space-y-3">
            <label className="text-xs uppercase tracking-wide text-slate-400">Hashtags</label>
            <input
              type="text"
              value={hashtags}
              onChange={(event) => setHashtags(event.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </section>

        <section className="space-y-6 rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-xl">
          <h2 className="text-lg font-semibold text-white">2. Distribution</h2>

          <div className="space-y-4">
            <p className="text-sm text-slate-300">
              Choose publishing targets. Ensure platform credentials are configured in environment variables before deploying.
            </p>

            <div className="space-y-3">
              {(
                [
                  { key: 'youtube', label: 'YouTube Channel' },
                  { key: 'facebook', label: 'Facebook Page' },
                  { key: 'tiktok', label: 'TikTok Account' }
                ] as const
              ).map(({ key, label }) => (
                <label
                  key={key}
                  className={classNames(
                    'flex items-center justify-between rounded-2xl border px-4 py-3 text-sm transition',
                    platforms[key]
                      ? 'border-primary bg-primary/10 text-white'
                      : 'border-white/10 bg-slate-950/40 text-slate-300 hover:border-white/20'
                  )}
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={platforms[key]}
                    onChange={() => togglePlatform(key)}
                    className="h-5 w-5 rounded border border-white/30 bg-slate-950/80 text-primary focus:ring-primary"
                  />
                </label>
              ))}
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/80 disabled:cursor-progress disabled:opacity-60"
              disabled={isRunning}
            >
              {isRunning ? 'Building and publishing…' : 'Generate & Publish'}
            </button>
            {error && <p className="text-xs text-rose-300">{error}</p>}

            {result && (
              <div className="space-y-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-5 text-sm text-slate-200">
                <div>
                  <h3 className="text-base font-semibold text-white">Artifacts</h3>
                  <div className="mt-3 grid gap-3">
                    <button
                      type="button"
                      className="rounded-xl border border-white/10 bg-slate-950/40 px-4 py-2 text-left text-xs text-slate-200 hover:border-primary"
                      onClick={() => navigator.clipboard.writeText(result.script)}
                    >
                      Copy script to clipboard
                    </button>
                    <button
                      type="button"
                      className="rounded-xl border border-white/10 bg-slate-950/40 px-4 py-2 text-left text-xs text-slate-200 hover:border-primary"
                      onClick={() => downloadBlob('text/plain', btoa(unescape(encodeURIComponent(result.script))), 'script.txt')}
                    >
                      Download script (.txt)
                    </button>
                    {result.audio && (
                      <button
                        type="button"
                        className="rounded-xl border border-white/10 bg-slate-950/40 px-4 py-2 text-left text-xs text-slate-200 hover:border-primary"
                        onClick={() => downloadBlob(result.audio!.mimeType, result.audio!.base64, 'voiceover.mp3')}
                      >
                        Download narration (.mp3)
                      </button>
                    )}
                    {result.video && (
                      <button
                        type="button"
                        className="rounded-xl border border-white/10 bg-slate-950/40 px-4 py-2 text-left text-xs text-slate-200 hover:border-primary"
                        onClick={() => downloadBlob(result.video!.mimeType, result.video!.base64, result.video!.fileName)}
                      >
                        Download rendered video (.mp4)
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-white">Upload status</h3>
                  <ul className="mt-2 space-y-2">
                    {result.uploads.map((upload) => (
                      <li
                        key={upload.platform}
                        className={classNames(
                          'flex items-center justify-between rounded-xl border px-3 py-2 text-xs',
                          upload.success ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200' : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                        )}
                      >
                        <span className="capitalize">{upload.platform}</span>
                        <span>
                          {upload.success
                            ? upload.url
                              ? (
                                <a href={upload.url} target="_blank" rel="noreferrer" className="underline">
                                  View post
                                </a>
                                )
                              : 'Uploaded'
                            : upload.error ?? 'Failed'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </section>
      </form>
    </main>
  );
}
