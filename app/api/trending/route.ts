import { NextResponse } from 'next/server';

type TrendItem = {
  title: string;
  snippet: string;
};

const TRENDS_ENDPOINT =
  'https://trends.google.com/trends/api/dailytrends?hl=en-US&tz=-120&geo=US&ns=15';

export async function GET() {
  try {
    const res = await fetch(TRENDS_ENDPOINT, {
      next: { revalidate: 3600 },
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36'
      }
    });

    if (!res.ok) {
      throw new Error(`Trend service responded with ${res.status}`);
    }

    const raw = await res.text();
    const sanitized = raw.replace(/^\)\]\}',/, '');
    const payload = JSON.parse(sanitized);

    const items: TrendItem[] = (payload?.default?.trendingSearchesDays?.[0]?.trendingSearches ?? [])
      .slice(0, 8)
      .map((entry: any) => ({
        title: entry?.title?.query ?? 'Untitled trend',
        snippet:
          entry?.articles?.[0]?.snippet ??
          entry?.title?.exploreLink?.replace('/trends/explore?geo=US&q=', '') ??
          'Trending topic'
      }));

    return NextResponse.json({ items });
  } catch (error) {
    console.error('Trend fetch failed', error);
    return NextResponse.json({ items: [] }, { status: 200 });
  }
}
