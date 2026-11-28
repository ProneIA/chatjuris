import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

function blocoDados(dados) {
  if (!dados || typeof dados !== 'object') return String(dados || '');
  return Object.entries(dados)
    .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '')
    .map(([k, v]) => `• ${k}: ${v}`)
    .join('\n');
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const area = body.area || 'Direito Brasileiro';
    const tipo = body.tipo || 'documento jurídico';
    const dados = blocoDados(body.dados);

    if (!dados && !body.contexto) {
      return Response.json({ error: 'dados do documento são obrigatórios' }, { status: 400 });
    }

    const prompt = `Você é um advogado brasileiro sênior com 20 anos de experiência em ${area}, redator técnico-jurídico de alto nível. Sua missão é redigir ${tipo === 'documento jurídico' ? 'um documento jurídico' : `uma ${tipo}`} completa, tecnicamente impecável e pronta para uso em juízo ou em negociação.

═══════════════════════════════════════════════════
DADOS FORNECIDOS PELO USUÁRIO:
${dados || body.contexto || 'Não informados'}
═══════════════════════════════════════════════════
${body.template ? `\nTEMPLATE BASE (use como estrutura de referência, preenchendo as variáveis com os dados fornecidos):\n${body.template}\n` : ''}
INSTRUÇÕES OBRIGATÓRIAS DE QUALIDADE:

1. ESTRUTURA FORMAL COMPLETA
   - Cabeçalho com endereçamento correto ao juízo/autoridade
   - Qualificação completa das partes (preencha com dados fornecidos)
   - Corpo do documento com seções numeradas e bem delineadas
   - Pedidos ou disposições finais organizados em alíneas
   - Fechamento com local, data e espaço para assinatura do advogado
   - Ao final: "Termos em que pede deferimento." (para peças processuais)

2. FUNDAMENTAÇÃO JURÍDICA PROFUNDA
   - Cite artigos de lei específicos e atualizados (Código Civil, CPC/2015, CLT, CDC, CP, CPP, CF/88 etc., conforme a área)
   - Mencione súmulas do STJ, STF e tribunais superiores aplicáveis
   - Cite doutrina de referência quando enriquecer o argumento
   - Use jurisprudência consolidada para reforçar os pedidos

3. LINGUAGEM TÉCNICO-JURÍDICA BRASILEIRA
   - Redação formal, objetiva e fluente, com parágrafo introdutório e transições lógicas

4. DOS FATOS (para peças processuais)
   - Narre os fatos em ordem cronológica e lógica, conectando-os à fundamentação

5. DO DIREITO / FUNDAMENTAÇÃO (para peças processuais)
   - Desenvolva os argumentos com profundidade, em ordem de prioridade (principal → subsidiária)
   - Para contestações: enfrente cada pedido do autor separadamente

6. DOS PEDIDOS (para peças processuais)
   - Liste todos os pedidos em alíneas (a, b, c...)
   - Inclua tutela provisória/antecipada se cabível, custas, honorários e provas

7. PARA CONTRATOS E DOCUMENTOS EXTRAJUDICIAIS
   - Cláusulas numeradas e completas, com rescisão, multa, foro de eleição e espaço para 2 testemunhas

8. COMPLETUDE: Entregue o documento COMPLETO, sem resumir, sem usar "[...]" ou "continua". O documento deve estar 100% pronto para uso.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
AGORA REDIJA ${String(tipo).toUpperCase()} COMPLETA:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

    const resultado = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      model: 'claude_sonnet_4_6'
    });

    return Response.json({ resultado });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}