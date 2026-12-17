import type { Metadata } from "next";
import { PaginaLegal } from "@/app/_ui/pagina-legal";

export const metadata: Metadata = { title: "Termos de uso" };

export default function Termos() {
  return (
    <PaginaLegal titulo="Termos de uso">
      <p>
        O LouvorApp é oferecido gratuitamente para uso interno do ministério de louvor de uma igreja. Ao entrar, você concorda com estes termos.
      </p>
      <h2>Acesso</h2>
      <p>O acesso é só por convite do líder do louvor. Cada pessoa usa a própria conta Google e não deve compartilhá-la.</p>
      <h2>Conteúdo</h2>
      <ul>
        <li>Letras e cifras cadastradas são para uso interno da igreja, nos ensaios e cultos. Não as republique fora do app.</li>
        <li>Links para YouTube, Spotify e outros sites levam ao conteúdo oficial; o app não hospeda áudio nem vídeo.</li>
        <li>Cada pessoa é responsável pelo que registra no app.</li>
      </ul>
      <h2>Disponibilidade</h2>
      <p>O app é mantido por voluntários e pode passar por mudanças ou ficar fora do ar. Tenha sempre uma alternativa para o culto.</p>
      <h2>Privacidade</h2>
      <p>O uso dos seus dados está descrito na <a href="/privacidade" className="text-indigo-700 underline">política de privacidade</a>.</p>
    </PaginaLegal>
  );
}
