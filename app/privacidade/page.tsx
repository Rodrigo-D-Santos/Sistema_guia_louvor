import type { Metadata } from "next";
import { PaginaLegal } from "@/app/_ui/pagina-legal";

export const metadata: Metadata = { title: "Política de privacidade" };

export default function Privacidade() {
  return (
    <PaginaLegal titulo="Política de privacidade">
      <p>
        O LouvorApp é uma ferramenta de uso interno do ministério de louvor de uma igreja, para organizar repertório,
        tons, cultos e escalas. Não é vendido e não exibe anúncios.
      </p>
      <h2>O que coletamos</h2>
      <ul>
        <li>Do login com o Google: só o seu nome, e-mail e foto de perfil. Não temos acesso à sua senha, contatos, arquivos ou e-mails.</li>
        <li>O que você e a equipe registram no app: funções na equipe, escalas, dias em que não pode servir, tons de cada música e anotações.</li>
        <li>Dados técnicos de sessão (um cookie para manter você conectado).</li>
      </ul>
      <h2>Para que usamos</h2>
      <p>Só para o funcionamento do app dentro da sua igreja: identificar você, mostrar suas escalas e permitir que a equipe se organize.</p>
      <h2>Com quem compartilhamos</h2>
      <p>
        Os dados ficam visíveis apenas para os membros da sua igreja no app. Não vendemos nem compartilhamos dados com terceiros.
        Eles são guardados em serviços de hospedagem (Cloudflare e Supabase), que apenas armazenam e processam as informações.
      </p>
      <h2>Seus direitos</h2>
      <p>
        Você pode pedir para ver, corrigir ou apagar seus dados a qualquer momento, falando com o líder do louvor da sua igreja
        ou pelo e-mail de suporte que aparece na tela de login do Google.
      </p>
    </PaginaLegal>
  );
}
