import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const SCHEMA_PUBLICACAO = {
  type: 'object',
  properties: {
    publications: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          category: { type: 'string' },
          case_number: { type: 'string' },
          parties: { type: 'array', items: { type: 'string' } },
          summary: { type: 'string' },
          analysis: { type: 'string' },
          urgency: { type: 'string' },
          deadline: { type: 'string' },
          original_content: { type: 'string' },
          matched_keywords: { type: 'array', items: { type: 'string' } }
        }
      }
    },
    total_found: { type: 'number' },
    overview: { type: 'string' },
    keywords_summary: { type: 'object' }
  }
};

const SCHEMA_BUSCA = {
  type: 'object',
  properties: {
    total_matches: { type: 'number' },
    keywords_found: { type: 'object' },
    results: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          process_number: { type: 'string' },
          parties: { type: 'array', items: { type: 'string' } },
          keywords_matched: { type: 'array', items: { type: 'string' } },
          original_excerpt: { type: 'string' },
          summary: { type: 'string' },
          urgency: { type: 'string' },
          deadline: { type: 'string' },
          category: { type: 'string' }
        }
      }
    }
  }
};

const SCHEMA_PUBLICACAO_SIMPLES = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    summary: { type: 'string' },
    category: { type: 'string' },
    area: { type: 'string' },
    case_number: { type: 'string' },
    parties: { type: 'array', items: { type: 'string' } },
    keywords: { type: 'array', items: { type: 'string' } },
    relevance_score: { type: 'number' },
    source: { type: 'string' }
  }
};

const NIVEIS_RESUMO = {
  short: 'Resumo MUITO BREVE em 1-2 frases apenas, focando no ponto principal.',
  medium: 'Resumo em 3-4 frases, cobrindo os pontos principais e ação necessária.',
  detailed: 'Resumo detalhado em 5-8 frases, cobrindo partes, pedidos, prazos e fundamentos.',
  curto: 'Resumo MUITO BREVE em 1-2 frases apenas, focando no ponto principal.',
  medio: 'Resumo em 3-4 frases, cobrindo os pontos principais e ação necessária.',
  detalhado: 'Resumo detalhado em 5-8 frases, cobrindo partes, pedidos, prazos e fundamentos.'
};

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const operacao = body.operacao || 'publicacao';
    const texto = String(body.texto || '').slice(0, 20000);

    if (!texto.trim()) return Response.json({ error: 'texto é obrigatório' }, { status: 400 });

    let prompt = '';
    let schema;

    if (operacao === 'publicacao_simples') {
      prompt = `Analise esta publicação de diário oficial brasileiro e extraia as informações estruturadas.\n\nPUBLICAÇÃO:\n${texto}\n\nExtraia e retorne um JSON com:\n- title: título resumido (máximo 100 caracteres)\n- summary: resumo executivo da publicação (2-3 frases)\n- category: uma das opções [intimacao, sentenca, despacho, edital, licitacao, nomeacao, exoneracao, lei, decreto, portaria, outros]\n- area: área do direito [civil, criminal, trabalhista, tributario, familia, empresarial, consumidor, previdenciario, administrativo, outros]\n- case_number: número do processo se houver\n- parties: array com nomes das partes\n- keywords: array com 3-5 palavras-chave\n- relevance_score: pontuação de 0-100\n- source: fonte provável [DOU, DJE_SP, DJE_RJ, DJE_MG, DJE_RS, DJE_PR, DJE_BA, OUTROS]`;
      schema = SCHEMA_PUBLICACAO_SIMPLES;
    } else if (operacao === 'busca') {
      const termos = Array.isArray(body.termos) ? body.termos.slice(0, 30) : [];
      if (termos.length === 0) return Response.json({ error: 'termos é obrigatório' }, { status: 400 });
      prompt = `Você é um ESPECIALISTA em análise de Diários Oficiais brasileiros.\n\nTAREFA: Analise o texto e encontre TODAS as publicações que contenham as palavras-chave ou seus sinônimos.\n\nPALAVRAS-CHAVE:\n${termos.map((t) => `- "${t}"`).join('\n')}\n\nCONTEÚDO DO DIÁRIO:\n---\n${texto}\n---\n\nRetorne JSON com total_matches, keywords_found e results (array com title, process_number, parties, keywords_matched, original_excerpt, summary, urgency, deadline, category).`;
      schema = SCHEMA_BUSCA;
    } else {
      const palavras = Array.isArray(body.palavras_chave) ? body.palavras_chave.filter(Boolean).slice(0, 30) : [];
      const clientes = Array.isArray(body.clientes) ? body.clientes.filter(Boolean).slice(0, 60) : [];
      const processos = Array.isArray(body.processos) ? body.processos.filter(Boolean).slice(0, 60) : [];
      const nivel = NIVEIS_RESUMO[body.nivel_resumo] || NIVEIS_RESUMO.medio;

      const keywordsInstruction = palavras.length
        ? `\nPALAVRAS-CHAVE DE INTERESSE: ${palavras.map((p) => `"${p}"`).join(', ')}. Marque em "matched_keywords" apenas as que aparecem no texto.`
        : '';
      const clientsInstruction = clientes.length
        ? `\nCLIENTES DO ESCRITÓRIO: ${clientes.map((c) => `"${c}"`).join(', ')}. Verifique se algum aparece nas publicações.`
        : '';
      const casesInstruction = processos.length
        ? `\nNÚMEROS DE PROCESSO DE INTERESSE:\n${processos.map((c) => `- "${c}"`).join('\n')}\nVerifique se algum desses números de processo aparece nas publicações.`
        : '';

      prompt = `Você é um ESPECIALISTA JURÍDICO em análise de Diários Oficiais brasileiros. Sua tarefa é analisar o texto com MÁXIMA PRECISÃO.

REGRAS FUNDAMENTAIS DE ANÁLISE:
1. LEIA O TEXTO COMPLETO palavra por palavra antes de extrair qualquer informação
2. APENAS extraia informações que EXISTEM LITERALMENTE no texto - NÃO INVENTE dados
3. Se um número de processo não estiver no texto, retorne null - NÃO CRIE números fictícios
4. Se nomes de partes não estiverem claros, retorne array vazio - NÃO INVENTE nomes
5. Verifique CADA dado extraído comparando com o texto original
6. Para prazos, APENAS inclua se houver data EXPLÍCITA no texto
7. O campo "original_content" DEVE conter o TRECHO EXATO do diário, copiado literalmente
${keywordsInstruction}${clientsInstruction}${casesInstruction}

CONTEÚDO DO DIÁRIO PARA ANÁLISE:
---
${texto}
---

INSTRUÇÕES DE EXTRAÇÃO (seja PRECISO):

1. TÍTULO: Resumo curto do assunto principal (máx 100 caracteres) - baseado no conteúdo real
2. CATEGORIA: intimacao, sentenca, despacho, edital, decisao, acordao, citacao ou outros
3. NÚMERO DO PROCESSO: extraia APENAS se aparecer no texto (formato CNJ ou antigo); se não houver, null
4. PARTES: liste APENAS nomes que aparecem EXPLICITAMENTE como partes; não confunda advogados, juízes ou serventuários com partes
5. RESUMO: ${nivel}
6. ANÁLISE: o que essa publicação significa juridicamente, quais providências devem ser tomadas e se há prazos a cumprir
7. URGÊNCIA: classifique como alta, media ou baixa
8. PRAZO: apenas se houver data explícita

Se houver mais de uma publicação no texto, retorne todas em "publications".`;
      schema = SCHEMA_PUBLICACAO;
    }

    const resultado = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: schema
    });

    return Response.json({ resultado });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}