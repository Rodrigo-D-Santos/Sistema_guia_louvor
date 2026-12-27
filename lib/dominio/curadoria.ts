// Catálogo de louvores conhecidos já classificados por ritmo e tema. Serve a duas coisas:
//  1. classificar o repertório da igreja sem ninguém marcar música por música;
//  2. sugerir músicas que a igreja ainda não tem.
// Só fatos públicos (título, artista) e uma classificação nossa, feita pelo assunto geral da
// música. Nenhuma letra. Se a equipe marcar clima ou tema na ficha, vale o que a equipe marcou.
//
// Formato: Título | Artista | a (animada) ou l (lenta) | temas separados por vírgula.
// Artista com * na frente: a Deezer não tem essa gravação com esse artista (conferido em 2026-12-27).
// A linha serve para classificar a ficha da igreja, mas a música não é oferecida como nova.
// Para acrescentar uma música, basta uma linha nova; tests/classificacao.test.ts confere o formato.

import type { Ritmo, Tema } from "./classificacao";

export type MusicaCurada = { titulo: string; artista: string; ritmo: Ritmo; temas: Tema[]; sugerir: boolean };

const LISTA = `
1000 Graus | Renascer Praise | a | avivamento, espírito santo
500 Graus | Thalles Roberto | a | avivamento, espírito santo
A Alegria Está no Coração | *Morada | a | celebração
A Bênção | Gabriel Guedes | l | família, fé
A Boa Parte | Fhop Music | l | intimidade, adoração
A Casa É Sua | Casa Worship | l | espírito santo, consagração
A Cristo Seja a Glória | Julliany Souza | l | adoração, salvação
A Ele a Glória | Gabriela Rocha | l | adoração
A Mensagem da Cruz | Nani Azevedo | l | ceia, salvação
A Resposta | Thalles Roberto | l | consolo, fé
Aba | Kemuel | l | amor de deus, intimidade
Abra os Olhos do Meu Coração | David Quinlan | a | adoração, intimidade
Acalma o Meu Coração | Anderson Freire | l | consolo, intimidade
Aclame ao Senhor | Diante do Trono | l | adoração, celebração
Agnus Dei | David Quinlan | l | adoração
Águas Purificadoras | Diante do Trono | l | cura, espírito santo
Ah, Jesus / Coração Igual ao Teu | Julliany Souza | l | consagração, intimidade
Algo Novo | Kemuel | l | fé, avivamento
Alfa e Ômega | Marine Friesen | l | adoração, volta de jesus
Ao Único | Aline Barros | l | adoração
Aos Pés da Cruz | Kleber Lucas | l | ceia, salvação, consagração
Aquieta Minh'alma | Ministério Zoe | l | consolo, intimidade
Arde Outra Vez | Thalles Roberto | l | avivamento, consagração
Até Que o Senhor Venha | Ministério Zoe | l | volta de jesus, intimidade
Atos 2 | Gabriela Rocha | l | espírito santo, avivamento
Atrai o Meu Coração | Filhos do Homem | l | intimidade
Auê (A Fé Ganhou) | Marco Telles | a | celebração, fé
Autoridade e Poder | Marcos Góes | a | libertação, celebração
Aviva-nos | Israel Salazar | l | avivamento
Bênçãos Que Não Têm Fim | Isadora Pompeo | l | gratidão, primícias
Bom Perfume | Gabi Sampaio | l | consagração, adoração
Bondade de Deus | Isaías Saad | l | gratidão, amor de deus, primícias
Caminho no Deserto | Soraya Moraes | l | fé, adoração
Canção ao Cordeiro | Israel Salazar | l | adoração, salvação
Canção de Simeão | Drops INA | l | natal, salvação
Canção do Apocalipse | Diante do Trono | l | adoração, volta de jesus
Casa do Pai | Aline Barros | l | salvação, amor de deus
Celebrai com Júbilo | Comunidade de Nilópolis | a | celebração
Céu | Gabriela Rocha | l | adoração, intimidade
Clamo Jesus | Paulo César Baruk | l | consolo, intimidade
Colossenses e Suas Linhas de Amor | Marco Telles | l | salvação, amor de deus, adoração
Com Muito Louvor | Cassiane | l | libertação, celebração
Consagração | *Aline Barros | l | consagração, adoração
Coração Ensinável | *Carlinhos Nápoli | l | consagração
Coração Igual ao Teu | Diante do Trono | l | consagração, intimidade
Coração Valente | Anderson Freire | l | fé, consolo
Corpo e Família | Daniel Souza | l | família, ceia
Creio Que Tu És a Cura | Gabriela Rocha | l | cura, fé
Cristo | Alessandro Vilas Boas | l | adoração, salvação
Cura | Maria Marçal | l | cura
Deixa Eu Te Usar | Sarah Farias | l | missões, consagração
Deserto | Maria Marçal | l | consolo, fé
Deus Cuida de Mim | Kleber Lucas | l | consolo, amor de deus
Deus de Promessas | Davi Sacer | l | fé
Deus do Impossível | Davi Sacer | l | fé, cura
Deus É Deus | Delino Marçal | l | fé, consolo
Diante da Cruz | Aline Barros | l | ceia, salvação
Digno de Tudo | Julliany Souza | l | adoração
Digno É o Senhor | Felipe Rodrigues | l | adoração, salvação
Doce Presença | *Fhop Music | l | espírito santo, intimidade
Dono da Minha Afeição | Fhop Music | l | intimidade, consagração
É Ele | Drops INA | l | adoração, salvação
É Tudo Sobre Você | Morada | l | adoração, intimidade
Ele É Exaltado | Adhemar de Campos | l | adoração, celebração
Ele Não Desiste de Você | Marquinhos Gomes | l | amor de deus, consolo
Em Espírito, em Verdade | *Koinonya | l | adoração
Em Teus Braços | Laura Souguellis | l | intimidade, consolo
Em Uma Só Voz | Drops INA | a | celebração
Emaús | Morada | l | intimidade, páscoa
Enche-me | Isaías Saad | l | espírito santo, intimidade
Escape | Renascer Praise | l | consolo, libertação
Espírito Santo | Fernanda Brum | l | espírito santo
Espírito Vem | Isaías Saad | l | espírito santo, avivamento
Espírito, Enche a Minha Vida | Quatro por Um | l | espírito santo, consagração
Essência da Adoração | David Quinlan | l | adoração
Estamos de Pé | Marcus Salles | a | libertação, fé
Eu e Minha Casa | André Valadão | l | família, consagração
Eu Navegarei | Gabriela Rocha | l | espírito santo, intimidade
Eu Quem Merecia | Bruna Karla | l | salvação, ceia
Eu Quero Mais | Fred Arrais | a | intimidade, avivamento
Eu Só Quero Tua Presença | Theo Rubia | l | intimidade
Eu Sou Livre | *Aline Barros | a | libertação, salvação, celebração
Eu Te Busco | *David Quinlan | l | intimidade
Eu Te Entrego o Meu Dia | Israel Salazar | l | consagração, família
Eu Te Louvarei | *Ronaldo Bezerra | a | celebração
Eu Te Vejo em Tudo | Casa Worship | l | amor de deus, gratidão
Eu Tenho Você | Marcelo Markes | l | consolo, intimidade
Eu Vejo a Glória | *Templo Soul | a | avivamento, celebração
Eu Vou Construir | Juliano Son | l | consagração, fé
Exaltamos Yahweh | Fhop Music | a | celebração, adoração
Existe um Rio | Ana Nóbrega | a | espírito santo, cura
Família Debaixo da Graça | *Diante do Trono | l | família
Faz Arder | Julliany Souza | l | avivamento, consagração
Faz Chover | Fernandinho | l | avivamento
Faz um Milagre em Mim | Regis Danese | l | família, salvação, fé
Fé | Fhop Music | l | fé
Foi Deus | Davi Sacer | l | gratidão, fé
Galileu | Fernandinho | a | salvação, adoração
Geração Que Dança | David Quinlan | a | celebração, avivamento
Glória a Deus nas Alturas | *Harpa Cristã | l | natal, celebração
Graça | Paulo César Baruk | l | salvação, gratidão
Grande É o Senhor | Adhemar de Campos | l | adoração, libertação
Grandes Coisas | Fernandinho | a | gratidão, celebração, primícias
Grandioso És Tu | Harpa Cristã | l | adoração
Gratidão | Fhop Music | l | gratidão, adoração, primícias
Grato Sou | Drops INA | a | gratidão, celebração, primícias
Há Poder | Fhop Music | l | salvação, libertação
Há um Lugar | Heloisa Rosa | l | intimidade, cura
Hino da Vitória | Cassiane | l | libertação, fé
Imperfeito | Seven Plus | l | amor de deus
Incrível Graça | *Comunhão Cristã Abba | a | salvação, gratidão
Indesculpável | Fhop Music | l | salvação, amor de deus
Isaías 9 | Rodolfo Abrantes | l | natal, adoração
Jeová Jireh | Aline Barros | l | primícias, fé
Jesus em Tua Presença | Morada | l | intimidade, adoração
Jesus É o Caminho | Heloisa Rosa | l | salvação, missões
Jesus, Meu Primeiro Amor | Fernanda Brum | l | intimidade, consagração
Jesus Tu És Belo | *Drops INA | l | adoração
João 20 + Pra Sempre | Vitor Santana | l | páscoa, salvação
Leão de Judá | *Fernandinho | a | libertação, celebração
Levanto um Aleluia | Diante do Trono | l | fé, libertação
Lindo És | *Livres para Adorar | l | adoração, intimidade
Lindo Momento | Julliany Souza | l | espírito santo, adoração
Lugar Secreto | Gabriela Rocha | l | intimidade
Majestade | Fhop Music | l | adoração
Maranata | Ministério Avivah | l | volta de jesus
Marca da Promessa | Trazendo a Arca | l | fé, espírito santo
Me Ama | Diante do Trono | l | amor de deus
Me Atraiu | Gabriela Rocha | l | intimidade
Me Derramar | Vineyard | l | adoração, consagração
Mesmo Sem Entender | Thalles Roberto | l | fé, consolo
Meu Respirar | Vineyard | l | intimidade, espírito santo
Minhas Guerras | Gabriel Guedes | l | libertação, fé
Minhas Mãos Estão Cheias | *Asaph Borba | a | primícias, gratidão, celebração
Na Comunhão | Fernandinho | a | família, celebração, ceia
Nada Além do Sangue | Fernandinho | l | ceia, salvação
Não Há Deus Maior | Comunidade de Nilópolis | a | celebração, adoração
Não Mais Escravos | Fernandinho | l | libertação, amor de deus
Não Me Deixe Esquecer | Valesca Mayssa | l | gratidão
Ninguém Explica Deus | Preto no Branco | l | adoração
Noite de Paz | Harpa Cristã | l | natal
O Escudo | Voz da Verdade | l | consolo, libertação
O Nosso General É Cristo | *Comunidade Internacional da Zona Sul | a | libertação, celebração
Obediência | Fhop Music | l | consagração
Oceanos | Ana Nóbrega | l | fé, intimidade
Oh, Quão Lindo Esse Nome É | Ana Nóbrega | l | adoração, páscoa
Oh! Se Fendesses | Morada | l | avivamento
Os Que Confiam no Senhor | *Diante do Trono | l | fé
Os Sonhos de Deus | Nani Azevedo | l | fé, consolo
Ousado Amor | Isaías Saad | l | amor de deus, salvação
Pai Nosso | Pedras Vivas | l | intimidade
Para Que Entre o Rei | Morada | l | adoração, volta de jesus
Pardal | Drops INA | l | consolo, amor de deus
Perto Quero Estar | *Toque no Altar | l | intimidade, adoração
O Poder do Teu Amor | Aline Barros | l | amor de deus, consagração
Pode Morar Aqui | Theo Rubia | l | espírito santo, consagração
Por Que Ele Vive | *Harpa Cristã | l | páscoa, fé
Pra Onde Iremos? | Gabriela Rocha | l | intimidade, consagração
Pra Sempre | Fernandinho | l | páscoa, salvação
Preciso de Ti | Diante do Trono | l | intimidade, consagração
Primeira Essência | Anderson Freire | l | intimidade, consagração
Primeiro Amor | *Aline Barros | l | intimidade, consagração
Quão Grande É o Meu Deus | Soraya Moraes | l | adoração
Que Ele Cresça | Deigma Marques | l | consagração
Que Jesus Seja o Nome | Get Worship | l | adoração, missões
Que Se Abram os Céus | Nívea Soares | l | avivamento, espírito santo
Quebrantado | Vineyard | l | ceia, salvação, consagração
Quem É Esse? | Julliany Souza | l | adoração
Quem Dizes Que Sou | *Hillsong em Português | l | amor de deus, libertação, salvação
Quem Já Pisou no Santo dos Santos | *Ministério Koinonya | l | intimidade, adoração
Raridade | Anderson Freire | l | amor de deus, consolo
Reina em Mim | Vineyard | l | consagração, adoração
Rei do Meu Coração | Paulo César Baruk | l | consagração, fé
Rendido Estou | Aline Barros | l | consagração, adoração
Ressuscita-me | Aline Barros | l | fé, cura
Restitui | Trazendo a Arca | l | libertação, fé
Rompendo em Fé | Comunidade Evangélica Internacional da Zona Sul | a | fé, libertação
Ruja o Leão | Marcus Salles | a | libertação, avivamento
Que Ruja o Leão | *Marcus Salles | a | libertação, avivamento
Santo Espírito | Dunamis Music | l | espírito santo
Santo Pra Sempre | Gabriel Guedes | l | adoração, volta de jesus
Se Deus Fizer, Ele É Deus | *Delino Marçal | l | fé, consolo
Se Eu Me Humilhar | Discopraise | l | avivamento, consagração
Se Eu Não Te Ouvir | Sarah Farias | l | intimidade
Se Tiverdes Fé | *Koinonya | a | fé, celebração
Senhor, Te Quero | Vineyard | l | intimidade, adoração
Seu Sangue | Fernandinho | a | ceia, salvação, libertação
Só o Começo | Vocal Livre | a | celebração, fé
Só Quero Ver Você | *Laura Souguellis | l | intimidade
Só Tu És Santo | Morada | l | adoração
Sobre as Águas | Davi Sacer | l | fé
Sonda-me, Usa-me | Aline Barros | l | consagração, missões
Sou Grato por Seu Amor | Get Worship | l | gratidão, amor de deus
Sou um Milagre | Voz da Verdade | l | cura, fé, gratidão
Sublime | Fhop Music | l | intimidade, adoração
Te Agradeço | Kleber Lucas | a | gratidão, celebração, primícias
Te Agradeço | Paulo César Baruk | a | gratidão, celebração, primícias
Te Esperamos | Salvaon | l | volta de jesus, espírito santo
Teu Amor Não Falha | Nívea Soares | a | amor de deus, celebração
Toda Sorte de Bênçãos | Trazendo a Arca | a | primícias, fé, celebração
Todavia Me Alegrarei | Samuel Messias | l | fé, consolo, gratidão
Tributo a Yehovah | Adhemar de Campos | a | celebração, adoração, primícias
Tu És + Águas Purificadoras | Fhop Music | l | adoração, cura, espírito santo
Tu És Bom | Fred Arrais | l | gratidão, amor de deus
Tua Graça Me Basta | Davi Sacer | l | salvação, intimidade
Tudo É Perda | Felipe Rodrigues | l | consagração, adoração
Tudo É Pra Tua Glória | Fhop Music | l | consagração, primícias
Um Coração Que Te Agrada | Isadora Pompeo | l | consagração
Um Novo Dia | Get Worship | l | gratidão, fé
Vai Valer a Pena | Juliano Son | l | consolo, volta de jesus
Vem com Josué Lutar em Jericó | Eli Soares | a | libertação, fé, celebração
Vem com Josué | *Morada | a | libertação, fé, celebração
Vem, Esta É a Hora | Vineyard | a | adoração, celebração
Vida aos Sepulcros | Gabriela Rocha | l | páscoa, salvação, libertação
Vim para Adorar-te | Adoração & Adoradores | l | adoração, natal
Vitória no Deserto | Aline Barros | a | fé, libertação
Vitorioso És | Gabriel Guedes | l | libertação, adoração
Vou Te Alegrar | Aline Barros | a | celebração, adoração
Como na Primeira Vez | Julliany Souza | l | intimidade, consagração
Hebreus 1 | Os Bravos | l | adoração
Incensário | Laura Souguellis | l | intimidade, adoração
Lugar da Habitação | Os Bravos | l | intimidade, adoração
Nosso General É Cristo | *Comunidade Evangélica Internacional da Zona Sul | a | libertação, celebração
Poderoso Deus | Antônio Cirilo | l | adoração
Pra Onde Eu Irei? | Morada | l | intimidade, consagração
Salmos 63 | *JesusCopy Music | l | intimidade
Tua Glória | Os Bravos | l | adoração
Um Milhão de Anos | Theo Rubia | l | adoração, intimidade
Único | Fhop Music | l | adoração
Voltemos ao Início | *Laura Souguellis | l | intimidade, consagração
Alívio | Jessé Aguiar | l | consolo
Dependente de Deus | Isadora Pompeo | l | consagração, fé
Deus de Obras Completas | Kemilly Santos | l | fé
Deus Proverá | Gabriela Gomes | l | fé, primícias
Escolho Deus | Thalles Roberto | l | consagração
Eu Sou Teu Pai | Valesca Mayssa | l | amor de deus, consolo
Fica Calmo Coração | Isadora Pompeo | l | consolo
Flua em Mim | Esther | l | espírito santo
Furioso Oceano | Jhonas Serra | l | amor de deus
Ovelhinha | Isadora Pompeo | l | consolo, intimidade
Perdoa-me | Isadora Pompeo | l | consagração, salvação
Tetelestai | Isadora Pompeo | l | salvação, páscoa
Teu Santo Nome | Gabriela Rocha | l | adoração
Vou Me Humilhar | Isadora Pompeo | l | consagração
Yeshua | Songs Five Music | l | adoração
Yeshua | Heloisa Rosa | l | adoração, intimidade
`;

export const CURADORIA: readonly MusicaCurada[] = LISTA.trim()
  .split("\n")
  .map((linha) => {
    const [titulo, artista, ritmo, temas] = linha.split("|").map((p) => p.trim());
    return {
      titulo,
      artista: artista.replace(/^\*/, ""),
      sugerir: !artista.startsWith("*"),
      ritmo: ritmo === "a" ? "animada" : "lenta",
      temas: temas.split(",").map((t) => t.trim()) as Tema[],
    };
  });
