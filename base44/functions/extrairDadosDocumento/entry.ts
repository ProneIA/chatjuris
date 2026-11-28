import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const SCHEMAS = {
  contrato_civil: {
    type: 'object',
    properties: {
      valor_contrato: { type: 'number' },
      valor_parcela: { type: 'number' },
      numero_parcelas: { type: 'number' }
    }
  },
  iss: {
    type: 'object',
    properties: {
      base_calculo_iss: { type: 'number', description: 'Base de cálculo total do ISS no período' },
      aliquota_iss: { type: 'number', description: 'Alíquota de ISS aplicada' },
      valor_servicos: { type: 'number', description: 'Valor total de serviços prestados' }
    }
  },
  sped_regime: {
    type: 'object',
    properties: {
      faturamento_anual: { type: 'number', description: 'Faturamento bruto anual total da empresa' },
      custos_mercadorias: { type: 'number', description: 'Custo total de mercadorias vendidas ou serviços prestados (CMV)' },
      despesas_operacionais: { type: 'number', description: 'Total de despesas operacionais (aluguel, salários, etc)' },
      folha_pagamento: { type: 'number', description: 'Total anual da folha de pagamento' },
      numero_funcionarios: { type: 'number', description: 'Número total de funcionários' }
    }
  },
  sped_tese: {
    type: 'object',
    properties: {
      base_calculo_icms: { type: 'number', description: 'Base de cálculo total do ICMS nos últimos 60 meses' },
      aliquota_icms_media: { type: 'number', description: 'Alíquota média de ICMS aplicada' },
      total_pis_pago: { type: 'number', description: 'Total de PIS pago no período' },
      total_cofins_pago: { type: 'number', description: 'Total de COFINS pago no período' }
    }
  },
  tributario: {
    type: 'object',
    properties: {
      valor_principal: { type: 'number' },
      base_calculo: { type: 'number' },
      aliquota: { type: 'number' }
    }
  },
  texto_diario: {
    type: 'object',
    properties: {
      full_text: { type: 'string', description: 'Todo o texto extraído do documento' }
    }
  }
};

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const tipo = body.tipo;
    const arquivoUrl = body.arquivo_url;

    if (!arquivoUrl) return Response.json({ error: 'arquivo_url é obrigatório' }, { status: 400 });
    if (!SCHEMAS[tipo]) return Response.json({ error: 'tipo inválido' }, { status: 400 });

    const resultado = await base44.asServiceRole.integrations.Core.ExtractDataFromUploadedFile({
      file_url: arquivoUrl,
      json_schema: SCHEMAS[tipo]
    });

    return Response.json(resultado);
  } catch (error) {
    return Response.json({ status: 'error', details: error.message, output: null }, { status: 500 });
  }
}