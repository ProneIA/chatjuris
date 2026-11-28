import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const LEXIA = `Você é LEXIA, uma assistente jurídica especializada em análise de documentos do Direito Brasileiro. Analise com rigor técnico, cite dispositivos legais quando o documento os mencionar e responda em português brasileiro.`;

const PROMPTS = {
  identify: `Você é um especialista em análise de documentos jurídicos brasileiros.

Analise o documento anexado e retorne um JSON com:

1. tipo_documento: Identifique o tipo (petição inicial, recurso, contestação, contrato, sentença, despacho, procuração, etc.)
2. area_direito: Área do direito (civil, trabalhista, penal, tributário, etc.)
3. partes: Liste as partes envolvidas
4. resumo_curto: Resumo em 2-3 frases
5. acoes_sugeridas: Array de 3-5 ações relevantes que um advogado pode tomar
6. prazos_identificados: Array de prazos mencionados no documento
7. pontos_atencao: Array de 3-5 pontos que merecem atenção especial

Seja preciso e profissional.`,

  summarize: `Você é um especialista em resumir documentos jurídicos brasileiros.

Analise o documento anexado e retorne um JSON com:

1. resumo_bullet_points: Array de 5-10 bullet points com os pontos mais importantes
2. resumo_tres_frases: Resumo ultra-curto em exatamente 3 frases
3. palavras_chave: Array de 5-8 palavras-chave
4. trechos_importantes: Array de 2-3 trechos literais mais relevantes do documento

Seja objetivo e direto.`,

  compare: `Você é um especialista em comparação de documentos jurídicos.

Analise as duas versões do documento anexadas e retorne um JSON com:

1. resumo_alteracoes: Descrição geral das mudanças entre as versões
2. clausulas_adicionadas: Array de cláusulas ou trechos que foram adicionados na versão mais recente
3. clausulas_removidas: Array de cláusulas ou trechos que foram removidos
4. clausulas_modificadas: Array de objetos com {anterior: string, nova: string, impacto: string}
5. nivel_mudanca: "baixa", "média" ou "alta"
6. recomendacoes: Array de 3-5 recomendações sobre as alterações
7. riscos_identificados: Array de riscos jurídicos identificados nas mudanças

Seja detalhado e preciso.`,

  clauses: `Você é um especialista em contratos e cláusulas contratuais do direito brasileiro.

Analise o documento anexado (que pode ser um contrato, minuta ou documento similar) e retorne um JSON com:

1. tipo_contrato: Identifique o tipo de contrato
2. clausulas_ausentes: Array de cláusulas importantes que estão faltando
3. clausulas_sugeridas: Array de objetos com {titulo, texto_sugerido, justificativa}
4. clausulas_melhorar: Array de objetos com {clausula_atual, sugestao_melhoria}
5. conformidade_legal: Array de pontos sobre conformidade com leis aplicáveis (CDC, CC, etc.)
6. pontos_negociacao: Array de pontos que podem ser negociados entre as partes

Seja profissional e cite artigos legais quando relevante.`,

  resumo_completo: `Você é um especialista em análise de documentos jurídicos brasileiros. Elabore um resumo executivo COMPLETO e DETALHADO do documento anexado, organizado nas seguintes seções:

**📋 IDENTIFICAÇÃO**
- Tipo de documento
- Tribunal/Vara/Órgão
- Número do processo (se houver)
- Data
- Breve descrição do objeto em 2-3 frases

**👥 PARTES ENVOLVIDAS**
- Autor(es)/Requerente(s), Réu(s)/Requerido(s), representantes legais e outros interessados

**⚖️ OBJETO E FUNDAMENTOS**
- Principal pedido ou questão jurídica, valor da causa, base legal e artigos citados

**📌 FATOS RELEVANTES**
- Cronologia dos fatos, circunstâncias importantes, provas e documentos mencionados

**💡 ARGUMENTOS PRINCIPAIS**
- Teses jurídicas, argumentos de defesa ou ataque, jurisprudência e doutrina citadas

**📑 PEDIDOS E REQUERIMENTOS**
- Lista completa de pedidos, principais e subsidiários, tutelas de urgência

**⚡ PONTOS DE DESTAQUE**
- Aspectos mais importantes, questões críticas, prazos e valores envolvidos

**🎯 ANÁLISE JURÍDICA**
- Força dos argumentos, fragilidades, precedentes relevantes

**📅 PRÓXIMOS PASSOS SUGERIDOS**
- Ações recomendadas, prazos a observar, diligências necessárias

Use linguagem técnica jurídica, mas clara. Seja DETALHADO e COMPLETO.`,

  extrair_texto: `Extraia o texto completo deste documento para indexação e busca. Retorne apenas o conteúdo textual extraído.`,

  ficha_juridica: `Você é um assistente jurídico especializado no Direito Brasileiro. Analise esta imagem (pode ser contracheque, CNIS, petição, contrato, sentença, decisão judicial, ou outro documento jurídico) e extraia TODOS os dados relevantes para cálculos jurídicos.

Retorne APENAS um JSON válido com os campos disponíveis:
{
  "parteAutora": "Nome completo da parte autora/reclamante/segurado",
  "cpfAutora": "CPF",
  "parteRe": "Nome da parte ré/reclamada/INSS/empresa",
  "cnpjRe": "CNPJ",
  "advogado": "Nome e OAB se visível",
  "salarioBase": null,
  "dataAdmissao": "AAAA-MM-DD ou null",
  "dataDemissao": "AAAA-MM-DD ou null",
  "dataNascimento": "AAAA-MM-DD ou null",
  "dataFato": "AAAA-MM-DD ou null",
  "valorPrincipal": null,
  "tipoDemissao": "",
  "horasExtras": null,
  "fgtsDepositado": null,
  "tempoContribuicao": null,
  "mediaSalarios": null,
  "valorAluguel": null,
  "mesesAtraso": null,
  "percentualAlimentos": null,
  "observacoes": "Outras informações relevantes identificadas no documento"
}`
};

const SCHEMAS = {
  identify: {
    type: 'object',
    properties: {
      tipo_documento: { type: 'string' },
      area_direito: { type: 'string' },
      partes: { type: 'array', items: { type: 'string' } },
      resumo_curto: { type: 'string' },
      acoes_sugeridas: { type: 'array', items: { type: 'string' } },
      prazos_identificados: { type: 'array', items: { type: 'string' } },
      pontos_atencao: { type: 'array', items: { type: 'string' } }
    }
  },
  summarize: {
    type: 'object',
    properties: {
      resumo_bullet_points: { type: 'array', items: { type: 'string' } },
      resumo_tres_frases: { type: 'string' },
      palavras_chave: { type: 'array', items: { type: 'string' } },
      trechos_importantes: { type: 'array', items: { type: 'string' } }
    }
  },
  compare: {
    type: 'object',
    properties: {
      resumo_alteracoes: { type: 'string' },
      clausulas_adicionadas: { type: 'array', items: { type: 'string' } },
      clausulas_removidas: { type: 'array', items: { type: 'string' } },
      clausulas_modificadas: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            anterior: { type: 'string' },
            nova: { type: 'string' },
            impacto: { type: 'string' }
          }
        }
      },
      nivel_mudanca: { type: 'string' },
      recomendacoes: { type: 'array', items: { type: 'string' } },
      riscos_identificados: { type: 'array', items: { type: 'string' } }
    }
  },
  clauses: {
    type: 'object',
    properties: {
      tipo_contrato: { type: 'string' },
      clausulas_ausentes: { type: 'array', items: { type: 'string' } },
      clausulas_sugeridas: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            titulo: { type: 'string' },
            texto_sugerido: { type: 'string' },
            justificativa: { type: 'string' }
          }
        }
      },
      clausulas_melhorar: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            clausula_atual: { type: 'string' },
            sugestao_melhoria: { type: 'string' }
          }
        }
      },
      conformidade_legal: { type: 'array', items: { type: 'string' } },
      pontos_negociacao: { type: 'array', items: { type: 'string' } }
    }
  },
  extrair_texto: {
    type: 'object',
    properties: { extracted_text: { type: 'string' } }
  },
  ficha_juridica: {
    type: 'object',
    properties: {
      parteAutora: { type: 'string' },
      cpfAutora: { type: 'string' },
      parteRe: { type: 'string' },
      cnpjRe: { type: 'string' },
      advogado: { type: 'string' },
      salarioBase: { type: 'number' },
      dataAdmissao: { type: 'string' },
      dataDemissao: { type: 'string' },
      dataNascimento: { type: 'string' },
      dataFato: { type: 'string' },
      valorPrincipal: { type: 'number' },
      tipoDemissao: { type: 'string' },
      horasExtras: { type: 'number' },
      fgtsDepositado: { type: 'number' },
      tempoContribuicao: { type: 'number' },
      mediaSalarios: { type: 'number' },
      valorAluguel: { type: 'number' },
      mesesAtraso: { type: 'number' },
      percentualAlimentos: { type: 'number' },
      observacoes: { type: 'string' }
    }
  }
};

const SCAN = {
  identidade: {
    instrucao: 'Extraia os seguintes dados do documento de identidade (RG, CNH ou similar): nome completo, CPF (apenas números), RG, data de nascimento (formato DD/MM/AAAA), nome da mãe, e órgão emissor.',
    schema: {
      type: 'object',
      properties: {
        nome_completo: { type: 'string' },
        cpf: { type: 'string' },
        rg: { type: 'string' },
        data_nascimento: { type: 'string' },
        nome_mae: { type: 'string' },
        nome_pai: { type: 'string' },
        orgao_emissor: { type: 'string' },
        naturalidade: { type: 'string' },
        endereco: { type: 'string' }
      }
    }
  },
  cnh: {
    instrucao: 'Extraia os seguintes dados da CNH: nome completo, CPF, número da CNH, data de nascimento, categoria da CNH, e data de validade.',
    schema: {
      type: 'object',
      properties: {
        nome_completo: { type: 'string' },
        cpf: { type: 'string' },
        numero_cnh: { type: 'string' },
        data_nascimento: { type: 'string' },
        categoria: { type: 'string' },
        data_validade: { type: 'string' }
      }
    }
  },
  cnpj: {
    instrucao: 'Extraia os seguintes dados do cartão CNPJ: razão social, CNPJ (apenas números), nome fantasia, e endereço completo.',
    schema: {
      type: 'object',
      properties: {
        razao_social: { type: 'string' },
        cnpj: { type: 'string' },
        nome_fantasia: { type: 'string' },
        endereco: { type: 'string' }
      }
    }
  }
};

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const operacao = body.operacao;
    const arquivoUrl = body.arquivo_url;
    const arquivoUrl2 = body.arquivo_url_2;

    if (!arquivoUrl) return Response.json({ error: 'arquivo_url é obrigatório' }, { status: 400 });

    let prompt = '';
    let schema;
    let model;
    let fileUrls = [arquivoUrl];

    if (SCAN[operacao]) {
      prompt = `Você é um especialista em OCR e extração de dados de documentos brasileiros.

${SCAN[operacao].instrucao}

INSTRUÇÕES CRÍTICAS:
- Analise CUIDADOSAMENTE o documento fornecido (pode ser PDF ou imagem)
- Extraia TODOS os dados visíveis e legíveis que correspondam aos campos solicitados
- Para CPF e CNPJ: retorne APENAS números, sem pontos, traços ou barras
- Para datas: use sempre o formato DD/MM/AAAA
- Para nomes: capture o nome completo exatamente como aparece no documento
- Se um campo não estiver visível ou legível, NÃO o inclua no JSON de resposta
- NÃO invente ou deduza dados que não estão claramente escritos no documento

ATENÇÃO: Este é um documento legal importante. A precisão é ESSENCIAL.`;
      schema = SCAN[operacao].schema;
    } else if (operacao === 'lexia_analise') {
      prompt = `${LEXIA}

TAREFA: Analise o documento jurídico anexado e forneça:

1. **Resumo Executivo**: Síntese do documento em 3-5 parágrafos
2. **Tipo de Documento**: Identifique (ex: contrato, petição, sentença, parecer, etc.)
3. **Partes Envolvidas**: Liste as partes mencionadas
4. **Informações Chave**: Extraia datas importantes, valores, prazos, obrigações principais
5. **Fundamentos Jurídicos**: Artigos, leis, súmulas citados
6. **Pontos de Atenção**: Cláusulas críticas, riscos, prazos urgentes
7. **Conclusão**: Avaliação geral do documento

Seja detalhado, técnico e objetivo.`;
    } else if (operacao === 'lexia_pergunta') {
      const historico = Array.isArray(body.historico)
        ? body.historico.map((m) => `${m.role === 'user' ? 'Usuário' : 'LEXIA'}: ${m.content}`).join('\n\n')
        : '';
      prompt = `${LEXIA}

Histórico da conversa:
${historico}

Usuário: ${body.pergunta || ''}

TAREFA: Responda à pergunta do usuário sobre o documento anexado. Use o conteúdo do documento como base. Seja preciso, cite partes relevantes do documento quando aplicável, e mantenha o estilo LEXIA.`;
    } else if (operacao === 'ficha_juridica') {
      prompt = PROMPTS.ficha_juridica;
      schema = SCHEMAS.ficha_juridica;
      model = 'claude_sonnet_4_6';
    } else if (PROMPTS[operacao]) {
      prompt = PROMPTS[operacao];
      schema = SCHEMAS[operacao];
      if (operacao === 'compare') {
        if (!arquivoUrl2) return Response.json({ error: 'arquivo_url_2 é obrigatório para comparação' }, { status: 400 });
        fileUrls = [arquivoUrl, arquivoUrl2];
      }
    } else {
      return Response.json({ error: 'operacao inválida' }, { status: 400 });
    }

    const resultado = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      file_urls: fileUrls,
      ...(schema ? { response_json_schema: schema } : {}),
      ...(model ? { model } : {})
    });

    return Response.json({ resultado });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}