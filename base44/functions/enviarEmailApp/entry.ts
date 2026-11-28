import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const EMAIL_SUPORTE = 'suporte@legaltech.com.br';

function escapeHtml(texto) {
  return String(texto || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const operacao = body.operacao;

    if (operacao === 'contato') {
      const nome = escapeHtml(body.nome);
      const email = escapeHtml(body.email);
      const assunto = escapeHtml(body.assunto);
      const mensagem = escapeHtml(body.mensagem).replace(/\n/g, '<br>');

      await base44.asServiceRole.integrations.Core.SendEmail({
        from_name: String(body.nome || 'Contato').slice(0, 80),
        to: EMAIL_SUPORTE,
        subject: `[Contato] ${String(body.assunto || '').slice(0, 120)}`,
        body: `
          <h2>Nova mensagem de contato</h2>
          <p><strong>Nome:</strong> ${nome}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Assunto:</strong> ${assunto}</p>
          <hr>
          <h3>Mensagem:</h3>
          <p>${mensagem}</p>
        `
      });

      await base44.asServiceRole.integrations.Core.SendEmail({
        from_name: 'LegalTech Pro',
        to: user.email,
        subject: 'Recebemos sua mensagem!',
        body: `
          <h2>Olá, ${escapeHtml(user.full_name || body.nome)}!</h2>
          <p>Recebemos sua mensagem e entraremos em contato em breve.</p>
          <p><strong>Assunto:</strong> ${assunto}</p>
          <hr>
          <p>Nossa equipe responde em até 24 horas úteis.</p>
          <br>
          <p>Atenciosamente,<br><strong>Equipe LegalTech Pro</strong></p>
        `
      });

      return Response.json({ enviado: true });
    }

    if (operacao === 'alerta_diario') {
      const publicacoes = Array.isArray(body.publicacoes) ? body.publicacoes.slice(0, 50) : [];
      if (publicacoes.length === 0) {
        return Response.json({ error: 'publicacoes é obrigatório' }, { status: 400 });
      }

      const nomeMonitor = String(body.nomeMonitor || 'Monitoramento').slice(0, 120);

      const itens = publicacoes
        .map((p) => {
          const titulo = escapeHtml(p.title || p.titulo || 'Publicação');
          const processo = p.case_number ? `<br><strong>Processo:</strong> ${escapeHtml(p.case_number)}` : '';
          const resumo = p.summary ? `<br>${escapeHtml(p.summary)}` : '';
          return `<li><strong>${titulo}</strong>${processo}${resumo}</li>`;
        })
        .join('');

      const emailBody = `
        <h2>🔔 Novas publicações encontradas</h2>
        <p>O monitoramento <strong>${escapeHtml(nomeMonitor)}</strong> encontrou ${publicacoes.length} nova(s) publicação(ões).</p>
        <ul>${itens}</ul>
        <hr>
        <p>JURIS - Monitor de Diários Oficiais</p>
      `.trim();

      await base44.asServiceRole.integrations.Core.SendEmail({
        to: user.email,
        subject: `🔔 JURIS: ${publicacoes.length} nova(s) publicação(ões) - ${nomeMonitor}`,
        body: emailBody
      });

      return Response.json({ enviado: true });
    }

    return Response.json({ error: 'operacao inválida' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}