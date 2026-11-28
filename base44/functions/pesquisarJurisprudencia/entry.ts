import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const FONTES = `FONTES OFICIAIS OBRIGATÓRIAS:
- STF: https://portal.stf.jus.br/jurisprudencia/
- STJ: https://www.stj.jus.br
- TST: https://jurisprudencia.tst.jus.br/
- TSE: https://www.tse.jus.br/jurisprudencia/decisoes/jurisprudencia
- TRFs e TRTs: sites oficiais dos Tribunais Regionais Federais e do Trabalho
- TJs: sites oficiais dos Tribunais de Justiça Estaduais
- CJF: https://jurisprudencia.cjf.jus.br/
- JusBrasil (agregador): https://www.jusbrasil.com.br/jurisprudencia/`;

const SCHEMA_JSON = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    total_found: { type: 'string' },
    main_themes: { type: 'array', items: { type: 'string' } },
    jurisprudences: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          tribunal: { type: 'string' },
          number: { type: 'string' },
          date: { type: 'string' },
          summary: { type: 'string' },
          keywords: { type: 'array', items: { type: 'string' } },
          url: { type: 'string' },
          relevance: { type: 'string' },
          reasoning: { type: 'string' }
        }
      }
    },
    legal_analysis: { type: 'string' },
    practical_tips: { type: 'array', items: { type: 'string' } },
    related_topics: { type: 'array', items: { type: 'string' } }
  }
};

const SCHEMA_SERVICO = {
  type: 'object',
  properties: {
    results: { type: 'array' },
    total: { type: 'number' }
  }
};

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const operacao = body.operacao || 'texto';
    const termo = String(body.termo || '').slice(0, 500);
    const tribunal = body.tribunal && body.tribunal !== 'all' && body.tribunal !== 'todos' ? body.tribunal : '';
    const area = body.area && body.area !== 'geral' ? body.area : '';
    const contexto = body.contexto ? `\n\nCONTEXTO: ${String(body.contexto).slice(0, 4000)}` : '';

    if (!termo.trim() && !body.detalhes) {
      return Response.json({ error: 'termo é obrigatório' }, { status: 400 });
    }

    let prompt = '';
    let schema;

    if (operacao === 'servico') {
      const limite = Number(body.limite) || 10;
      const tribunalFoco = tribunal || 'STF, STJ e TST';
      const areaFoco = area ? `na área de ${area}` : '';

      prompt = `Você é um pesquisador jurídico especializado em jurisprudência brasileira.

Pesquise jurisprudências reais sobre: "${termo}" ${areaFoco}, priorizando decisões do ${tribunalFoco}.

Use sua base de conhecimento e busca na web para encontrar até ${limite} acórdãos ou decisões relevantes.

Retorne APENAS um JSON válido (sem markdown, sem texto antes ou depois) com este formato exato:
{
  "results": [
    {
      "title": "Ementa resumida da decisão (máx 250 chars)",
      "court": "STF|STJ|TST|TRF1|TJSP etc",
      "case_number": "número do processo ou recurso",
      "decision_date": "YYYY-MM-DD ou null",
      "summary": "Resumo da ementa com os principais fundamentos jurídicos",
      "full_text": "Texto mais completo da ementa ou fundamentos",
      "tags": ["tag1", "tag2"],
      "source_url": "URL oficial do tribunal se souber, ou null",
      "relevance_score": 85
    }
  ],
  "total": 5
}

Inclua apenas decisões reais que você conhece ou encontrou. Não invente processos. Se não encontrar resultados reais, retorne {"results": [], "total": 0}.`;
      schema = SCHEMA_SERVICO;
    } else if (operacao === 'json') {
      const modo = body.modo || 'keyword';
      const tribunalInfo = tribunal ? `TRIBUNAL: ${tribunal}` : 'TODOS OS TRIBUNAIS';

      if (modo === 'tema') {
        prompt = `Você é um assistente jurídico especializado em pesquisa temática de jurisprudência.

TEMA PESQUISADO: "${termo}"
${tribunal ? `TRIBUNAL: ${tribunal}` : ''}

Pesquise jurisprudências organizadas por tema, identificando:
- Entendimentos majoritários
- Súmulas relacionadas
- Teses jurídicas consolidadas
- Divergências jurisprudenciais

Use as fontes: JusBrasil, STJ e STF.

Retorne JSON com a mesma estrutura padrão de pesquisa jurisprudencial, com foco na análise temática.`;
      } else if (modo === 'case') {
        prompt = `Você é um assistente jurídico especializado em encontrar precedentes.

DETALHES DO CASO DO USUÁRIO:
${String(body.detalhes || '').slice(0, 8000)}

BUSCA: "${termo}"
${tribunal ? `TRIBUNAL: ${tribunal}` : ''}

TAREFA: Encontrar casos SIMILARES que possam servir como precedentes ou referência.

Analise:
- Similaridades fáticas
- Teses jurídicas aplicáveis
- Resultados obtidos
- Estratégias vencedoras

Use fontes: JusBrasil, STJ e STF.

Retorne JSON estruturado com casos similares e análise comparativa.`;
      } else {
        prompt = `Você é um assistente jurídico especializado em pesquisa de jurisprudência brasileira.

TAREFA: Pesquisar jurisprudências relevantes sobre: "${termo}"

${tribunalInfo}

${FONTES}

IMPORTANTE: Priorize fontes OFICIAIS dos tribunais. Busque informações reais e atualizadas.`;
      }

      prompt += `

Retorne um JSON estruturado com:

{
  "summary": "Resumo executivo da pesquisa e principais achados (2-3 parágrafos)",
  "total_found": "Número estimado de jurisprudências encontradas",
  "main_themes": ["Tema 1", "Tema 2", "Tema 3"],
  "jurisprudences": [
    {
      "tribunal": "Nome do tribunal (ex: STF, STJ, TJSP)",
      "number": "Número do processo ou acórdão",
      "date": "Data da decisão",
      "summary": "Ementa resumida",
      "keywords": ["palavra1", "palavra2"],
      "url": "Link para consulta (se disponível)",
      "relevance": "high|medium|low",
      "reasoning": "Por que esta jurisprudência é relevante para a busca"
    }
  ],
  "legal_analysis": "Análise jurídica consolidada das decisões encontradas",
  "practical_tips": ["Dica prática 1", "Dica prática 2"],
  "related_topics": ["Tópico relacionado 1", "Tópico relacionado 2"]
}`;
      schema = SCHEMA_JSON;
    } else if (operacao === 'texto') {
      const modo = body.modo || 'jurisprudence';

      if (modo === 'law') {
        prompt = `Você é um especialista em legislação brasileira.

TAREFA: Pesquisar LEIS sobre o seguinte tema:
"${termo}"
${contexto}

INSTRUÇÕES:
1. Busque leis, códigos, decretos e normas brasileiras relacionadas ao tema
2. Consulte fontes oficiais como Planalto.gov.br e legislação federal/estadual
3. Para cada lei encontrada, forneça: nome completo, número e ano, artigos relevantes, resumo do conteúdo aplicável, link oficial e aplicabilidade ao tema
4. Ordene por relevância
5. Inclua análise sobre como aplicar essas leis ao tema

FORMATO: Use Markdown bem formatado com links oficiais.`;
      } else if (modo === 'doctrine') {
        prompt = `Você é um especialista em doutrina jurídica brasileira.

TAREFA: Pesquisar DOUTRINA sobre o seguinte tema:
"${termo}"
${contexto}

INSTRUÇÕES:
1. Busque artigos, livros, teses e textos de doutrinadores renomados
2. Inclua fontes acadêmicas e publicações jurídicas confiáveis
3. Para cada referência: autor(es), título, ano, resumo da tese, citação relevante e fonte/link
4. Priorize doutrinadores reconhecidos e fontes atualizadas
5. Forneça uma síntese das principais correntes doutrinárias sobre o tema

FORMATO: Use Markdown formatado com citações e referências completas.`;
      } else {
        prompt = `Você é um especialista em jurisprudência brasileira.

TAREFA: Pesquisar JURISPRUDÊNCIA sobre o seguinte tema:
"${termo}"
${tribunal ? `\nTRIBUNAL: ${tribunal}` : ''}${contexto}

INSTRUÇÕES:
1. Busque decisões reais dos tribunais brasileiros
2. Para cada jurisprudência: título/ementa resumida, tribunal, número do processo, data, resumo da tese, relevância e link/fonte
3. Ordene por relevância
4. Encontre de 5 a 10 jurisprudências pertinentes
5. No final, forneça uma análise geral das tendências jurisprudenciais

FORMATO DA RESPOSTA:
Use Markdown formatado, com negrito para títulos e tribunais, numeração e links clicáveis.

Seja específico, cite decisões reais encontradas na internet, e forneça análise jurídica detalhada.`;
      }
    } else {
      return Response.json({ error: 'operacao inválida' }, { status: 400 });
    }

    const resultado = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      add_context_from_internet: true,
      model: 'gemini_3_flash',
      ...(schema ? { response_json_schema: schema } : {})
    });

    return Response.json({ resultado });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}