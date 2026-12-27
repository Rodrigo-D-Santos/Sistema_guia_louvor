// Catálogo de louvores conhecidos já classificados por ritmo e tema. Serve a duas coisas:
//  1. classificar o repertório da igreja sem ninguém marcar música por música;
//  2. sugerir músicas que a igreja ainda não tem.
// Só fatos públicos (título, artista) e uma classificação nossa, feita pelo assunto geral da
// música. Nenhuma letra. Se a equipe marcar clima ou tema na ficha, vale o que a equipe marcou.
//
// Formato: Título | Artista | a (animada) ou l (lenta) | temas separados por vírgula | ano.
// O ano é aproximado: o lançamento mais antigo dessa gravação na Deezer, corrigido à mão quando era só
// regravação de louvor antigo. Serve para preferir as atuais ao sugerir. Sem ano = não se sabe.
// Artista com * na frente: a Deezer não tem essa gravação com esse artista (conferido em 2026-12-27).
// A linha serve para classificar a ficha da igreja, mas a música não é oferecida como nova.
// Para acrescentar uma música, basta uma linha nova; tests/classificacao.test.ts confere o formato.

import type { Ritmo, Tema } from "./classificacao";

export type MusicaCurada = { titulo: string; artista: string; ritmo: Ritmo; temas: Tema[]; sugerir: boolean; ano: number | null };

const LISTA = `
1000 Graus | Renascer Praise | a | avivamento, espírito santo | 2013
500 Graus | Thalles Roberto | a | avivamento, espírito santo | 2022
A Alegria Está no Coração | *Morada | a | celebração
A Bênção | Gabriel Guedes | l | família, fé | 2020
A Boa Parte | Fhop Music | l | intimidade, adoração | 2024
A Casa É Sua | Casa Worship | l | espírito santo, consagração | 2019
A Cristo Seja a Glória | Julliany Souza | l | adoração, salvação | 2026
A Ele a Glória | Gabriela Rocha | l | adoração | 2019
A Mensagem da Cruz | Nani Azevedo | l | ceia, salvação | 2012
A Resposta | Thalles Roberto | l | consolo, fé | 2017
Aba | Kemuel | l | amor de deus, intimidade | 2019
Abra os Olhos do Meu Coração | David Quinlan | a | adoração, intimidade | 2001
Acalma o Meu Coração | Anderson Freire | l | consolo, intimidade | 2013
Aclame ao Senhor | Diante do Trono | l | adoração, celebração | 1998
Agnus Dei | David Quinlan | l | adoração | 2009
Águas Purificadoras | Diante do Trono | l | cura, espírito santo | 2000
Ah, Jesus / Coração Igual ao Teu | Julliany Souza | l | consagração, intimidade | 2026
Algo Novo | Kemuel | l | fé, avivamento | 2020
Alfa e Ômega | Marine Friesen | l | adoração, volta de jesus | 2016
Ao Único | Aline Barros | l | adoração | 2000
Aos Pés da Cruz | Kleber Lucas | l | ceia, salvação, consagração | 2001
Aquieta Minh'alma | Ministério Zoe | l | consolo, intimidade | 2021
Arde Outra Vez | Thalles Roberto | l | avivamento, consagração | 2014
Até Que o Senhor Venha | Ministério Zoe | l | volta de jesus, intimidade | 2021
Atos 2 | Gabriela Rocha | l | espírito santo, avivamento | 2016
Atrai o Meu Coração | Filhos do Homem | l | intimidade | 2007
Auê (A Fé Ganhou) | Marco Telles | a | celebração, fé | 2025
Autoridade e Poder | Marcos Góes | a | libertação, celebração | 1989
Aviva-nos | Israel Salazar | l | avivamento | 2020
Bênçãos Que Não Têm Fim | Isadora Pompeo | l | gratidão, primícias | 2023
Bom Perfume | Gabi Sampaio | l | consagração, adoração | 2018
Bondade de Deus | Isaías Saad | l | gratidão, amor de deus, primícias | 2022
Caminho no Deserto | Soraya Moraes | l | fé, adoração | 2017
Canção ao Cordeiro | Israel Salazar | l | adoração, salvação | 2020
Canção de Simeão | Drops INA | l | natal, salvação | 2020
Canção do Apocalipse | Diante do Trono | l | adoração, volta de jesus | 2010
Casa do Pai | Aline Barros | l | salvação, amor de deus | 2013
Celebrai com Júbilo | Comunidade de Nilópolis | a | celebração | 2000
Céu | Gabriela Rocha | l | adoração, intimidade | 2018
Clamo Jesus | Paulo César Baruk | l | consolo, intimidade | 2023
Colossenses e Suas Linhas de Amor | Marco Telles | l | salvação, amor de deus, adoração | 2020
Com Muito Louvor | Cassiane | l | libertação, celebração | 1999
Consagração | *Aline Barros | l | consagração, adoração
Coração Ensinável | *Carlinhos Nápoli | l | consagração
Coração Igual ao Teu | Diante do Trono | l | consagração, intimidade | 2001
Coração Valente | Anderson Freire | l | fé, consolo | 2010
Corpo e Família | Daniel Souza | l | família, ceia | 1994
Creio Que Tu És a Cura | Gabriela Rocha | l | cura, fé | 2012
Cristo | Alessandro Vilas Boas | l | adoração, salvação | 2026
Cura | Maria Marçal | l | cura | 2025
Deixa Eu Te Usar | Sarah Farias | l | missões, consagração | 2015
Deserto | Maria Marçal | l | consolo, fé | 2022
Deus Cuida de Mim | Kleber Lucas | l | consolo, amor de deus | 1999
Deus de Promessas | Davi Sacer | l | fé | 2011
Deus do Impossível | Davi Sacer | l | fé, cura | 2007
Deus É Deus | Delino Marçal | l | fé, consolo | 2015
Diante da Cruz | Aline Barros | l | ceia, salvação | 2007
Digno de Tudo | Julliany Souza | l | adoração | 2024
Digno É o Senhor | Felipe Rodrigues | l | adoração, salvação | 2024
Doce Presença | *Fhop Music | l | espírito santo, intimidade
Dono da Minha Afeição | Fhop Music | l | intimidade, consagração | 2025
É Ele | Drops INA | l | adoração, salvação | 2024
É Tudo Sobre Você | Morada | l | adoração, intimidade | 2019
Ele É Exaltado | Adhemar de Campos | l | adoração, celebração | 2007
Ele Não Desiste de Você | Marquinhos Gomes | l | amor de deus, consolo | 2016
Em Espírito, em Verdade | *Koinonya | l | adoração
Em Teus Braços | Laura Souguellis | l | intimidade, consolo | 2022
Em Uma Só Voz | Drops INA | a | celebração | 2019
Emaús | Morada | l | intimidade, páscoa | 2019
Enche-me | Isaías Saad | l | espírito santo, intimidade | 2019
Escape | Renascer Praise | l | consolo, libertação | 2005
Espírito Santo | Fernanda Brum | l | espírito santo | 2002
Espírito Vem | Isaías Saad | l | espírito santo, avivamento | 2018
Espírito, Enche a Minha Vida | Quatro por Um | l | espírito santo, consagração | 2007
Essência da Adoração | David Quinlan | l | adoração | 1998
Estamos de Pé | Marcus Salles | a | libertação, fé | 2020
Eu e Minha Casa | André Valadão | l | família, consagração | 2013
Eu Navegarei | Gabriela Rocha | l | espírito santo, intimidade | 1995
Eu Quem Merecia | Bruna Karla | l | salvação, ceia | 2025
Eu Quero Mais | Fred Arrais | a | intimidade, avivamento | 2016
Eu Só Quero Tua Presença | Theo Rubia | l | intimidade | 2018
Eu Sou Livre | *Aline Barros | a | libertação, salvação, celebração
Eu Te Busco | *David Quinlan | l | intimidade
Eu Te Entrego o Meu Dia | Israel Salazar | l | consagração, família | 2024
Eu Te Louvarei | *Ronaldo Bezerra | a | celebração
Eu Te Vejo em Tudo | Casa Worship | l | amor de deus, gratidão | 2019
Eu Tenho Você | Marcelo Markes | l | consolo, intimidade | 2020
Eu Vejo a Glória | *Templo Soul | a | avivamento, celebração
Eu Vou Construir | Juliano Son | l | consagração, fé | 2017
Exaltamos Yahweh | Fhop Music | a | celebração, adoração | 2024
Existe um Rio | Ana Nóbrega | a | espírito santo, cura | 2023
Família Debaixo da Graça | *Diante do Trono | l | família
Faz Arder | Julliany Souza | l | avivamento, consagração | 2020
Faz Chover | Fernandinho | l | avivamento | 2003
Faz um Milagre em Mim | Regis Danese | l | família, salvação, fé | 2008
Fé | Fhop Music | l | fé | 2018
Foi Deus | Davi Sacer | l | gratidão, fé | 2022
Galileu | Fernandinho | a | salvação, adoração | 2015
Geração Que Dança | David Quinlan | a | celebração, avivamento | 2010
Glória a Deus nas Alturas | *Harpa Cristã | l | natal, celebração
Graça | Paulo César Baruk | l | salvação, gratidão | 2014
Grande É o Senhor | Adhemar de Campos | l | adoração, libertação | 2007
Grandes Coisas | Fernandinho | a | gratidão, celebração, primícias | 2009
Grandioso És Tu | Harpa Cristã | l | adoração | 1950
Gratidão | Fhop Music | l | gratidão, adoração, primícias | 2021
Grato Sou | Drops INA | a | gratidão, celebração, primícias | 2022
Há Poder | Fhop Music | l | salvação, libertação | 2025
Há um Lugar | Heloisa Rosa | l | intimidade, cura | 2006
Hino da Vitória | Cassiane | l | libertação, fé | 1996
Imperfeito | Seven Plus | l | amor de deus | 2025
Incrível Graça | *Comunhão Cristã Abba | a | salvação, gratidão
Indesculpável | Fhop Music | l | salvação, amor de deus | 2025
Isaías 9 | Rodolfo Abrantes | l | natal, adoração | 2006
Jeová Jireh | Aline Barros | l | primícias, fé | 2021
Jesus em Tua Presença | Morada | l | intimidade, adoração | 2020
Jesus É o Caminho | Heloisa Rosa | l | salvação, missões | 2004
Jesus, Meu Primeiro Amor | Fernanda Brum | l | intimidade, consagração | 2006
Jesus Tu És Belo | *Drops INA | l | adoração
João 20 + Pra Sempre | Vitor Santana | l | páscoa, salvação | 2024
Leão de Judá | *Fernandinho | a | libertação, celebração
Levanto um Aleluia | Diante do Trono | l | fé, libertação | 2019
Lindo És | *Livres para Adorar | l | adoração, intimidade
Lindo Momento | Julliany Souza | l | espírito santo, adoração | 2024
Lugar Secreto | Gabriela Rocha | l | intimidade | 2017
Majestade | Fhop Music | l | adoração | 2018
Maranata | Ministério Avivah | l | volta de jesus | 2018
Marca da Promessa | Trazendo a Arca | l | fé, espírito santo | 2007
Me Ama | Diante do Trono | l | amor de deus | 2011
Me Atraiu | Gabriela Rocha | l | intimidade | 2023
Me Derramar | Vineyard | l | adoração, consagração | 2001
Mesmo Sem Entender | Thalles Roberto | l | fé, consolo | 2014
Meu Respirar | Vineyard | l | intimidade, espírito santo | 2001
Minhas Guerras | Gabriel Guedes | l | libertação, fé | 2018
Minhas Mãos Estão Cheias | *Asaph Borba | a | primícias, gratidão, celebração
Na Comunhão | Fernandinho | a | família, celebração, ceia | 2026
Nada Além do Sangue | Fernandinho | l | ceia, salvação | 2007
Não Há Deus Maior | Comunidade de Nilópolis | a | celebração, adoração | 1996
Não Mais Escravos | Fernandinho | l | libertação, amor de deus | 2016
Não Me Deixe Esquecer | Valesca Mayssa | l | gratidão | 2026
Ninguém Explica Deus | Preto no Branco | l | adoração | 2015
Noite de Paz | Harpa Cristã | l | natal | 1950
O Escudo | Voz da Verdade | l | consolo, libertação | 2003
O Nosso General É Cristo | *Comunidade Internacional da Zona Sul | a | libertação, celebração
Obediência | Fhop Music | l | consagração | 2017
Oceanos | Ana Nóbrega | l | fé, intimidade | 2015
Oh, Quão Lindo Esse Nome É | Ana Nóbrega | l | adoração, páscoa | 2022
Oh! Se Fendesses | Morada | l | avivamento | 2019
Os Que Confiam no Senhor | *Diante do Trono | l | fé
Os Sonhos de Deus | Nani Azevedo | l | fé, consolo | 2012
Ousado Amor | Isaías Saad | l | amor de deus, salvação | 2018
Pai Nosso | Pedras Vivas | l | intimidade | 2017
Para Que Entre o Rei | Morada | l | adoração, volta de jesus | 2017
Pardal | Drops INA | l | consolo, amor de deus | 2023
Perto Quero Estar | *Toque no Altar | l | intimidade, adoração
O Poder do Teu Amor | Aline Barros | l | amor de deus, consagração | 2012
Pode Morar Aqui | Theo Rubia | l | espírito santo, consagração | 2019
Por Que Ele Vive | *Harpa Cristã | l | páscoa, fé
Pra Onde Iremos? | Gabriela Rocha | l | intimidade, consagração | 2014
Pra Sempre | Fernandinho | l | páscoa, salvação | 2014
Preciso de Ti | Diante do Trono | l | intimidade, consagração | 2001
Primeira Essência | Anderson Freire | l | intimidade, consagração | 2010
Primeiro Amor | *Aline Barros | l | intimidade, consagração
Quão Grande É o Meu Deus | Soraya Moraes | l | adoração | 2009
Que Ele Cresça | Deigma Marques | l | consagração | 2011
Que Jesus Seja o Nome | Get Worship | l | adoração, missões | 2026
Que Se Abram os Céus | Nívea Soares | l | avivamento, espírito santo | 2016
Quebrantado | Vineyard | l | ceia, salvação, consagração | 2008
Quem É Esse? | Julliany Souza | l | adoração | 2025
Quem Dizes Que Sou | *Hillsong em Português | l | amor de deus, libertação, salvação
Quem Já Pisou no Santo dos Santos | *Ministério Koinonya | l | intimidade, adoração
Raridade | Anderson Freire | l | amor de deus, consolo | 2013
Reina em Mim | Vineyard | l | consagração, adoração | 2001
Rei do Meu Coração | Paulo César Baruk | l | consagração, fé | 2019
Rendido Estou | Aline Barros | l | consagração, adoração | 2011
Ressuscita-me | Aline Barros | l | fé, cura | 2011
Restitui | Trazendo a Arca | l | libertação, fé | 2003
Rompendo em Fé | Comunidade Evangélica Internacional da Zona Sul | a | fé, libertação | 1998
Ruja o Leão | Marcus Salles | a | libertação, avivamento | 2022
Que Ruja o Leão | *Marcus Salles | a | libertação, avivamento
Santo Espírito | Dunamis Music | l | espírito santo | 2015
Santo Pra Sempre | Gabriel Guedes | l | adoração, volta de jesus | 2023
Se Deus Fizer, Ele É Deus | *Delino Marçal | l | fé, consolo
Se Eu Me Humilhar | Discopraise | l | avivamento, consagração | 2008
Se Eu Não Te Ouvir | Sarah Farias | l | intimidade | 2024
Se Tiverdes Fé | *Koinonya | a | fé, celebração
Senhor, Te Quero | Vineyard | l | intimidade, adoração | 2001
Seu Sangue | Fernandinho | a | ceia, salvação, libertação | 2009
Só o Começo | Vocal Livre | a | celebração, fé | 2019
Só Quero Ver Você | *Laura Souguellis | l | intimidade
Só Tu És Santo | Morada | l | adoração | 2017
Sobre as Águas | Davi Sacer | l | fé | 2011
Sonda-me, Usa-me | Aline Barros | l | consagração, missões | 2004
Sou Grato por Seu Amor | Get Worship | l | gratidão, amor de deus | 2026
Sou um Milagre | Voz da Verdade | l | cura, fé, gratidão | 1998
Sublime | Fhop Music | l | intimidade, adoração | 2025
Te Agradeço | Kleber Lucas | a | gratidão, celebração, primícias | 2005
Te Agradeço | Paulo César Baruk | a | gratidão, celebração, primícias | 2022
Te Esperamos | Salvaon | l | volta de jesus, espírito santo | 2022
Teu Amor Não Falha | Nívea Soares | a | amor de deus, celebração | 2012
Toda Sorte de Bênçãos | Trazendo a Arca | a | primícias, fé, celebração | 2007
Todavia Me Alegrarei | Samuel Messias | l | fé, consolo, gratidão | 2019
Tributo a Yehovah | Adhemar de Campos | a | celebração, adoração, primícias | 2007
Tu És + Águas Purificadoras | Fhop Music | l | adoração, cura, espírito santo | 2024
Tu És Bom | Fred Arrais | l | gratidão, amor de deus | 2016
Tua Graça Me Basta | Davi Sacer | l | salvação, intimidade | 2011
Tudo É Perda | Felipe Rodrigues | l | consagração, adoração | 2025
Tudo É Pra Tua Glória | Fhop Music | l | consagração, primícias | 2023
Um Coração Que Te Agrada | Isadora Pompeo | l | consagração | 2026
Um Novo Dia | Get Worship | l | gratidão, fé | 2025
Vai Valer a Pena | Juliano Son | l | consolo, volta de jesus | 2009
Vem com Josué Lutar em Jericó | Eli Soares | a | libertação, fé, celebração | 1990
Vem com Josué | *Morada | a | libertação, fé, celebração
Vem, Esta É a Hora | Vineyard | a | adoração, celebração | 2001
Vida aos Sepulcros | Gabriela Rocha | l | páscoa, salvação, libertação | 2020
Vim para Adorar-te | Adoração & Adoradores | l | adoração, natal | 2005
Vitória no Deserto | Aline Barros | a | fé, libertação | 2011
Vitorioso És | Gabriel Guedes | l | libertação, adoração | 2019
Vou Te Alegrar | Aline Barros | a | celebração, adoração | 2007
Como na Primeira Vez | Julliany Souza | l | intimidade, consagração | 2023
Hebreus 1 | Os Bravos | l | adoração | 2018
Incensário | Laura Souguellis | l | intimidade, adoração | 2024
Lugar da Habitação | Os Bravos | l | intimidade, adoração | 2023
Nosso General É Cristo | *Comunidade Evangélica Internacional da Zona Sul | a | libertação, celebração
Poderoso Deus | Antônio Cirilo | l | adoração | 2002
Pra Onde Eu Irei? | Morada | l | intimidade, consagração | 2018
Salmos 63 | *JesusCopy Music | l | intimidade
Tua Glória | Os Bravos | l | adoração | 2024
Um Milhão de Anos | Theo Rubia | l | adoração, intimidade | 2020
Único | Fhop Music | l | adoração | 2022
Voltemos ao Início | *Laura Souguellis | l | intimidade, consagração
Alívio | Jessé Aguiar | l | consolo | 2021
Dependente de Deus | Isadora Pompeo | l | consagração, fé | 2025
Deus de Obras Completas | Kemilly Santos | l | fé | 2024
Deus Proverá | Gabriela Gomes | l | fé, primícias | 2018
Escolho Deus | Thalles Roberto | l | consagração | 2020
Eu Sou Teu Pai | Valesca Mayssa | l | amor de deus, consolo | 2023
Fica Calmo Coração | Isadora Pompeo | l | consolo | 2025
Flua em Mim | Esther | l | espírito santo | 2026
Furioso Oceano | Jhonas Serra | l | amor de deus | 2019
Ovelhinha | Isadora Pompeo | l | consolo, intimidade | 2024
Perdoa-me | Isadora Pompeo | l | consagração, salvação | 2026
Tetelestai | Isadora Pompeo | l | salvação, páscoa | 2024
Teu Santo Nome | Gabriela Rocha | l | adoração | 2014
Vou Me Humilhar | Isadora Pompeo | l | consagração | 2022
Yeshua | Songs Five Music | l | adoração | 2019
Yeshua | Heloisa Rosa | l | adoração, intimidade | 2018
`;

export const CURADORIA: readonly MusicaCurada[] = LISTA.trim()
  .split("\n")
  .map((linha) => {
    const [titulo, artista, ritmo, temas, ano] = linha.split("|").map((p) => p.trim());
    return {
      titulo,
      artista: artista.replace(/^\*/, ""),
      ano: ano ? Number(ano) : null,
      sugerir: !artista.startsWith("*"),
      ritmo: ritmo === "a" ? "animada" : "lenta",
      temas: temas.split(",").map((t) => t.trim()) as Tema[],
    };
  });
