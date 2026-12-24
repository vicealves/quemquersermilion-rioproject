import type { Recipe } from './recipes.ts';

export interface Fact {
  /** Identificador da Wikidata, por exemplo Q142. */
  id: string;
  item: string;
  value: string;
  popularity: number;
}

interface Row { i: { value: string }; iLabel: { value: string; 'xml:lang'?: string }; vLabel: { value: string; 'xml:lang'?: string }; n: { value: string } }

const ENDPOINT = 'https://query.wikidata.org/sparql';

/** Só itens com um único valor: assim não há duas respostas certas. */
function query({ where, year }: Recipe): string {
  const value = year ? 'STR(YEAR(?v))' : '?v';
  return `SELECT ?i ?iLabel ${year ? '(?one AS ?vLabel)' : '?one ?vLabel'} ?n WHERE {
    { SELECT ?i ?n (SAMPLE(${value}) AS ?one) WHERE { ${where} } GROUP BY ?i ?n HAVING(COUNT(DISTINCT ${value}) = 1) ORDER BY DESC(?n) LIMIT 250 }
    ${year ? '' : 'BIND(?one AS ?v)'}
    SERVICE wikibase:label { bd:serviceParam wikibase:language "pt". ?i rdfs:label ?iLabel. ${year ? '' : '?v rdfs:label ?vLabel.'} }
  } ORDER BY DESC(?n)`;
}

export async function fetchFacts(recipe: Recipe): Promise<Fact[]> {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'quiz-question-generator/0.1' },
    body: new URLSearchParams({ query: query(recipe) }),
    signal: AbortSignal.timeout(65_000),
  });
  if (!response.ok) throw new Error(`Wikidata respondeu ${response.status} (${recipe.id})`);
  const { results } = (await response.json()) as { results: { bindings: Row[] } };
  return results.bindings
    .map((r) => ({ id: r.i.value.split('/').pop()!, item: r.iLabel?.value ?? '', value: (r.vLabel?.value ?? '').replace(/^Distrito d[eao] /i, ''), popularity: Number(r.n.value) }))
    // Sem nome em português, o nome vem como Q123: não serve.
    .filter((f) => f.item && f.value && !/^Q\d+$/.test(f.item) && !/^Q\d+$/.test(f.value));
}
