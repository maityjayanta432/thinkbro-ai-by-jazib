// Wikipedia supplies cited source previews even when no language model is ready.
const API = 'https://en.wikipedia.org/w/api.php';
const articleUrl = title => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_'))}`;
const cleanText = value => String(value || '').replace(/<[^>]*>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const searchTerms = query => String(query || '').replace(/^(?:what is|what are|who is|who was|tell me about|explain|define|how does|how do)\s+(?:an?\s+|the\s+)?/i, '').replace(/[?!.]+$/g, '').trim() || query;

export async function searchWikipedia(query, { signal } = {}) {
  const terms = searchTerms(query);
  const search = new URLSearchParams({ action: 'query', list: 'search', srsearch: terms, srlimit: '3', format: 'json', origin: '*' });
  const response = await fetch(`${API}?${search}`, { signal });
  if (!response.ok) throw new Error(`Wikipedia search failed (${response.status}).`);
  const data = await response.json();
  const hits = (data.query?.search || []).slice(0, 3).filter(hit => typeof hit.title === 'string');
  if (!hits.length) return { query: terms, articles: [], context: 'No Wikipedia results found.', fallback: 'I could not find a matching Wikipedia article. Try a more specific search.' };
  let extracts = {};
  try {
    const params = new URLSearchParams({ action: 'query', prop: 'extracts', exintro: '1', explaintext: '1', exsentences: '2', titles: hits.map(hit => hit.title).join('|'), format: 'json', origin: '*' });
    const details = await fetch(`${API}?${params}`, { signal });
    if (details.ok) {
      const pages = (await details.json()).query?.pages || {};
      extracts = Object.fromEntries(Object.values(pages).map(page => [page.title, cleanText(page.extract)]));
    }
  } catch { /* The search snippets still provide a useful source preview. */ }
  const articles = hits.map(hit => {
    const full = extracts[hit.title] || cleanText(hit.snippet);
    return { title: hit.title, url: articleUrl(hit.title), text: full.length > 340 ? `${full.slice(0, 340).replace(/\s+\S*$/, '')}…` : full };
  });
  return {
    query: terms,
    articles,
    context: articles.map(item => `${item.title}: ${item.text}\n${item.url}`).join('\n\n'),
    fallback: `I found these Wikipedia sources. These are article previews, not a generated explanation:\n\n${articles.map(item => `- ${item.title}: ${item.text} ${item.url}`).join('\n\n')}`
  };
}

export function shortWikipediaAnswer(result) {
  const first = result?.articles?.[0];
  if (!first?.text || first.title.toLowerCase() !== String(result.query || '').toLowerCase()) return null;
  return `From Wikipedia: ${first.text}\n\nSource: ${first.url}\n\nFor a fuller generated answer, use Cloud AI or download local Qwen.`;
}
